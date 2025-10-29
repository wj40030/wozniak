// View to render the puzzle grid with correctly ordered slots in the top-right container
export class PuzzleView {
  constructor({ containerSelector = '.top__right' } = {}) {
    this.containerSelector = containerSelector;
    this.container = null;
    this.gridEl = null;
  }

  init() {
    this.container = document.querySelector(this.containerSelector);
  }

  clear() {
    if (!this.container) this.init();
    if (this.container) this.container.innerHTML = '';
    this.gridEl = null;
  }

  buildGrid(tiles, tilesPerSide = 3, gapPx = 8) {
    if (!this.container) this.init();
    if (!this.container || !Array.isArray(tiles) || tiles.length === 0) return;

    this.clear();

    const n = Math.max(1, Math.floor(tilesPerSide));

    const grid = document.createElement('div');
    grid.className = 'puzzle-grid';
    grid.style.display = 'flex';
    grid.style.flexWrap = 'wrap';
    grid.style.alignItems = 'flex-start';
    grid.style.width = '100%';

    // Create slots in the correct order with sizes from the corresponding tiles
    tiles.forEach((tile, index) => {
      const slot = document.createElement('div');
      slot.className = 'puzzle-slot';
      slot.style.width = `${tile.width}px`;
      slot.style.height = `${tile.height}px`;
      slot.style.boxSizing = 'content-box';
      slot.dataset.index = String(index);

      // DnD handlers
      slot.addEventListener('dragover', (ev) => {
        ev.preventDefault();
        slot.classList.add('puzzle-slot--over');
      });
      slot.addEventListener('dragleave', () => {
        slot.classList.remove('puzzle-slot--over');
      });
      slot.addEventListener('drop', (ev) => {
        ev.preventDefault();
        slot.classList.remove('puzzle-slot--over');
        const id = ev.dataTransfer.getData('text/plain');
        if (!id) return;
        const tileEl = document.getElementById(id);
        if (!tileEl) return;

        // If slot already contains a tile, move that displaced tile back to the pool list
        const pool = document.querySelector('#raster-output .tiles-grid') || document.getElementById('raster-output');
        const existing = slot.firstChild;
        if (existing && existing !== tileEl) {
          slot.removeChild(existing);
          // Reset any slot-specific styles so it looks correct in the pool
          try {
            existing.style.removeProperty('max-width');
            existing.style.removeProperty('height');
          } catch(_) {}
          if (pool) {
            pool.appendChild(existing);
          }
        } else {
          // Ensure slot is empty if it contained the same tile reference (no-op move)
          while (slot.firstChild && slot.firstChild !== tileEl) slot.removeChild(slot.firstChild);
        }

        // Ensure the dragged tile remains visible and appropriately sized in the slot
        tileEl.style.maxWidth = '100%';
        tileEl.style.height = 'auto';
        slot.appendChild(tileEl);
      });

      grid.appendChild(slot);
    });

    this.container.appendChild(grid);
    this.gridEl = grid;
  }
}
