import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class MiniHexSkirmish extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Move Commander • Space: Capture Node / Strike • Claim 4 Strategic Hexes • P: Pause';
  }
  setupWorld() {
    this.px = 0; this.py = 1; this.captured = 0; this.t = 0;
    this.targets = [{ x: 2, y: 0, done: false }, { x: 2, y: 2, done: false }, { x: 4, y: 1, done: false }, { x: 5, y: 1, done: false }];
  }
  update(dt = 0.016) {
    this.t += dt;
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.px = Math.min(5, this.px + 1);
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.px = Math.max(0, this.px - 1);
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) this.py = Math.min(2, this.py + 1);
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) this.py = Math.max(0, this.py - 1);
    if (this.input.consumePress('Space')) {
      const cx = 150 + this.px * 120, cy = 175 + this.py * 115;
      const t = this.targets.find(x => !x.done && x.x === this.px && x.y === this.py);
      if (t) {
        t.done = true; this.captured++; this.sound?.collect?.();
        this.fx.burst(cx, cy, { count: 20, colors: ['#22c55e', '#facc15', '#38bdf8'], speed: 150 });
        this.fx.ring(cx, cy, { color: '#22c55e', maxRadius: 56, life: 0.4 });
      } else {
        this.sound?.click?.();
        this.fx.ring(cx, cy, { color: '#38bdf8', maxRadius: 42, life: 0.25 });
      }
    }
    this.reportScore(this.captured * 250);
    if (this.captured >= 4) this.finishStage(3);
  }
  draw(ctx) {
    drawNeonGrid(ctx, this.W, this.H, 92, 'rgba(56,189,248,0.18)', this.t * 15);
    const drawHex = (cx, cy, r, fill, stroke, lw) => {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        if (i === 0) ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        else ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fillStyle = fill; ctx.fill();
      ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke();
    };
    for (let y = 0; y < 3; y++) {
      for (let x = 0; x < 6; x++) {
        const cx = 150 + x * 120; const cy = 175 + y * 115;
        const active = x === this.px && y === this.py;
        drawHex(cx, cy, 46, active ? 'rgba(56,189,248,0.22)' : 'rgba(15,23,42,0.72)', active ? '#38bdf8' : '#334155', active ? 3.5 : 2);
        const t = this.targets.find(k => k.x === x && k.y === y);
        if (t) {
          drawOrb(ctx, cx, cy, 18, t.done ? '#bbf7d0' : '#fef08a', t.done ? '#22c55e' : '#f59e0b', t.done ? '#14532d' : '#92400e');
        }
        if (active) {
          ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(cx, cy, 28 + Math.sin(this.t * 6) * 3, 0, Math.PI * 2); ctx.stroke();
        }
      }
    }
    drawGlassHud(ctx, this.W, 'MINI HEX SKIRMISH', [
      { label: 'CAPTURED', value: `${this.captured}/4`, color: '#22c55e' },
      { label: 'POS', value: `(${this.px},${this.py})`, color: '#38bdf8' }
    ], 'WASD: MOVE • SPACE: CAPTURE');
  }
}
export default MiniHexSkirmish;
