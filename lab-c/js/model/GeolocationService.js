// Geolocation service: wraps navigator.geolocation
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
