import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class PaddlePongRemix extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • P1: W/S • P2: Up/Down (or AI Bot) • First to 3 Points • P: Pause';
  }
  setupWorld() {
    this.p1y = 270; this.p2y = 270;
    this.ball = { x: 480, y: 270, vx: -280, vy: 130 };
    this.s1 = 0; this.s2 = 0;
  }
  update(dt) {
    const m1 = (this.input.anyDown(['KeyS']) ? 1 : 0) - (this.input.anyDown(['KeyW']) ? 1 : 0);
    this.p1y = Math.max(60, Math.min(480, this.p1y + m1 * 360 * dt));
    const m2 = (this.input.anyDown(['ArrowDown']) ? 1 : 0) - (this.input.anyDown(['ArrowUp']) ? 1 : 0);
    if (m2 !== 0) this.p2y = Math.max(60, Math.min(480, this.p2y + m2 * 360 * dt));
    else this.p2y += Math.sign(this.ball.y - this.p2y) * 190 * dt;

    this.ball.x += this.ball.vx * dt; this.ball.y += this.ball.vy * dt;
    if (this.ball.y < 20 || this.ball.y > this.H - 20) this.ball.vy *= -1;
    if (this.ball.x < 70 && Math.abs(this.ball.y - this.p1y) < 55) { this.ball.vx = Math.abs(this.ball.vx) * 1.05; this.sound?.score?.(); }
    if (this.ball.x > this.W - 70 && Math.abs(this.ball.y - this.p2y) < 55) { this.ball.vx = -Math.abs(this.ball.vx); this.sound?.click?.(); }
    if (this.ball.x > this.W) { this.s1++; this.ball = { x: 480, y: 270, vx: -280, vy: 110 }; this.sound?.collect?.(); }
    if (this.ball.x < 0) { this.s2++; this.ball = { x: 480, y: 270, vx: 280, vy: -110 }; this.sound?.hit?.(); }
    this.reportScore(this.s1 * 350);
    if (this.s1 >= 3) this.finishStage(3);
    else if (this.s2 >= 3) this.failGame('AI Bot / P2 won the Pong match!');
  }
  draw(ctx) {
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(46, this.p1y - 45, 16, 90);
    ctx.fillStyle = '#f43f5e'; ctx.fillRect(this.W - 62, this.p2y - 45, 16, 90);
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(this.ball.x, this.ball.y, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`PADDLE PONG REMIX (LOCAL 2P/AI) • P1 ${this.s1} - ${this.s2} P2/BOT`, 20, 30);
  }
}
export default PaddlePongRemix;
