// Model layer: services and data structures
// Follows single-responsibility: only deals with data and system APIs.

export const FallbackLocation = Object.freeze({
  lat: 53.447424,
  lon: 14.4897739,
  label: 'Szczecin'
});

export class GeolocationService {
  constructor(navigatorGeolocation = (typeof navigator !== 'undefined' ? navigator.geolocation : undefined)) {
    this.geo = navigatorGeolocation;
  }

  isSupported() {
    return !!this.geo;
  }

  // Returns a Promise resolving with { latitude, longitude, accuracy }
  getCurrentPosition(options = { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }) {
    if (!this.geo) {
      return Promise.reject(new Error('GEO_UNSUPPORTED'));
    }
    return new Promise((resolve, reject) => {
      this.geo.getCurrentPosition(
        (pos) => {
          const { latitude, longitude, accuracy } = pos.coords;
          resolve({ latitude, longitude, accuracy });
        },
        (err) => {
          reject(err);
        },
        options
      );
    });
  }
}

// Service that builds a static map image URL based on center/zoom/size
// Uses OpenStreetMap Static Map service (standard tiles). No API key required.
export class StaticMapService {
  constructor({ baseUrl } = {}) {
    // Docs: https://staticmap.openstreetmap.de
    this.baseUrl = baseUrl || 'https://staticmap.openstreetmap.de/staticmap.php';
    // Max size allowed by the service is typically 2048x2048; we will clamp
    this.maxWidth = 2048;
    this.maxHeight = 2048;
  }

  // Returns a URL string. input: { lat, lon, zoom, width, height, scale }
  getUrl({ lat, lon, zoom, width, height, scale = 1 }) {
    const w = Math.max(1, Math.min(Math.round(width * scale), this.maxWidth));
    const h = Math.max(1, Math.min(Math.round(height * scale), this.maxHeight));
    const params = new URLSearchParams({
      center: `${lat},${lon}`,
      zoom: String(Math.max(0, Math.min(zoom, 19))),
      size: `${w}x${h}`,
      markers: `${lat},${lon},lightblue1`
    });
    return `${this.baseUrl}?${params.toString()}`;
  }
}
