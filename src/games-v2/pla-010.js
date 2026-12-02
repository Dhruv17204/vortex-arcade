import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class SlimeBounceOdyssey extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Aim Sling • Space/W: Charge-Jump Launch • Stick to Walls & Reach Summit • P: Pause';
  }
  setupWorld() {
    this.px = 200; this.py = 400; this.vx = 0; this.vy = 0; this.stuck = true;
  }
  update(dt) {
    const aim = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    if (this.stuck && (this.input.consumePress('Space') || this.input.consumePress('KeyW'))) {
      this.stuck = false; this.vx = aim * 320 + 180; this.vy = -520; if (this.sound?.jump) this.sound.jump();
    }
    if (!this.stuck) {
      this.vy += 860 * dt; this.px += this.vx * dt; this.py += this.vy * dt;
      if (this.px <= 40 || this.px >= 920) { this.vx = 0; this.vy = 0; this.stuck = true; this.px = Math.max(40, Math.min(920, this.px)); }
      if (this.py >= 400) { this.py = 400; this.vx = 0; this.vy = 0; this.stuck = true; }
    }
    this.reportScore(Math.max(0, Math.round(400 - this.py) * 3));
    if (this.py <= 110) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#0f291e'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#334155'; ctx.fillRect(0, 420, this.W, 120);
    ctx.fillStyle = '#facc15'; ctx.fillRect(420, 70, 120, 24);
    ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.arc(this.px, this.py, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`SLIME BOUNCE • ${this.stuck ? 'STUCK (SPACE TO SLING)' : 'AIRBORNE'} • ALT: ${Math.max(0, Math.round(400 - this.py))}`, 20, 30);
  }
}
export default SlimeBounceOdyssey;
