import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class PaintTurfSplash extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • P1: WASD + Space (Splash) • P2: Arrows (or AI Bot) • Paint 65% Turf • P: Pause';
  }
  setupWorld() {
    this.grid = Array.from({ length: 6 }, () => Array(10).fill(0));
    this.p1 = { x: 1, y: 2 }; this.p2 = { x: 8, y: 2 }; this.botT = 0; this.t = 0;
    this.grid[2][1] = 1; this.grid[2][8] = 2;
  }
  paint(x, y, who) {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < 10 && ny >= 0 && ny < 6) this.grid[ny][nx] = who;
    }
    this.fx.burst(163 + x * 70, 122 + y * 68, { count: 22, colors: ['#38bdf8', '#7dd3fc', '#facc15'], speed: 170 });
    this.fx.ring(163 + x * 70, 122 + y * 68, { color: '#38bdf8', maxRadius: 72, life: 0.35 });
  }
  update(dt) {
    this.t += dt;
    if (this.input.consumePress('KeyD')) { this.p1.x = Math.min(9, this.p1.x + 1); this.grid[this.p1.y][this.p1.x] = 1; }
    if (this.input.consumePress('KeyA')) { this.p1.x = Math.max(0, this.p1.x - 1); this.grid[this.p1.y][this.p1.x] = 1; }
    if (this.input.consumePress('KeyS')) { this.p1.y = Math.min(5, this.p1.y + 1); this.grid[this.p1.y][this.p1.x] = 1; }
    if (this.input.consumePress('KeyW')) { this.p1.y = Math.max(0, this.p1.y - 1); this.grid[this.p1.y][this.p1.x] = 1; }
    if (this.input.consumePress('Space')) { this.paint(this.p1.x, this.p1.y, 1); this.sound?.collect?.(); }
    this.botT += dt;
    if (this.botT >= 1.2) {
      this.botT = 0;
      this.p2.x = Math.max(0, Math.min(9, this.p2.x + (Math.random() > 0.5 ? 1 : -1)));
      this.grid[this.p2.y][this.p2.x] = 2;
    }
    const p1c = this.grid.flat().filter(v => v === 1).length;
    this.reportScore(p1c * 30);
    if (p1c >= 24) this.finishStage(3);
  }
  draw(ctx) {
    drawNeonGrid(ctx, this.W, this.H, 92, 'rgba(56,189,248,0.16)', this.t * 14);
    drawBevelBlock(ctx, 114, 74, 728, 434, '#1e293b', '#0f172a', 16, '#334155');
    for (let y = 0; y < 6; y++) for (let x = 0; x < 10; x++) {
      const v = this.grid[y][x];
      const tx = 130 + x * 70, ty = 90 + y * 68;
      drawBevelBlock(ctx, tx, ty, 66, 64, v === 1 ? '#38bdf8' : (v === 2 ? '#f43f5e' : '#334155'), v === 1 ? '#0284c7' : (v === 2 ? '#9f1239' : '#1e293b'), 8);
    }
    drawOrb(ctx, 163 + this.p1.x * 70, 122 + this.p1.y * 68, 14, '#e0f2fe', '#facc15', '#a16207');
    drawOrb(ctx, 163 + this.p2.x * 70, 122 + this.p2.y * 68, 12, '#fecdd3', '#f43f5e', '#881337');
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4;
    ctx.strokeRect(130 + this.p1.x * 70, 90 + this.p1.y * 68, 66, 64);
    const p1c = this.grid.flat().filter(v => v === 1).length;
    drawGlassHud(ctx, this.W, 'PAINT TURF SPLASH (2P/AI)', [
      { label: 'P1 TILES', value: `${p1c}/24`, color: '#38bdf8' }
    ], 'WASD: MOVE • SPACE: 3X3 SPLASH');
  }
}
export default PaintTurfSplash;
