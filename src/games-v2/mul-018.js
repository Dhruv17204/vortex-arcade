import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class PaddlePongRemix extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • P1: W/S • P2: Up/Down (or AI Bot) • First to 3 Points • P: Pause';
  }
  setupWorld() {
    this.p1y = 270; this.p2y = 270;
    this.ball = { x: 480, y: 270, vx: -280, vy: 130 };
    this.s1 = 0; this.s2 = 0; this.t = 0;
  }
  update(dt) {
    this.t += dt;
    const m1 = (this.input.anyDown(['KeyS']) ? 1 : 0) - (this.input.anyDown(['KeyW']) ? 1 : 0);
    this.p1y = Math.max(60, Math.min(480, this.p1y + m1 * 360 * dt));
    const m2 = (this.input.anyDown(['ArrowDown']) ? 1 : 0) - (this.input.anyDown(['ArrowUp']) ? 1 : 0);
    if (m2 !== 0) this.p2y = Math.max(60, Math.min(480, this.p2y + m2 * 360 * dt));
    else this.p2y += Math.sign(this.ball.y - this.p2y) * 190 * dt;

    this.ball.x += this.ball.vx * dt; this.ball.y += this.ball.vy * dt;
    this.fx.trail(this.ball.x, this.ball.y, { color: '#facc15', size: 6, life: 0.2 });
    if (this.ball.y < 20 || this.ball.y > this.H - 20) {
      this.ball.vy *= -1;
      this.fx.burst(this.ball.x, this.ball.y, { count: 8, colors: ['#38bdf8', '#facc15'], speed: 90 });
    }
    if (this.ball.x < 70 && Math.abs(this.ball.y - this.p1y) < 55) {
      this.ball.vx = Math.abs(this.ball.vx) * 1.05; this.sound?.score?.();
      this.fx.burst(62, this.ball.y, { count: 14, colors: ['#38bdf8', '#ffffff'], speed: 120 });
    }
    if (this.ball.x > this.W - 70 && Math.abs(this.ball.y - this.p2y) < 55) {
      this.ball.vx = -Math.abs(this.ball.vx); this.sound?.click?.();
      this.fx.burst(this.W - 62, this.ball.y, { count: 14, colors: ['#f43f5e', '#ffffff'], speed: 120 });
    }
    if (this.ball.x > this.W) {
      this.s1++; this.fx.burst(this.W - 20, this.ball.y, { count: 24, colors: ['#38bdf8', '#facc15'], speed: 170 });
      this.ball = { x: 480, y: 270, vx: -280, vy: 110 }; this.sound?.collect?.();
    }
    if (this.ball.x < 0) {
      this.s2++; this.fx.burst(20, this.ball.y, { count: 24, colors: ['#f43f5e', '#facc15'], speed: 170 });
      this.ball = { x: 480, y: 270, vx: 280, vy: -110 }; this.sound?.hit?.();
    }
    this.reportScore(this.s1 * 350);
    if (this.s1 >= 3) this.finishStage(3);
    else if (this.s2 >= 3) this.failGame('AI Bot / P2 won the Pong match!');
  }
  draw(ctx) {
    drawNeonGrid(ctx, this.W, this.H, 92, 'rgba(56,189,248,0.18)', this.t * 20);
    ctx.setLineDash([12, 10]); ctx.strokeStyle = 'rgba(248,250,252,0.28)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(480, 50); ctx.lineTo(480, this.H - 20); ctx.stroke(); ctx.setLineDash([]);
    drawBevelBlock(ctx, 44, this.p1y - 46, 18, 92, '#38bdf8', '#0284c7', 9, '#bae6fd');
    drawBevelBlock(ctx, this.W - 62, this.p2y - 46, 18, 92, '#f43f5e', '#9f1239', 9, '#fecdd3');
    drawOrb(ctx, this.ball.x, this.ball.y, 11, '#fef08a', '#facc15', '#a16207');
    drawGlassHud(ctx, this.W, 'PADDLE PONG REMIX (2P/AI)', [
      { label: 'P1', value: `${this.s1}/3`, color: '#38bdf8' },
      { label: 'P2/BOT', value: `${this.s2}/3`, color: '#f43f5e' }
    ], 'W/S: P1 • ARROWS: P2');
  }
}
export default PaddlePongRemix;
