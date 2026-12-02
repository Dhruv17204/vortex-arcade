import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class FroggyLilyLeap extends BaseCanvas2DGame {
  getControls() {
    return 'Hold Space/W: Charge Hop Power & Release to Leap • E/Enter: Tongue-Snatch Flies • Reach Far Bank • P: Pause';
  }
  setupWorld() {
    this.fx = 80; this.fy = 360; this.vx = 0; this.vy = 0;
    this.charge = 0; this.onPad = true; this.tongue = 0;
    this.flies = 0;
    this.pads = [
      { x: 40, y: 360, w: 90 },
      { x: 210, y: 360, w: 85 },
      { x: 370, y: 340, w: 85 },
      { x: 540, y: 360, w: 85 },
      { x: 700, y: 340, w: 85 },
      { x: 850, y: 360, w: 95 }
    ];
    this.flyList = [
      { x: 290, y: 270, got: false },
      { x: 460, y: 250, got: false },
      { x: 620, y: 265, got: false },
      { x: 780, y: 250, got: false }
    ];
  }
  update(dt) {
    if (this.tongue > 0) this.tongue -= dt;
    if (this.input.consumePress('KeyE') || this.input.consumePress('Enter')) {
      this.tongue = 0.22;
      this.sound?.click?.();
    }
    if (this.tongue > 0) {
      for (const fl of this.flyList) {
        if (!fl.got && Math.hypot(fl.x - this.fx, fl.y - this.fy) < 120) {
          fl.got = true; this.flies++; this.sound?.collect?.();
        }
      }
    }
    if (this.onPad) {
      if (this.input.anyDown(['Space', 'KeyW', 'ArrowUp'])) {
        this.charge = Math.min(1, this.charge + dt * 1.4);
      } else if (this.charge > 0) {
        const power = 260 + this.charge * 340;
        this.vx = power * 0.72;
        this.vy = -power * 0.95;
        this.onPad = false;
        this.charge = 0;
        this.sound?.jump?.();
      }
    } else {
      const prevY = this.fy;
      this.fx += this.vx * dt;
      this.vy += 900 * dt;
      this.fy += this.vy * dt;
      for (const p of this.pads) {
        if (this.fx > p.x && this.fx < p.x + p.w && prevY <= p.y && this.fy >= p.y && this.vy >= 0) {
          this.fy = p.y; this.vx = 0; this.vy = 0; this.onPad = true;
          this.sound?.score?.();
          break;
        }
      }
      if (this.fy > 470) {
        this.sound?.hit?.();
        this.fx = 80; this.fy = 360; this.vx = 0; this.vy = 0; this.onPad = true;
      }
    }
    this.reportScore(Math.round(this.fx) + this.flies * 150);
    if (this.fx >= 860 && this.onPad) this.finishStage(this.flies >= 2 ? 3 : 2);
  }
  draw(ctx) {
    ctx.fillStyle = '#042f2e'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#0e7490'; ctx.fillRect(0, 380, this.W, 160);
    ctx.fillStyle = '#22c55e';
    for (const p of this.pads) ctx.fillRect(p.x, p.y, p.w, 14);
    for (const fl of this.flyList) {
      if (fl.got) continue;
      ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(fl.x, fl.y, 7, 0, Math.PI * 2); ctx.fill();
    }
    if (this.tongue > 0) {
      ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(this.fx, this.fy - 14); ctx.lineTo(this.fx + 75, this.fy - 55); ctx.stroke();
    }
    ctx.fillStyle = '#4ade80';
    ctx.beginPath(); ctx.arc(this.fx, this.fy - 14, 15, 0, Math.PI * 2); ctx.fill();
    if (this.charge > 0) {
      ctx.fillStyle = '#facc15'; ctx.fillRect(this.fx - 25, this.fy - 44, 50 * this.charge, 7);
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`FROGGY LILY LEAP • FLIES: ${this.flies}/4 • X: ${Math.round(this.fx)}/860 • HOLD SPACE TO HOP`, 20, 30);
  }
}
export default FroggyLilyLeap;
