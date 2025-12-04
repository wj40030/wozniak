(function () {
  'use strict';

  // Konfiguracja
  const CONFIG = Object.freeze({
    API_KEY: 'b7fbd6f1cb994ac47b3c0b58a2b4b697',
    BASE_URL: 'https://api.openweathermap.org/data/2.5',
    UNITS: 'metric',
    LANG: 'pl',
    ICON_URL: (icon) => `https://openweathermap.org/img/wn/${icon}@2x.png`,
  });

  // Proste narzędzia
  const utils = {
    byId(id) { return document.getElementById(id); },
    sanitize(text) { return String(text ?? '').trim(); },
    formatTemp(v) { return `${Math.round(Number(v))}°C`; },
    formatSpeed(ms) { return `${Math.round(Number(ms))} m/s`; },
    formatDate(ts) { return new Date(ts * 1000); },
    formatDay(ts) {
      return utils.formatDate(ts).toLocaleDateString('pl-PL', { weekday: 'long', day: '2-digit', month: '2-digit' });
    },
    setText(el, text) { if (el) el.textContent = text; },
    setHTML(el, html) { if (el) el.innerHTML = html; },
    show(el) { if (el) el.style.display = ''; },
    hide(el) { if (el) el.style.display = 'none'; },
  };

  // Abstrakcje HTTP
  class HttpClient {
    get(_url) { throw new Error('Not implemented'); }
  }

  class XhrClient extends HttpClient {
    get(url) {
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', url, true);
        xhr.onreadystatechange = function () {
          if (xhr.readyState !== 4) return;
          if (xhr.status >= 200 && xhr.status < 300) {
            try { resolve(JSON.parse(xhr.responseText)); } catch (e) { reject(e); }
          } else {
            reject(new Error(`XHR ${xhr.status}: ${xhr.responseText || 'Błąd zapytania'}`));
          }
        };
        xhr.onerror = () => reject(new Error('Błąd sieci (XHR)'));
        xhr.send();
      });
    }
  }

  class FetchClient extends HttpClient {
    async get(url) {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Fetch ${res.status}: ${await res.text()}`);
      return res.json();
    }
  }

  // Repozytorium OpenWeather
  class OpenWeatherRepository {
    constructor({ apiKey, baseUrl, units, lang, currentClient, forecastClient }) {
      this.apiKey = apiKey; this.baseUrl = baseUrl; this.units = units; this.lang = lang;
      this.currentClient = currentClient; this.forecastClient = forecastClient;
    }

    buildUrl(path, q) {
      const qp = new URLSearchParams({ q, appid: this.apiKey, units: this.units, lang: this.lang });
      return `${this.baseUrl}/${path}?${qp.toString()}`;
    }

    getCurrentByCity(q) {
      const url = this.buildUrl('weather', q);
      return this.currentClient.get(url);
    }

    getForecastByCity(q) {
      const url = this.buildUrl('forecast', q);
      return this.forecastClient.get(url);
    }
  }

  // Renderery UI (SRP)
  const render = {
    error(msg) { return `<div class="error">${escapeHtml(msg)}</div>`; },
    loading(text = 'Ładowanie…') { return `<div class="small">${escapeHtml(text)}</div>`; },

    current(data) {
      const name = `${data.name ?? ''}${data.sys?.country ? ', ' + data.sys.country : ''}`;
      const icon = data.weather?.[0]?.icon;
      const desc = capitalize(data.weather?.[0]?.description ?? '');
      const temp = utils.formatTemp(data.main?.temp);
      const feels = utils.formatTemp(data.main?.feels_like);
      const wind = utils.formatSpeed(data.wind?.speed);
      const humidity = `${Number(data.main?.humidity ?? 0)}%`;
      const pressure = `${Number(data.main?.pressure ?? 0)} hPa`;
      return `
        <div class="card">
          <div class="u-flex u-align-center u-gap-12">
            ${icon ? `<img alt="ikona" width="64" height="64" src="${CONFIG.ICON_URL(icon)}"/>` : ''}
            <div>
              <div class="u-fs-11 u-fw-600">${escapeHtml(name)}</div>
              <div class="small">${escapeHtml(desc)}</div>
            </div>
            <div class="u-ml-auto u-fs-18 u-fw-700">${temp}</div>
          </div>
          <div class="small kv-grid u-mt-8">
            <div>Odczuwalna: <strong>${feels}</strong></div>
            <div>Wiatr: <strong>${wind}</strong></div>
            <div>Wilgotność: <strong>${humidity}</strong></div>
            <div>Ciśnienie: <strong>${pressure}</strong></div>
          </div>
        </div>
      `;
    },

    forecast(data) {
      // Grupuj po dacie (yyyy-mm-dd) i wybierz wpis z godz. 12:00, w razie braku weź środkowy
      const groups = new Map();
      for (const item of data.list || []) {
        const [day] = (item.dt_txt || '').split(' ');
        if (!groups.has(day)) groups.set(day, []);
        groups.get(day).push(item);
      }
      const days = Array.from(groups.entries())
        .slice(0, 5)
        .map(([day, items]) => {
          const noon = items.find(i => (i.dt_txt || '').includes('12:00:00')) || items[Math.floor(items.length / 2)];
          const icon = noon.weather?.[0]?.icon;
          const desc = capitalize(noon.weather?.[0]?.description ?? '');
          const temp = utils.formatTemp(noon.main?.temp);
          const dateLabel = new Date(day).toLocaleDateString('pl-PL', { weekday: 'short', day: '2-digit', month: '2-digit' });
          return `
            <div class="card">
              <div class="small u-uppercase u-tracking-02">${escapeHtml(dateLabel)}</div>
              <div class="u-flex u-align-center u-gap-8 u-mt-4">
                ${icon ? `<img alt="ikona" width="48" height="48" src="${CONFIG.ICON_URL(icon)}"/>` : ''}
                <div>
                  <div class="u-fw-600">${temp}</div>
                  <div class="small">${escapeHtml(desc)}</div>
                </div>
              </div>
            </div>
          `;
        });
      return `
        <div>
          <div class="small u-mb-8">Prognoza na 5 dni</div>
          <div class="grid-forecast">${days.join('')}</div>
        </div>
      `;
    }
  };

  // Kontroler – łączy UI i repo
  class WeatherController {
    constructor(repo, { inputEl, buttonEl, statusEl, resultsEl }) {
      this.repo = repo;
      this.inputEl = inputEl; this.buttonEl = buttonEl; this.statusEl = statusEl; this.resultsEl = resultsEl;
      this.onSearch = this.onSearch.bind(this);
      this.init();
    }

    init() {
      this.buttonEl.addEventListener('click', this.onSearch);
      this.inputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') this.onSearch();
      });
    }

    async onSearch() {
      const q = utils.sanitize(this.inputEl.value);
      if (!q) { this.showStatus('Podaj nazwę miasta.', true); return; }

      this.setLoading(true);
      this.clearResults();
      this.showStatus('Pobieranie danych…');

      try {
        // Równolegle – ale używamy różnych technologii zgodnie z wymaganiami
        const [current, forecast] = await Promise.all([
          this.repo.getCurrentByCity(q),
          this.repo.getForecastByCity(q)
        ]);
        console.log("XMLHttpRequest", current);
        console.log("FetchRequest", forecast);

        this.renderResults(current, forecast);
        this.showStatus('Dane zaktualizowane.');
      } catch (err) {
        console.error(err);
        this.showStatus('Nie udało się pobrać danych. Sprawdź nazwę miejscowości lub spróbuj ponownie.', true);
        this.setResults(render.error(humanizeError(err)));
      } finally {
        this.setLoading(false);
      }
    }

    setLoading(loading) {
      this.buttonEl.disabled = loading;
      if (loading) this.buttonEl.textContent = 'Ładowanie…'; else this.buttonEl.textContent = 'Pogoda';
    }

    showStatus(text, isError = false) {
      if (!this.statusEl) return;
      this.statusEl.classList.toggle('error', Boolean(isError));
      utils.setText(this.statusEl, text);
    }

    clearResults() { utils.setHTML(this.resultsEl, ''); }
    setResults(html) { utils.setHTML(this.resultsEl, html); }

    renderResults(current, forecast) {
      const parts = [render.current(current), render.forecast(forecast)];
      this.setResults(parts.join(''));
    }
  }

  // Funkcje pomocnicze prezentacyjne
  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function capitalize(str) { str = String(str || ''); return str.charAt(0).toUpperCase() + str.slice(1); }
  function humanizeError(err) {
    const msg = (err && (err.message || err.toString())) || 'Błąd';
    // Spróbuj wydobyć kod błędu OpenWeather
    try {
      const m = msg.match(/\{.*\}/);
      if (m) {
        const j = JSON.parse(m[0]);
        if (j && j.message) return j.message;
      }
    } catch (_) { /* ignore */ }
    return msg;
  }

  // Składanie aplikacji
  function bootstrap() {
    const repo = new OpenWeatherRepository({
      apiKey: CONFIG.API_KEY,
      baseUrl: CONFIG.BASE_URL,
      units: CONFIG.UNITS,
      lang: CONFIG.LANG,
      currentClient: new XhrClient(),
      forecastClient: new FetchClient(),
    });

    const controller = new WeatherController(repo, {
      inputEl: utils.byId('cityInput'),
      buttonEl: utils.byId('searchBtn'),
      statusEl: utils.byId('status'),
      resultsEl: utils.byId('results'),
    });

    // Opcjonalnie: szybki start dla przykładu
    const preset = 'Warszawa';
    const input = utils.byId('cityInput');
    if (input && !utils.sanitize(input.value)) input.value = preset;
  }

  // Defer w HTML zapewnia, że DOM istnieje
  bootstrap();
})();
