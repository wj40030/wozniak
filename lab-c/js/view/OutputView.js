// View responsible for rendering the raster output image and draggable tiles
export class OutputView {
  constructor({ containerId = 'raster-output' } = {}) {
    this.containerId = containerId;
    this.container = null;
  }

  init() {
    this.container = document.getElementById(this.containerId);
  }

  showImage(url, alt = 'Saved map raster') {
    if (!this.container) this.init();
    if (!this.container) return;
    // Clear previous content and add img
    this.container.innerHTML = '';
    const img = document.createElement('img');
    img.src = url;
    img.alt = alt;
    this.container.appendChild(img);
  }

  // Draws the given URL into a canvas appended to the output container.
  // Returns a Promise resolving to { canvas, image } when drawing is complete.
  async showCanvasFromUrl(url, width, height) {
    if (!this.container) this.init();
    if (!this.container) return null;

    // Clear previous content
    this.container.innerHTML = '';

    const img = await new Promise((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.onload = () => resolve(image);
      image.onerror = (e) => reject(e);
      image.src = url;
    });

    // Create and size canvas; if width/height not provided, use image dimensions
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const cw = Math.max(1, Math.floor(width || img.naturalWidth || 1));
    const ch = Math.max(1, Math.floor(height || img.naturalHeight || 1));
    canvas.width = cw;
    canvas.height = ch;

    // Draw image scaled to canvas size
    ctx.drawImage(img, 0, 0, cw, ch);

    this.container.appendChild(canvas);

    return { canvas, image: img };
  }

  // Creates and returns an off-DOM canvas drawn from URL, without appending to the container.
  // Returns a Promise resolving to { canvas, image }.
  async createCanvasFromUrl(url, width, height) {
    const img = await new Promise((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.onload = () => resolve(image);
      image.onerror = (e) => reject(e);
      image.src = url;
    });
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const cw = Math.max(1, Math.floor(width || img.naturalWidth || 1));
    const ch = Math.max(1, Math.floor(height || img.naturalHeight || 1));
    canvas.width = cw;
    canvas.height = ch;
    ctx.drawImage(img, 0, 0, cw, ch);
    return { canvas, image: img };
  }

  // Appends a new canvas to the output and draws the provided canvas into it.
  // Returns the created canvas element.
  showCanvasFromCanvas(sourceCanvas) {
    if (!this.container) this.init();
    if (!this.container || !sourceCanvas) return null;

    // Clear previous content
    this.container.innerHTML = '';

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = sourceCanvas.width;
    canvas.height = sourceCanvas.height;
    ctx.drawImage(sourceCanvas, 0, 0);
    this.container.appendChild(canvas);
    return canvas;
  }

  // Helper to make an element draggable with a unique id
  static makeDraggableTile(el, index) {
    if (!el) return;
    el.draggable = true;
    if (!el.id) {
      el.id = `tile-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    }
    el.dataset.index = String(index);
    el.addEventListener('dragstart', (ev) => {
      try {
        ev.dataTransfer.setData('text/plain', el.id);
      } catch (_) {}
    });
  }

  // Slices the source canvas into a tilesPerSide x tilesPerSide grid and displays tiles with gaps.
  // gapPx controls spacing between tiles.
  // options: { randomize }
  showTiledFromCanvas(sourceCanvas, tilesPerSide = 3, gapPx = 8, options = {}) {
    if (!this.container) this.init();
    if (!this.container || !sourceCanvas) return [];

    const { randomize = true } = options || {};

    // Clear previous content
    this.container.innerHTML = '';

    const n = Math.max(1, Math.floor(tilesPerSide));
    const w = sourceCanvas.width;
    const h = sourceCanvas.height;

    // Wrapper as flexbox to preserve each tile's intrinsic size
    const grid = document.createElement('div');
    grid.className = 'tiles-grid';
    grid.style.display = 'flex';
    grid.style.flexWrap = 'wrap';
    grid.style.alignItems = 'flex-start';
    grid.style.gap = `${Math.max(0, gapPx)}px`;
    grid.style.width = '100%';

    // Base tile sizes and remainders to cover all pixels
    const baseTw = Math.floor(w / n);
    const baseTh = Math.floor(h / n);
    const remW = w - baseTw * n;
    const remH = h - baseTh * n;

    const tiles = [];
    let sy = 0;
    for (let row = 0; row < n; row++) {
      const sHeight = baseTh + (row === n - 1 ? remH : 0);
      let sx = 0;
      for (let col = 0; col < n; col++) {
        const sWidth = baseTw + (col === n - 1 ? remW : 0);
        const tile = document.createElement('canvas');
        tile.width = sWidth;
        tile.height = sHeight;
        const ctx = tile.getContext('2d');
        ctx.drawImage(sourceCanvas, sx, sy, sWidth, sHeight, 0, 0, sWidth, sHeight);
        // mark tile with its original order index
        const index = row * n + col;
        OutputView.makeDraggableTile(tile, index);
        tiles.push(tile);
        sx += sWidth;
      }
      sy += sHeight;
    }

    // Randomize tile order if requested
    const order = [...tiles];
    if (randomize) {
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
    }

    // Append in (possibly shuffled) order
    for (const t of order) grid.appendChild(t);

    this.container.appendChild(grid);
    return tiles; // return in correct/original order
  }
}
