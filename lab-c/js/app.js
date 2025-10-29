// Composition root: wires Model, View, and Controller together.
import { GeolocationService, FallbackLocation, StaticMapService } from './model.js';
import { MapView, OutputView, PuzzleView } from './view.js';
import { AppController } from './controller.js';

class AlertNotifier {
  notify(message) {
    alert(message);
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
    tilesPerSide: 4,  // x in the requirement: display grid x*x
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
  const puzzleView = new PuzzleView({ containerSelector: '.top__right' });
  const notifier = new AlertNotifier();

  const controller = new AppController({ mapView, geoService, staticMapService, outputView, puzzleView, notifier, config });
  controller.init();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
