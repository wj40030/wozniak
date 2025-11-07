// Controller layer: coordinates interaction between Model and View.
// Depends on abstractions passed in via constructor (Dependency Injection).

export class AppController {
  constructor({ mapView, geoService, staticMapService, outputView, puzzleView, notifier, config }) {
    this.mapView = mapView;
    this.geoService = geoService;
    this.staticMapService = staticMapService;
    this.outputView = outputView;
    this.puzzleView = puzzleView;
    this.notifier = notifier;
    this.config = config;
  }

  init() {
    // Initialize views
    this.mapView.init();
    if (this.outputView && typeof this.outputView.init === 'function') {
      this.outputView.init();
    }
    if (this.puzzleView && typeof this.puzzleView.init === 'function') {
      this.puzzleView.init();
      // Let the Controller handle completion reactions (MVC): View emits, Controller reacts
      this.puzzleView.onComplete = () => this.handlePuzzleComplete();
    }
    // Set initial fallback view
    const { lat, lon } = this.config.fallbackLocation;
    this.mapView.setView(lat, lon, this.config.defaultZoom || 17);

    // Wire up UI events
    const btn = document.getElementById(this.config.buttons.currentLocationId);
    if (btn) {
      btn.addEventListener('click', () => this.onCurrentLocationClick());
    }
    const saveBtn = document.getElementById(this.config.buttons.saveRasterId);
    if (saveBtn) {
      saveBtn.addEventListener('click', () => this.onSaveRasterClick());
    }
  }

  handlePuzzleComplete() {
    if (this.notifier && typeof this.notifier.systemNotify === 'function') {
      this.notifier.systemNotify('Gratulacje! Ułożyłeś puzzle.', {
        body: 'Wszystkie elementy są na swoim miejscu.',
        icon: undefined
      });
    } else if (this.notifier && typeof this.notifier.notify === 'function') {
      this.notifier.notify('Gratulacje! Ułożyłeś puzzle. Wszystkie elementy są na swoim miejscu.');
    }
  }

  async onCurrentLocationClick() {
    if (!this.geoService.isSupported()) {
      this.notifier.notify('Geolocation is not supported in this browser.');
      return;
    }

    try {
      const { latitude, longitude, accuracy } = await this.geoService.getCurrentPosition(this.config.geoOptions);
      // Center the map
      this.mapView.setView(latitude, longitude, this.config.defaultZoom || 17);
        // Mark the position and show coordinates in a popup
        const latStr = Number.isFinite(latitude) ? latitude.toFixed(6) : String(latitude);
        const lonStr = Number.isFinite(longitude) ? longitude.toFixed(6) : String(longitude);
        const accStr = Number.isFinite(accuracy) ? ` (±${Math.round(accuracy)} m)` : '';
        const message = `Your location:\n${latStr}, ${lonStr}${accStr}`;
        if (this.mapView && typeof this.mapView.markPoint === 'function') {
          this.mapView.markPoint(latitude, longitude, message);
        }
    } catch (err) {
      let msg = 'Failed to retrieve location.';
      const code = err && typeof err.code === 'number' ? err.code : undefined;
      if (code === 1) msg = 'Location permission denied.';
      else if (code === 2) msg = 'Unable to determine location.';
      else if (code === 3) msg = 'Location request timed out.';
      else if (err && err.message === 'GEO_UNSUPPORTED') msg = 'Geolocation is not supported in this browser.';
      this.notifier.notify(msg);
    }
  }

  async onSaveRasterClick() {
    const tilesPerSide = this.config?.rasterGrid?.tilesPerSide ?? 3;
    const gapPx = this.config?.rasterGrid?.gapPx ?? 8;
    const randomize = this.config?.rasterGrid?.randomize ?? true;

    // Prefer capturing the live Leaflet map into a canvas using leaflet-image on demand
    try {
      const map = this.mapView.getMapInstance && this.mapView.getMapInstance();
      const leafletImage = (typeof window !== 'undefined' && window.leafletImage) ? window.leafletImage : null;
      if (map && leafletImage) {
        const canvas = await new Promise((resolve, reject) => {
          try {
            leafletImage(map, (err, canvas) => {
              if (err || !canvas) return reject(err || new Error('Canvas not generated'));
              resolve(canvas);
            });
          } catch (e) {
            reject(e);
          }
        });

        // Display as grid tiles instead of full image
        const tiles = this.outputView.showTiledFromCanvas(canvas, tilesPerSide, gapPx, { randomize });
        // Build puzzle grid in the top-right with correctly ordered slots
        if (this.puzzleView && tiles && tiles.length) {
          this.puzzleView.buildGrid(tiles, tilesPerSide, gapPx);
        }
        if (tiles && tiles.length) {
          const { lat, lon, zoom, width, height } = this.mapView.getViewState();
          // Save the original full snapshot as dataUrl for persistence if needed
          const dataUrl = canvas.toDataURL('image/png');
          this.savedRaster = {
            dataUrl,
            url: null,
            createdAt: Date.now(),
            meta: { lat, lon, zoom, width, height, source: 'leaflet-image', tilesPerSide, gapPx, randomize }
          };
        }
        return; // success path completed
      }
    } catch (e) {
      // If leaflet-image path failed, fall back to static map below
    }

    // Fallback: use StaticMapService to fetch a raster and draw it into canvas, then tile it
    if (!this.staticMapService || !this.outputView) return;
    const { lat, lon, zoom, width, height } = this.mapView.getViewState();
    const scale = this.config.staticMap?.scale || 1;
    const url = this.staticMapService.getUrl({ lat, lon, zoom, width, height, scale });

    try {
      const result = await this.outputView.createCanvasFromUrl(url, Math.round(width * scale), Math.round(height * scale));
      if (result && result.canvas) {
        const tiles = this.outputView.showTiledFromCanvas(result.canvas, tilesPerSide, gapPx, { randomize });
        if (this.puzzleView && tiles && tiles.length) {
          this.puzzleView.buildGrid(tiles, tilesPerSide, gapPx);
        }
        const dataUrl = result.canvas.toDataURL('image/png');
        this.savedRaster = {
          dataUrl,
          url,
          createdAt: Date.now(),
          meta: { lat, lon, zoom, width, height, scale, source: 'staticmap', tilesPerSide, gapPx, randomize }
        };
      }
    } catch (e) {
      if (this.notifier) this.notifier.notify('Failed to render raster to canvas.');
    }
  }
}
