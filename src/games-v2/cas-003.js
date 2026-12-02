import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class SkywardBrickBreaker extends BaseCanvas2DGame {
  getControls() {
    return 'A/D or Left/Right: Move Paddle • Break All Sky Bricks • P: Pause';
  }
  setupWorld() {
    this.px = 480; this.ball = { x: 480, y: 380, vx: 220, vy: -260 };
    this.bricks = [];
    for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) {
      this.bricks.push({ x: 150 + c * 115, y: 110 + r * 44, w: 95, h: 24, dead: false });
    }
    this.broken = 0;
  }
  update(dt) {
    const dir = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.px = Math.max(70, Math.min(this.W - 70, this.px + dir * 420 * dt));
    this.ball.x += this.ball.vx * dt; this.ball.y += this.ball.vy * dt;
    if (this.ball.x < 12 || this.ball.x > this.W - 12) this.ball.vx *= -1;
    if (this.ball.y < 12) this.ball.vy *= -1;
    if (this.ball.y > 445 && this.ball.y < 475 && Math.abs(this.ball.x - this.px) < 75 && this.ball.vy > 0) {
      this.ball.vy *= -1; this.ball.vx += (this.ball.x - this.px) * 3; this.sound?.score?.();
    }
    for (const b of this.bricks) {
      if (!b.dead && this.ball.x > b.x && this.ball.x < b.x + b.w && this.ball.y > b.y && this.ball.y < b.y + b.h) {
        b.dead = true; this.ball.vy *= -1; this.broken++; this.sound?.collect?.(); break;
      }
    }
    if (this.ball.y > this.H) { this.ball = { x: this.px, y: 380, vx: 200, vy: -260 }; this.sound?.hit?.(); }
    this.reportScore(this.broken * 100);
    if (this.broken >= 6) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#0c4a6e'; ctx.fillRect(0, 0, this.W, this.H);
    for (const b of this.bricks) {
      if (b.dead) continue;
      ctx.fillStyle = '#facc15'; ctx.fillRect(b.x, b.y, b.w, b.h);
    }
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(this.px - 60, 455, 120, 16);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(this.ball.x, this.ball.y, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`SKYWARD BRICK BREAKER • BROKEN: ${this.broken}/6 • A/D: PADDLE`, 20, 30);
  }
}
export default SkywardBrickBreaker;
