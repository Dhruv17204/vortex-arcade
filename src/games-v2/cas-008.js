import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class ColorRingOrbit extends BaseCanvas2DGame {
  getControls() {
    return 'Space: Flip Orbit Radius (Inner/Outer) • Collect 6 Matching Stars • P: Pause';
  }
  setupWorld() {
    this.ang = 0; this.outer = true; this.stars = 0;
    this.targets = Array.from({ length: 6 }, (_, i) => ({ ang: i * 1.05, outer: i % 2 === 0, got: false }));
  }
  update(dt) {
    this.ang = (this.ang + 2.4 * dt) % (Math.PI * 2);
    if (this.input.consumePress('Space')) { this.outer = !this.outer; this.sound?.click?.(); }
    for (const t of this.targets) {
      if (!t.got && t.outer === this.outer && Math.abs(t.ang - this.ang) < 0.35) {
        t.got = true; this.stars++; this.sound?.collect?.();
      }
    }
    this.reportScore(this.stars * 200);
    if (this.stars >= 6) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(480, 270, 95, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(480, 270, 155, 0, Math.PI * 2); ctx.stroke();
    for (const t of this.targets) {
      if (t.got) continue;
      const r = t.outer ? 155 : 95;
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(480 + Math.cos(t.ang) * r, 270 + Math.sin(t.ang) * r, 10, 0, Math.PI * 2); ctx.fill();
    }
    const pr = this.outer ? 155 : 95;
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(480 + Math.cos(this.ang) * pr, 270 + Math.sin(this.ang) * pr, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`COLOR RING ORBIT • STARS: ${this.stars}/6 • SPACE: FLIP RING`, 20, 30);
  }
}
export default ColorRingOrbit;
