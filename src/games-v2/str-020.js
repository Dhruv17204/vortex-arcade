import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class GridCaptureFlip extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Move Cursor • Space: Flip Tile + Neighbors (Lights-Out Territory) • Claim 6+ Tiles • P: Pause';
  }
  setupWorld() {
    this.grid = Array.from({ length: 3 }, () => Array(3).fill(0));
    this.cx = 1; this.cy = 1; this.moves = 0;
  }
  flip(x, y) {
    const dirs = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dx, dy] of dirs) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < 3 && ny >= 0 && ny < 3) this.grid[ny][nx] = 1 - this.grid[ny][nx];
    }
  }
  update() {
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.cx = Math.min(2, this.cx + 1);
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.cx = Math.max(0, this.cx - 1);
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) this.cy = Math.min(2, this.cy + 1);
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) this.cy = Math.max(0, this.cy - 1);
    if (this.input.consumePress('Space')) {
      this.flip(this.cx, this.cy); this.moves++; this.sound?.score?.();
    }
    const owned = this.grid.flat().filter(v => v === 1).length;
    this.reportScore(owned * 150);
    if (owned >= 6) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, this.W, this.H);
    for (let y = 0; y < 3; y++) {
      for (let x = 0; x < 3; x++) {
        ctx.fillStyle = this.grid[y][x] ? '#38bdf8' : '#1e293b';
        ctx.fillRect(320 + x * 110, 110 + y * 110, 100, 100);
        if (x === this.cx && y === this.cy) {
          ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4;
          ctx.strokeRect(322 + x * 110, 112 + y * 110, 96, 96);
        }
      }
    }
    const owned = this.grid.flat().filter(v => v === 1).length;
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`GRID CAPTURE: FLIP • OWNED: ${owned}/6 • MOVES: ${this.moves} • SPACE: FLIP`, 20, 30);
  }
}
export default GridCaptureFlip;
