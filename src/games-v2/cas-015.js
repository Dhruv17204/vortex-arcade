import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class KnifeWheelSpin extends BaseCanvas2DGame {
  getControls() {
    return 'Space/Click: Throw Knife into Spinning Log • Avoid Stuck Knives • Land 6 Knives • P: Pause';
  }
  setupWorld() {
    this.ang = 0; this.stuck = []; this.thrown = 0;
  }
  update(dt) {
    this.ang = (this.ang + 1.8 * dt) % (Math.PI * 2);
    if (this.input.consumePress('Space')) {
      const hitAng = (Math.PI / 2 - this.ang + Math.PI * 2) % (Math.PI * 2);
      if (this.stuck.some(a => Math.abs(a - hitAng) < 0.28)) {
        this.failGame('Knife collided with another knife!'); return;
      }
      this.stuck.push(hitAng); this.thrown++; this.sound?.collect?.();
    }
    this.reportScore(this.thrown * 180);
    if (this.thrown >= 6) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#1c1917'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#b45309'; ctx.beginPath(); ctx.arc(480, 220, 70, 0, Math.PI * 2); ctx.fill();
    for (const a of this.stuck) {
      const wa = a + this.ang;
      ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(480 + Math.cos(wa) * 70, 220 + Math.sin(wa) * 70);
      ctx.lineTo(480 + Math.cos(wa) * 115, 220 + Math.sin(wa) * 115);
      ctx.stroke();
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`KNIFE WHEEL SPIN • LANDED: ${this.thrown}/6 • SPACE: THROW KNIFE`, 20, 30);
  }
}
export default KnifeWheelSpin;
