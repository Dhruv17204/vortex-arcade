import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawBevelBlock, drawOrb, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class LaserVolleyball extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • P1: A/D + Space (Jump Spike) • P2: Arrows (or AI Bot) • Score 3 Points • P: Pause';
  }
  setupWorld() {
    this.p1 = { x: 220, y: 400, vy: 0 }; this.p2 = { x: 740, y: 400 };
    this.ball = { x: 260, y: 180, vx: 180, vy: 0 };
    this.s1 = 0; this.s2 = 0; this.t = 0;
  }
  update(dt) {
    this.t += dt;
    const mx = (this.input.anyDown(['KeyD']) ? 1 : 0) - (this.input.anyDown(['KeyA']) ? 1 : 0);
    this.p1.x = Math.max(40, Math.min(440, this.p1.x + mx * 290 * dt));
    if (this.input.consumePress('Space') && this.p1.y >= 399) {
      this.p1.vy = -440; this.sound?.jump?.();
      this.fx.burst(this.p1.x, 418, { count: 8, colors: ['#38bdf8', '#ffffff'], speed: 95 });
    }
    this.p1.vy += 1050 * dt; this.p1.y = Math.min(400, this.p1.y + this.p1.vy * dt);
    if (this.p1.y === 400) this.p1.vy = 0;

    this.p2.x += Math.sign(this.ball.x - this.p2.x) * 170 * dt;
    this.p2.x = Math.max(520, Math.min(920, this.p2.x));

    this.ball.vy += 420 * dt;
    this.ball.x += this.ball.vx * dt; this.ball.y += this.ball.vy * dt;
    this.fx.trail(this.ball.x, this.ball.y, { color: '#facc15', size: 6, life: 0.2 });
    if (this.ball.x < 20 || this.ball.x > this.W - 20) this.ball.vx *= -1;
    if (Math.hypot(this.ball.x - this.p1.x, this.ball.y - this.p1.y) < 38) {
      this.ball.vy = -360; this.ball.vx = 220; this.sound?.score?.();
      this.fx.burst(this.ball.x, this.ball.y, { count: 12, colors: ['#38bdf8', '#facc15'], speed: 120 });
    }
    if (Math.hypot(this.ball.x - this.p2.x, this.ball.y - this.p2.y) < 38) {
      this.ball.vy = -340; this.ball.vx = -200; this.sound?.click?.();
      this.fx.burst(this.ball.x, this.ball.y, { count: 12, colors: ['#f43f5e', '#facc15'], speed: 120 });
    }
    if (this.ball.y >= 420) {
      if (this.ball.x > 480) { this.s1++; this.sound?.collect?.(); }
      else { this.s2++; this.sound?.hit?.(); }
      this.fx.burst(this.ball.x, 420, { count: 22, colors: ['#facc15', '#ffffff'], speed: 165 });
      this.ball = { x: 260, y: 180, vx: 180, vy: 0 };
    }
    this.reportScore(this.s1 * 350);
    if (this.s1 >= 3) this.finishStage(3);
    else if (this.s2 >= 3) this.failGame('AI Bot / P2 won the match!');
  }
  draw(ctx) {
    drawNeonGrid(ctx, this.W, 420, 95, 'rgba(244,63,94,0.18)', this.t * 16);
    drawBevelBlock(ctx, 0, 420, this.W, 120, '#334155', '#0f172a', 0);
    // Laser net beam & net post
    drawBevelBlock(ctx, 473, 286, 14, 134, '#f43f5e', '#881337', 5, '#fda4af');
    drawCharacterSprite(ctx, this.p1.x, this.p1.y + 18, { scale: 1.05, bodyCol: '#0284c7', trimCol: '#7dd3fc', skinCol: '#fde68a', facing: 1, walkPhase: this.t * 8, hat: 'cap' });
    drawCharacterSprite(ctx, this.p2.x, this.p2.y + 18, { scale: 1.05, bodyCol: '#e11d48', trimCol: '#fda4af', skinCol: '#fde68a', facing: -1, walkPhase: this.t * 8, hat: 'cap' });
    drawOrb(ctx, this.ball.x, this.ball.y, 13, '#fef08a', '#facc15', '#a16207');
    drawGlassHud(ctx, this.W, 'LASER VOLLEYBALL (2P/AI)', [
      { label: 'P1', value: `${this.s1}/3`, color: '#38bdf8' },
      { label: 'P2/BOT', value: `${this.s2}/3`, color: '#f43f5e' }
    ], 'A/D: MOVE • SPACE: JUMP SPIKE');
  }
}
export default LaserVolleyball;
