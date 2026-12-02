import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class SumoRingGiants extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • P1: WASD + Space (Shove) • P2: Arrows (or AI Bot) • Push Out of Ring • P: Pause';
  }
  setupWorld() {
    this.p1 = { x: 420, y: 270, vx: 0, vy: 0 };
    this.p2 = { x: 540, y: 270, vx: 0, vy: 0 };
    this.wins = 0;
  }
  update(dt) {
    const mx = (this.input.anyDown(['KeyD']) ? 1 : 0) - (this.input.anyDown(['KeyA']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS']) ? 1 : 0) - (this.input.anyDown(['KeyW']) ? 1 : 0);
    this.p1.vx += mx * 460 * dt; this.p1.vy += my * 460 * dt;
    if (this.input.consumePress('Space')) { this.p1.vx += (mx || 1) * 260; this.p1.vy += my * 260; this.sound?.jump?.(); }
    this.p1.vx *= Math.pow(0.15, dt); this.p1.vy *= Math.pow(0.15, dt);
    this.p1.x += this.p1.vx * dt; this.p1.y += this.p1.vy * dt;

    this.p2.vx += Math.sign(this.p1.x - this.p2.x) * 180 * dt;
    this.p2.vy += Math.sign(this.p1.y - this.p2.y) * 180 * dt;
    this.p2.vx *= Math.pow(0.2, dt); this.p2.vy *= Math.pow(0.2, dt);
    this.p2.x += this.p2.vx * dt; this.p2.y += this.p2.vy * dt;

    const dx = this.p2.x - this.p1.x, dy = this.p2.y - this.p1.y;
    const d = Math.hypot(dx, dy);
    if (d < 48 && d > 0.1) {
      this.p2.vx += (dx / d) * 320; this.p2.vy += (dy / d) * 320;
      this.sound?.hit?.();
    }
    if (Math.hypot(this.p2.x - 480, this.p2.y - 270) > 195) {
      this.wins++; this.p1 = { x: 420, y: 270, vx: 0, vy: 0 }; this.p2 = { x: 540, y: 270, vx: 0, vy: 0 }; this.sound?.collect?.();
    }
    if (Math.hypot(this.p1.x - 480, this.p1.y - 270) > 195) { this.failGame('Pushed out of the Sumo ring!'); return; }
    this.reportScore(this.wins * 500);
    if (this.wins >= 2) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#1c1917'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(480, 270, 190, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.p1.x, this.p1.y, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(this.p2.x, this.p2.y, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`SUMO RING GIANTS (LOCAL 2P/AI) • RING-OUTS: ${this.wins}/2 • SPACE: SHOVE`, 20, 30);
  }
}
export default SumoRingGiants;
