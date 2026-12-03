import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class GridCaptureFlip extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Move Cursor • Space: Flip Tile + Neighbors (Lights-Out Territory) • Claim 6+ Tiles • P: Pause';
  }
  setupWorld() {
    this.grid = Array.from({ length: 3 }, () => Array(3).fill(0));
    this.cx = 1; this.cy = 1; this.moves = 0; this.t = 0;
  }
  flip(x, y) {
    const dirs = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dx, dy] of dirs) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < 3 && ny >= 0 && ny < 3) {
        this.grid[ny][nx] = 1 - this.grid[ny][nx];
        this.fx.burst(370 + nx * 110, 160 + ny * 110, { count: 8, colors: ['#38bdf8', '#facc15'], speed: 95 });
      }
    }
  }
  update(dt = 0.016) {
    this.t += dt;
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.cx = Math.min(2, this.cx + 1);
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.cx = Math.max(0, this.cx - 1);
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) this.cy = Math.min(2, this.cy + 1);
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) this.cy = Math.max(0, this.cy - 1);
    if (this.input.consumePress('Space')) {
      this.flip(this.cx, this.cy); this.moves++; this.sound?.score?.();
      this.fx.ring(370 + this.cx * 110, 160 + this.cy * 110, { color: '#facc15', maxRadius: 72, life: 0.35 });
    }
    const owned = this.grid.flat().filter(v => v === 1).length;
    this.reportScore(owned * 150);
    if (owned >= 6) this.finishStage(3);
  }
  draw(ctx) {
    drawNeonGrid(ctx, this.W, this.H, 92, 'rgba(56,189,248,0.18)', this.t * 16);
    drawBevelBlock(ctx, 298, 94, 364, 364, '#1e293b', '#0f172a', 18, '#334155');
    for (let y = 0; y < 3; y++) {
      for (let x = 0; x < 3; x++) {
        const px = 320 + x * 110, py = 110 + y * 110;
        const on = this.grid[y][x] === 1;
        drawBevelBlock(ctx, px, py, 100, 100, on ? '#38bdf8' : '#334155', on ? '#0284c7' : '#1e293b', 12, on ? '#bae6fd' : '#475569');
        drawOrb(ctx, px + 50, py + 50, 16, on ? '#e0f2fe' : '#64748b', on ? '#0ea5e9' : '#334155', '#0f172a');
        if (x === this.cx && y === this.cy) {
          ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4;
          ctx.strokeRect(px - 2, py - 2, 104, 104);
        }
      }
    }
    const owned = this.grid.flat().filter(v => v === 1).length;
    drawGlassHud(ctx, this.W, 'GRID CAPTURE: FLIP', [
      { label: 'OWNED', value: `${owned}/6`, color: '#38bdf8' },
      { label: 'MOVES', value: `${this.moves}`, color: '#facc15' }
    ], 'WASD: MOVE • SPACE: FLIP');
  }
}
export default GridCaptureFlip;
