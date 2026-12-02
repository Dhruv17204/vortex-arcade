import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class LaserVolleyball extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • P1: A/D + Space (Jump Spike) • P2: Arrows (or AI Bot) • Score 3 Points • P: Pause';
  }
  setupWorld() {
    this.p1 = { x: 220, y: 400, vy: 0 }; this.p2 = { x: 740, y: 400 };
    this.ball = { x: 260, y: 180, vx: 180, vy: 0 };
    this.s1 = 0; this.s2 = 0;
  }
  update(dt) {
    const mx = (this.input.anyDown(['KeyD']) ? 1 : 0) - (this.input.anyDown(['KeyA']) ? 1 : 0);
    this.p1.x = Math.max(40, Math.min(440, this.p1.x + mx * 290 * dt));
    if (this.input.consumePress('Space') && this.p1.y >= 399) { this.p1.vy = -440; this.sound?.jump?.(); }
    this.p1.vy += 1050 * dt; this.p1.y = Math.min(400, this.p1.y + this.p1.vy * dt);
    if (this.p1.y === 400) this.p1.vy = 0;

    this.p2.x += Math.sign(this.ball.x - this.p2.x) * 170 * dt;
    this.p2.x = Math.max(520, Math.min(920, this.p2.x));

    this.ball.vy += 420 * dt;
    this.ball.x += this.ball.vx * dt; this.ball.y += this.ball.vy * dt;
    if (this.ball.x < 20 || this.ball.x > this.W - 20) this.ball.vx *= -1;
    if (Math.hypot(this.ball.x - this.p1.x, this.ball.y - this.p1.y) < 38) { this.ball.vy = -360; this.ball.vx = 220; this.sound?.score?.(); }
    if (Math.hypot(this.ball.x - this.p2.x, this.ball.y - this.p2.y) < 38) { this.ball.vy = -340; this.ball.vx = -200; this.sound?.click?.(); }
    if (this.ball.y >= 420) {
      if (this.ball.x > 480) { this.s1++; this.sound?.collect?.(); }
      else { this.s2++; this.sound?.hit?.(); }
      this.ball = { x: 260, y: 180, vx: 180, vy: 0 };
    }
    this.reportScore(this.s1 * 350);
    if (this.s1 >= 3) this.finishStage(3);
    else if (this.s2 >= 3) this.failGame('AI Bot / P2 won the match!');
  }
  draw(ctx) {
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#334155'; ctx.fillRect(0, 420, this.W, 120);
    ctx.fillStyle = '#f43f5e'; ctx.fillRect(475, 290, 10, 130);
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.p1.x, this.p1.y - 16, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(this.p2.x, this.p2.y - 16, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(this.ball.x, this.ball.y, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`LASER VOLLEYBALL (LOCAL 2P/AI) • P1 ${this.s1} - ${this.s2} P2/BOT`, 20, 30);
  }
}
export default LaserVolleyball;
