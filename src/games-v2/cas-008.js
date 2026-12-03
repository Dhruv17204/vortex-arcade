import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class ColorRingOrbit extends BaseCanvas2DGame {
  getControls() {
    return 'Space: Flip Orbit Radius (Inner/Outer) • Collect 6 Matching Stars • P: Pause';
  }
  setupWorld() {
    this.ang = 0; this.outer = true; this.stars = 0; this.t = 0;
    this.targets = Array.from({ length: 6 }, (_, i) => ({ ang: i * 1.05, outer: i % 2 === 0, got: false }));
  }
  update(dt) {
    this.t += dt;
    this.ang = (this.ang + 2.4 * dt) % (Math.PI * 2);
    const pr = this.outer ? 155 : 95;
    this.fx.trail(480 + Math.cos(this.ang) * pr, 270 + Math.sin(this.ang) * pr, { color: '#38bdf8', size: 6, life: 0.22 });
    if (this.input.consumePress('Space')) {
      this.outer = !this.outer; this.sound?.click?.();
      this.fx.ring(480, 270, { color: '#38bdf8', maxRadius: this.outer ? 165 : 105, life: 0.28 });
    }
    for (const t of this.targets) {
      if (!t.got && t.outer === this.outer && Math.abs(t.ang - this.ang) < 0.35) {
        t.got = true; this.stars++; this.sound?.collect?.();
        const r = t.outer ? 155 : 95;
        this.fx.burst(480 + Math.cos(t.ang) * r, 270 + Math.sin(t.ang) * r, { count: 18, colors: ['#facc15', '#ffffff', '#38bdf8'], speed: 150 });
      }
    }
    this.reportScore(this.stars * 200);
    if (this.stars >= 6) this.finishStage(3);
  }
  draw(ctx) {
    drawNeonGrid(ctx, this.W, this.H, 92, 'rgba(168,85,247,0.18)', this.t * 16);
    drawOrb(ctx, 480, 270, 32, '#e9d5ff', '#a855f7', '#581c87');
    ctx.strokeStyle = this.outer ? 'rgba(148,163,184,0.35)' : '#38bdf8'; ctx.lineWidth = this.outer ? 3 : 5;
    ctx.beginPath(); ctx.arc(480, 270, 95, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = this.outer ? '#38bdf8' : 'rgba(148,163,184,0.35)'; ctx.lineWidth = this.outer ? 5 : 3;
    ctx.beginPath(); ctx.arc(480, 270, 155, 0, Math.PI * 2); ctx.stroke();
    for (const t of this.targets) {
      if (t.got) continue;
      const r = t.outer ? 155 : 95;
      drawOrb(ctx, 480 + Math.cos(t.ang) * r, 270 + Math.sin(t.ang) * r, 11, '#fef08a', '#facc15', '#ca8a04');
    }
    const pr = this.outer ? 155 : 95;
    drawOrb(ctx, 480 + Math.cos(this.ang) * pr, 270 + Math.sin(this.ang) * pr, 15, '#bae6fd', '#38bdf8', '#0284c7');
    drawGlassHud(ctx, this.W, 'COLOR RING ORBIT', [
      { label: 'STARS', value: `${this.stars}/6`, color: '#facc15' },
      { label: 'RING', value: this.outer ? 'OUTER' : 'INNER', color: '#38bdf8' }
    ], 'SPACE: FLIP RING');
  }
}
export default ColorRingOrbit;
