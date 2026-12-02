import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class BubbleReefShooter extends BaseCanvas2DGame {
  getControls() {
    return 'A/D or Left/Right: Aim Cannon • Space: Fire Bubble • Pop 6 Reef Bubbles • P: Pause';
  }
  setupWorld() {
    this.ang = -Math.PI / 2; this.shots = []; this.popped = 0;
    this.bubbles = Array.from({ length: 6 }, (_, i) => ({ x: 230 + i * 100, y: 120, dead: false }));
  }
  update(dt) {
    const dir = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.ang = Math.max(-2.6, Math.min(-0.5, this.ang + dir * 1.8 * dt));
    if (this.input.consumePress('Space')) {
      this.shots.push({ x: 480, y: 460, vx: Math.cos(this.ang) * 460, vy: Math.sin(this.ang) * 460 });
      this.sound?.jump?.();
    }
    for (const s of this.shots) {
      if (s.y < -20) continue;
      s.x += s.vx * dt; s.y += s.vy * dt;
      for (const b of this.bubbles) {
        if (!b.dead && Math.hypot(b.x - s.x, b.y - s.y) < 34) {
          b.dead = true; s.y = -999; this.popped++; this.sound?.collect?.(); break;
        }
      }
    }
    this.reportScore(this.popped * 200);
    if (this.popped >= 6) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#042f2e'; ctx.fillRect(0, 0, this.W, this.H);
    for (const b of this.bubbles) {
      if (b.dead) continue;
      ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(b.x, b.y, 24, 0, Math.PI * 2); ctx.fill();
    }
    for (const s of this.shots) if (s.y > 0) { ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(s.x, s.y, 12, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(480, 460); ctx.lineTo(480 + Math.cos(this.ang) * 55, 460 + Math.sin(this.ang) * 55); ctx.stroke();
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`BUBBLE REEF SHOOTER • POPPED: ${this.popped}/6 • A/D: AIM • SPACE: SHOOT`, 20, 30);
  }
}
export default BubbleReefShooter;
