import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class PaperPlaneGlider extends BaseCanvas2DGame {
  getControls() {
    return 'W/S or Up/Down: Pitch Paper Plane • Ride Thermals & Collect 3 Origami Stars • P: Pause';
  }
  setupWorld() {
    this.px = 80; this.py = 240; this.vy = 0; this.stars = 0;
    this.rings = [{ x: 320, y: 210, got: false }, { x: 540, y: 280, got: false }, { x: 760, y: 200, got: false }];
  }
  update(dt) {
    const pitch = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    this.vy += (pitch * 360 + 40) * dt;
    this.vy *= Math.pow(0.35, dt);
    this.px += 190 * dt;
    this.py = Math.max(40, Math.min(this.H - 40, this.py + this.vy * dt));
    for (const r of this.rings) {
      if (!r.got && Math.hypot(r.x - this.px, r.y - this.py) < 36) {
        r.got = true; this.stars++; this.sound?.collect?.();
      }
    }
    this.reportScore(Math.round(this.px) + this.stars * 200);
    if (this.px >= 890) this.finishStage(this.stars >= 2 ? 3 : 2);
  }
  draw(ctx) {
    ctx.fillStyle = '#0c4a6e'; ctx.fillRect(0, 0, this.W, this.H);
    for (const r of this.rings) {
      if (r.got) continue;
      ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(r.x, r.y, 14, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.moveTo(this.px + 20, this.py); ctx.lineTo(this.px - 16, this.py - 12); ctx.lineTo(this.px - 10, this.py + 12); ctx.closePath(); ctx.fill();
    ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`PAPER PLANE GLIDER • DIST: ${Math.round(this.px)}/890M • STARS: ${this.stars}/3 • W/S: PITCH`, 20, 30);
  }
}
export default PaperPlaneGlider;
