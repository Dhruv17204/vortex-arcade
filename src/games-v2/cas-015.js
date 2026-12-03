import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawOrb, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class KnifeWheelSpin extends BaseCanvas2DGame {
  getControls() {
    return 'Space/Click: Throw Knife into Spinning Log • Avoid Stuck Knives • Land 6 Knives • P: Pause';
  }
  setupWorld() {
    this.ang = 0; this.stuck = []; this.thrown = 0; this.t = 0;
  }
  update(dt) {
    this.t += dt;
    this.ang = (this.ang + 1.8 * dt) % (Math.PI * 2);
    if (this.input.consumePress('Space')) {
      const hitAng = (Math.PI / 2 - this.ang + Math.PI * 2) % (Math.PI * 2);
      if (this.stuck.some(a => Math.abs(a - hitAng) < 0.28)) {
        this.failGame('Knife collided with another knife!'); return;
      }
      this.stuck.push(hitAng); this.thrown++; this.sound?.collect?.();
      this.fx.burst(480, 290, { count: 14, colors: ['#fde68a', '#f97316', '#e2e8f0'], speed: 130 });
      this.fx.shake(4, 0.14);
    }
    this.reportScore(this.thrown * 180);
    if (this.thrown >= 6) this.finishStage(3);
  }
  draw(ctx) {
    const bg = ctx.createRadialGradient(480, 240, 40, 480, 240, 540);
    bg.addColorStop(0, '#3f2e21'); bg.addColorStop(1, '#120d0a');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, this.W, this.H);
    // Stuck steel throwing knives
    for (const a of this.stuck) {
      const wa = a + this.ang;
      ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(480 + Math.cos(wa) * 68, 220 + Math.sin(wa) * 68);
      ctx.lineTo(480 + Math.cos(wa) * 116, 220 + Math.sin(wa) * 116);
      ctx.stroke();
      ctx.strokeStyle = '#78350f'; ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(480 + Math.cos(wa) * 102, 220 + Math.sin(wa) * 102);
      ctx.lineTo(480 + Math.cos(wa) * 124, 220 + Math.sin(wa) * 124);
      ctx.stroke();
    }
    // Timber target wheel with growth rings
    drawOrb(ctx, 480, 220, 72, '#d97706', '#92400e', '#451a03');
    ctx.strokeStyle = 'rgba(253,230,138,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(480, 220, 46, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(480, 220, 22, 0, Math.PI * 2); ctx.stroke();
    // Ready knife at bottom
    drawBevelBlock(ctx, 474, 410, 12, 42, '#e2e8f0', '#94a3b8', 3);
    drawBevelBlock(ctx, 472, 452, 16, 26, '#78350f', '#451a03', 3);
    drawGlassHud(ctx, this.W, 'KNIFE WHEEL SPIN', [
      { label: 'LANDED', value: `${this.thrown}/6`, color: '#facc15' }
    ], 'SPACE / CLICK: THROW KNIFE');
  }
}
export default KnifeWheelSpin;
