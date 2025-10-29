// View: MapView encapsulates Leaflet map setup and interactions
export class MapView {
  constructor({ containerId = 'map', leaflet = window.L, tileUrl }) {
    this.containerId = containerId;
    this.L = leaflet;
    this.tileUrl = tileUrl || 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
    this.map = null;
    this.currentMarker = null;
  }

  init() {
    if (!this.L) throw new Error('Leaflet library is required');
    this.map = this.L.map(this.containerId);
    // Enable CORS where supported to allow canvas rendering of tiles
    this.L.tileLayer(this.tileUrl, { crossOrigin: true }).addTo(this.map);
  }

  setView(lat, lon, zoom = 17) {
    if (!this.map) throw new Error('Map is not initialized');
    this.map.setView([lat, lon], zoom);
  }

  // Add or update a single marker on the map and show a popup message
  markPoint(lat, lon, message) {
    if (!this.map) throw new Error('Map is not initialized');
    const L = this.L;
    const latlng = [lat, lon];
    if (this.currentMarker) {
      this.currentMarker.setLatLng(latlng);
      if (message) {
        this.currentMarker.bindPopup(message);
      }
    } else {
      this.currentMarker = L.marker(latlng).addTo(this.map);
      if (message) {
        this.currentMarker.bindPopup(message);
      }
    }
    if (message) {
      try { this.currentMarker.openPopup(); } catch (_) {}
    }
  }

  getViewState() {
    if (!this.map) throw new Error('Map is not initialized');
    const center = this.map.getCenter();
    const zoom = this.map.getZoom();
    const size = this.map.getSize();
    return {
      lat: center.lat,
      lon: center.lng,
      zoom,
      width: size.x,
      height: size.y
    };
  }

  // Expose underlying Leaflet map instance for advanced operations (e.g., leaflet-image)
  getMapInstance() {
    return this.map;
  }
}
