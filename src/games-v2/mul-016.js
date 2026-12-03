import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class ReversiFlipParty extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • WASD: Move Cursor • Space: Place & Flip Rival Discs • Reach 12 Discs • P: Pause';
  }
  setupWorld() {
    this.grid = Array.from({ length: 6 }, () => Array(6).fill(0));
    this.grid[2][2] = 1; this.grid[3][3] = 1; this.grid[2][3] = 2; this.grid[3][2] = 2;
    this.cx = 4; this.cy = 2; this.t = 0;
  }
  place(x, y, who) {
    if (this.grid[y][x] !== 0) return false;
    this.grid[y][x] = who;
    this.fx.burst(303 + x * 70, 98 + y * 70, { count: 14, colors: ['#38bdf8', '#facc15'], speed: 120 });
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < 6 && ny >= 0 && ny < 6 && this.grid[ny][nx] === (3 - who)) {
        this.grid[ny][nx] = who;
        this.fx.ring(303 + nx * 70, 98 + ny * 70, { color: '#38bdf8', maxRadius: 36, life: 0.25 });
      }
    }
    return true;
  }
  update(dt = 0.016) {
    this.t += dt;
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.cx = Math.min(5, this.cx + 1);
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.cx = Math.max(0, this.cx - 1);
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) this.cy = Math.min(5, this.cy + 1);
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) this.cy = Math.max(0, this.cy - 1);
    if (this.input.consumePress('Space') && this.place(this.cx, this.cy, 1)) {
      this.sound?.collect?.();
      for (let y = 0; y < 6; y++) {
        const x = this.grid[y].indexOf(0);
        if (x !== -1) { this.grid[y][x] = 2; break; }
      }
    }
    const p1 = this.grid.flat().filter(v => v === 1).length;
    this.reportScore(p1 * 100);
    if (p1 >= 12) this.finishStage(3);
  }
  draw(ctx) {
    const bg = ctx.createRadialGradient(480, 270, 60, 480, 270, 560);
    bg.addColorStop(0, '#065f46'); bg.addColorStop(1, '#022c22');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, this.W, this.H);
    drawBevelBlock(ctx, 256, 52, 444, 444, '#78350f', '#451a03', 14, '#b45309');
    for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
      const px = 270 + x * 70, py = 65 + y * 70;
      const sel = x === this.cx && y === this.cy;
      drawBevelBlock(ctx, px, py, 66, 66, '#047857', '#064e3b', 6, sel ? '#facc15' : '#10b981');
      if (sel) {
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3.5;
        ctx.strokeRect(px + 2, py + 2, 62, 62);
      }
      const v = this.grid[y][x];
      if (v > 0) {
        if (v === 1) drawOrb(ctx, px + 33, py + 33, 23, '#bae6fd', '#0284c7', '#0c4a6e');
        else drawOrb(ctx, px + 33, py + 33, 23, '#fecdd3', '#e11d48', '#881337');
      }
    }
    const p1 = this.grid.flat().filter(v => v === 1).length;
    drawGlassHud(ctx, this.W, 'REVERSI FLIP PARTY (2P/AI)', [
      { label: 'P1 DISCS', value: `${p1}/12`, color: '#38bdf8' }
    ], 'WASD: CURSOR • SPACE: PLACE');
  }
}
export default ReversiFlipParty;
