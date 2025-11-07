// Composition root: wires Model, View, and Controller together.
import { GeolocationService, FallbackLocation, StaticMapService } from './model.js';
import { MapView, OutputView, PuzzleView } from './view.js';
import { AppController } from './controller.js';

class BrowserNotifier {
  notify(message) {
    // Simple UI feedback for general messages
    try {
      alert(message);
    } catch (_) {}
  }

  async systemNotify(title, options = {}) {
    try {
      if (!('Notification' in window)) {
        this.notify(title);
        return;
      }
      let permission = Notification.permission;
      if (permission === 'default') {
        try {
          permission = await Notification.requestPermission();
        } catch (_) {
          // Older browsers
          Notification.requestPermission((perm) => perm);
          permission = Notification.permission;
        }
      }
      if (permission === 'granted') {
        new Notification(title, options);
      } else {
        // Permission denied or not granted: fallback
        this.notify(title);
      }
    } catch (_) {
      this.notify(title);
    }
  }
}

const config = {
  defaultZoom: 17,
  fallbackLocation: FallbackLocation,
  buttons: {
    currentLocationId: 'btn-current-location',
    saveRasterId: 'btn-save-raster'
  },
  staticMap: {
    scale: 1
  },
  rasterGrid: {
    tilesPerSide: 2,  // x in the requirement: display grid x*x
    gapPx: 8,        // margin between tiles in pixels
    randomize: true   // display tiles in random order to avoid resembling the original
  },
  geoOptions: { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
};

function bootstrap() {
  const mapView = new MapView({ containerId: 'map' });
  const geoService = new GeolocationService();
  const staticMapService = new StaticMapService();
  const outputView = new OutputView({ containerId: 'raster-output' });
  const notifier = new BrowserNotifier();
  const puzzleView = new PuzzleView({ containerSelector: '.top__right' });

  const controller = new AppController({ mapView, geoService, staticMapService, outputView, puzzleView, notifier, config });
  controller.init();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
