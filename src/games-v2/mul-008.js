import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class AirHockeyNeon extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • P1: WASD • P2: Arrows (or AI Bot) • First to 3 Goals • P: Pause';
  }
  setupWorld() {
    this.p1 = { x: 140, y: 270 }; this.p2 = { x: 820, y: 270 };
    this.puck = { x: 480, y: 270, vx: -220, vy: 120 };
    this.s1 = 0; this.s2 = 0;
  }
  update(dt) {
    const mx = (this.input.anyDown(['KeyD']) ? 1 : 0) - (this.input.anyDown(['KeyA']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS']) ? 1 : 0) - (this.input.anyDown(['KeyW']) ? 1 : 0);
    this.p1.x = Math.max(40, Math.min(450, this.p1.x + mx * 340 * dt));
    this.p1.y = Math.max(50, Math.min(490, this.p1.y + my * 340 * dt));

    const p2y = (this.input.anyDown(['ArrowDown']) ? 1 : 0) - (this.input.anyDown(['ArrowUp']) ? 1 : 0);
    if (p2y !== 0) this.p2.y = Math.max(50, Math.min(490, this.p2.y + p2y * 320 * dt));
    else this.p2.y += Math.sign(this.puck.y - this.p2.y) * 200 * dt;

    this.puck.x += this.puck.vx * dt; this.puck.y += this.puck.vy * dt;
    if (this.puck.y < 30 || this.puck.y > this.H - 30) this.puck.vy *= -1;
    if (Math.hypot(this.puck.x - this.p1.x, this.puck.y - this.p1.y) < 34) {
      this.puck.vx = Math.abs(this.puck.vx) + 40; this.puck.vy += (this.puck.y - this.p1.y) * 4; this.sound?.score?.();
    }
    if (Math.hypot(this.puck.x - this.p2.x, this.puck.y - this.p2.y) < 34) {
      this.puck.vx = -Math.abs(this.puck.vx) - 20; this.sound?.click?.();
    }
    if (this.puck.x > this.W) { this.s1++; this.puck = { x: 480, y: 270, vx: -220, vy: 90 }; this.sound?.collect?.(); }
    if (this.puck.x < 0) { this.s2++; this.puck = { x: 480, y: 270, vx: 220, vy: -90 }; this.sound?.hit?.(); }
    this.reportScore(this.s1 * 350);
    if (this.s1 >= 3) this.finishStage(3);
    else if (this.s2 >= 3) this.failGame('AI Bot / P2 scored 3 goals!');
  }
  draw(ctx) {
    ctx.fillStyle = '#020617'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(480, 0); ctx.lineTo(480, this.H); ctx.stroke();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.p1.x, this.p1.y, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(this.p2.x, this.p2.y, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(this.puck.x, this.puck.y, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`AIR HOCKEY NEON (LOCAL 2P/AI) • P1 ${this.s1} - ${this.s2} P2/BOT`, 20, 30);
  }
}
export default AirHockeyNeon;
