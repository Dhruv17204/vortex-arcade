import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class PaperPlaneGlider extends BaseCanvas2DGame {
  getControls() {
    return 'W/S or Up/Down: Pitch Paper Plane • Ride Thermals & Collect 3 Origami Stars • P: Pause';
  }
  setupWorld() {
    this.px = 80; this.py = 240; this.vy = 0; this.stars = 0; this.t = 0;
    this.rings = [{ x: 320, y: 210, got: false }, { x: 540, y: 280, got: false }, { x: 760, y: 200, got: false }];
  }
  update(dt) {
    this.t += dt;
    const pitch = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    this.vy += (pitch * 360 + 40) * dt;
    this.vy *= Math.pow(0.35, dt);
    this.px += 190 * dt;
    this.py = Math.max(40, Math.min(this.H - 40, this.py + this.vy * dt));
    this.fx.trail(this.px - 18, this.py, { color: 'rgba(255,255,255,0.65)', size: 5, life: 0.25 });
    for (const r of this.rings) {
      if (!r.got && Math.hypot(r.x - this.px, r.y - this.py) < 36) {
        r.got = true; this.stars++; this.sound?.collect?.();
        this.fx.burst(r.x, r.y, { count: 20, colors: ['#facc15', '#ffffff', '#38bdf8'], speed: 150 });
        this.fx.floatText(r.x, r.y - 24, '+200 STAR!', '#facc15', 14);
      }
    }
    this.reportScore(Math.round(this.px) + this.stars * 200);
    if (this.px >= 890) this.finishStage(this.stars >= 2 ? 3 : 2);
  }
  draw(ctx) {
    drawSky(ctx, this.W, this.H, '#0369a1', '#38bdf8', '#e0f2fe', { time: this.t, sun: { x: 810, y: 92, r: 34, color: '#fef08a' }, clouds: 6 });
    drawParallaxHills(ctx, this.W, this.H, this.t * 28, [
      { y: 405, amp: 26, freq: 0.008, color: '#0284c7' },
      { y: 465, amp: 16, freq: 0.014, color: '#0369a1' }
    ]);
    for (const r of this.rings) {
      if (r.got) continue;
      drawOrb(ctx, r.x, r.y + Math.sin(this.t * 4 + r.x) * 4, 15, '#fef08a', '#facc15', '#ca8a04');
    }
    // Origami paper plane with fold shading
    ctx.save(); ctx.translate(this.px, this.py); ctx.rotate(Math.max(-0.4, Math.min(0.4, this.vy * 0.0018)));
    ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(-18, -13); ctx.lineTo(-12, 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#cbd5e1'; ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(-14, 2); ctx.lineTo(-12, 12); ctx.closePath(); ctx.fill();
    ctx.restore();
    drawGlassHud(ctx, this.W, 'PAPER PLANE GLIDER', [
      { label: 'DIST', value: `${Math.round(this.px)}/890M`, color: '#38bdf8' },
      { label: 'STARS', value: `${this.stars}/3`, color: '#facc15' }
    ], 'W/S: PITCH');
  }
}
export default PaperPlaneGlider;
