import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class BalloonStomp extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • P1: A/D + Space (Jump) • P2: Arrows (or AI Bot) • Stomp Rival Balloons 3x • P: Pause';
  }
  setupWorld() {
    this.p1 = { x: 220, y: 380, vy: 0 }; this.p2 = { x: 700, y: 380, hp: 3, dir: -1 };
  }
  update(dt) {
    const mx = (this.input.anyDown(['KeyD']) ? 1 : 0) - (this.input.anyDown(['KeyA']) ? 1 : 0);
    this.p1.x = Math.max(40, Math.min(920, this.p1.x + mx * 280 * dt));
    if (this.input.consumePress('Space') && this.p1.y >= 379) { this.p1.vy = -500; this.sound?.jump?.(); }
    this.p1.vy += 1100 * dt; this.p1.y = Math.min(380, this.p1.y + this.p1.vy * dt);
    if (this.p1.y === 380) this.p1.vy = 0;

    this.p2.x += this.p2.dir * 140 * dt;
    if (this.p2.x < 120 || this.p2.x > 840) this.p2.dir *= -1;
    if (this.p1.vy > 0 && Math.abs(this.p1.x - this.p2.x) < 38 && Math.abs(this.p1.y - (this.p2.y - 24)) < 32) {
      this.p1.vy = -420; this.p2.hp--; this.p2.x = 740; this.sound?.collect?.();
    }
    this.reportScore((3 - this.p2.hp) * 350);
    if (this.p2.hp <= 0) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 380, this.W, 160);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(this.p1.x - 14, this.p1.y - 30, 28, 30);
    ctx.fillStyle = '#f43f5e'; ctx.fillRect(this.p2.x - 14, this.p2.y - 30, 28, 30);
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(this.p2.x, this.p2.y - 42, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`BALLOON STOMP (LOCAL 2P/AI) • RIVAL BALLOONS: ${this.p2.hp}/3 • A/D + SPACE`, 20, 30);
  }
}
export default BalloonStomp;
