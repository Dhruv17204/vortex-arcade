import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class ChessBlitz5x5 extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Move Knight Cursor • Space: Jump/Capture Enemy Piece • Clear 3 Pieces • P: Pause';
  }
  setupWorld() {
    this.kx = 0; this.ky = 4; this.t = 0;
    this.targets = [{ x: 1, y: 2, dead: false }, { x: 3, y: 1, dead: false }, { x: 4, y: 3, dead: false }];
    this.captured = 0;
  }
  update(dt = 0.016) {
    this.t += dt;
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.kx = Math.min(4, this.kx + 1);
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.kx = Math.max(0, this.kx - 1);
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) this.ky = Math.min(4, this.ky + 1);
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) this.ky = Math.max(0, this.ky - 1);
    if (this.input.consumePress('Space')) {
      const cx = 319 + this.kx * 80, cy = 114 + this.ky * 80;
      const t = this.targets.find(p => !p.dead && p.x === this.kx && p.y === this.ky);
      if (t) {
        t.dead = true; this.captured++; this.sound?.collect?.();
        this.fx.burst(cx, cy, { count: 22, colors: ['#facc15', '#ef4444', '#ffffff'], speed: 165 });
        this.fx.ring(cx, cy, { color: '#facc15', maxRadius: 52, life: 0.35 });
        this.fx.floatText(cx, cy - 26, '+300 CAPTURE!', '#facc15', 14);
      } else {
        this.sound?.click?.();
        this.fx.ring(cx, cy, { color: '#38bdf8', maxRadius: 36, life: 0.2 });
      }
    }
    this.reportScore(this.captured * 300);
    if (this.captured >= 3) this.finishStage(3);
  }
  draw(ctx) {
    const bg = ctx.createRadialGradient(480, 280, 40, 480, 280, 540);
    bg.addColorStop(0, '#1e293b'); bg.addColorStop(1, '#090d16');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, this.W, this.H);
    // Mahogany board frame
    drawBevelBlock(ctx, 264, 60, 430, 430, '#78350f', '#451a03', 14, '#b45309');
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 5; x++) {
        const sx = 280 + x * 80, sy = 75 + y * 80;
        const light = (x + y) % 2 === 0;
        drawBevelBlock(ctx, sx, sy, 78, 78, light ? '#e2e8f0' : '#334155', light ? '#cbd5e1' : '#1e293b', 4);
        if (x === this.kx && y === this.ky) {
          ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4;
          ctx.strokeRect(sx + 3, sy + 3, 72, 72);
          // Knight silhouette
          ctx.fillStyle = '#0284c7';
          ctx.beginPath(); ctx.arc(sx + 39, sy + 52, 16, Math.PI, 0); ctx.lineTo(sx + 50, sy + 24); ctx.lineTo(sx + 30, sy + 20); ctx.lineTo(sx + 24, sy + 36); ctx.closePath(); ctx.fill();
        }
        const t = this.targets.find(p => !p.dead && p.x === x && p.y === y);
        if (t) {
          drawOrb(ctx, sx + 39, sy + 39, 21, '#fecaca', '#dc2626', '#7f1d1d');
          ctx.fillStyle = '#fef08a'; ctx.font = '900 16px Inter, sans-serif'; ctx.fillText('♛', sx + 31, sy + 45);
        }
      }
    }
    drawGlassHud(ctx, this.W, 'CHESS BLITZ 5X5', [
      { label: 'CAPTURED', value: `${this.captured}/3`, color: '#22c55e' },
      { label: 'SQUARE', value: `${String.fromCharCode(65 + this.kx)}${5 - this.ky}`, color: '#facc15' }
    ], 'WASD: MOVE • SPACE: CAPTURE');
  }
}
export default ChessBlitz5x5;
