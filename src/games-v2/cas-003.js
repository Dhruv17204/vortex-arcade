import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class SkywardBrickBreaker extends BaseCanvas2DGame {
  getControls() {
    return 'A/D or Left/Right: Move Paddle • Break All Sky Bricks • P: Pause';
  }
  setupWorld() {
    this.px = 480; this.ball = { x: 480, y: 380, vx: 220, vy: -260 }; this.t = 0;
    this.bricks = [];
    for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) {
      this.bricks.push({ x: 150 + c * 115, y: 110 + r * 44, w: 95, h: 24, row: r, dead: false });
    }
    this.broken = 0;
  }
  update(dt) {
    this.t += dt;
    const dir = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.px = Math.max(70, Math.min(this.W - 70, this.px + dir * 420 * dt));
    this.ball.x += this.ball.vx * dt; this.ball.y += this.ball.vy * dt;
    this.fx.trail(this.ball.x, this.ball.y, { color: '#bae6fd', size: 6, life: 0.2 });
    if (this.ball.x < 12 || this.ball.x > this.W - 12) this.ball.vx *= -1;
    if (this.ball.y < 12) this.ball.vy *= -1;
    if (this.ball.y > 445 && this.ball.y < 475 && Math.abs(this.ball.x - this.px) < 75 && this.ball.vy > 0) {
      this.ball.vy *= -1; this.ball.vx += (this.ball.x - this.px) * 3; this.sound?.score?.();
      this.fx.burst(this.ball.x, 455, { count: 10, colors: ['#38bdf8', '#ffffff'], speed: 110 });
    }
    for (const b of this.bricks) {
      if (!b.dead && this.ball.x > b.x && this.ball.x < b.x + b.w && this.ball.y > b.y && this.ball.y < b.y + b.h) {
        b.dead = true; this.ball.vy *= -1; this.broken++; this.sound?.collect?.();
        this.fx.burst(b.x + b.w * 0.5, b.y + b.h * 0.5, { count: 18, colors: ['#facc15', '#fb923c', '#ffffff'], speed: 150 });
        this.fx.floatText(b.x + b.w * 0.5, b.y, '+100', '#facc15', 14);
        break;
      }
    }
    if (this.ball.y > this.H) { this.ball = { x: this.px, y: 380, vx: 200, vy: -260 }; this.sound?.hit?.(); }
    this.reportScore(this.broken * 100);
    if (this.broken >= 6) this.finishStage(3);
  }
  draw(ctx) {
    drawSky(ctx, this.W, this.H, '#082f49', '#0284c7', '#7dd3fc', { time: this.t, sun: { x: 820, y: 100, r: 36, color: '#fef08a' }, clouds: 6 });
    drawParallaxHills(ctx, this.W, this.H, this.t * 14, [
      { y: 420, amp: 24, freq: 0.008, color: 'rgba(224,242,254,0.22)' },
      { y: 468, amp: 16, freq: 0.015, color: 'rgba(248,250,252,0.3)' }
    ]);
    for (const b of this.bricks) {
      if (b.dead) continue;
      drawBevelBlock(ctx, b.x, b.y, b.w, b.h, b.row === 0 ? '#facc15' : '#fb923c', b.row === 0 ? '#ca8a04' : '#c2410c', 6, '#fef08a');
    }
    drawBevelBlock(ctx, this.px - 62, 453, 124, 18, '#38bdf8', '#0284c7', 9, '#e0f2fe');
    drawOrb(ctx, this.ball.x, this.ball.y, 11, '#ffffff', '#e0f2fe', '#0284c7');
    drawGlassHud(ctx, this.W, 'SKYWARD BRICK BREAKER', [
      { label: 'BROKEN', value: `${this.broken}/6`, color: '#facc15' }
    ], 'A/D: MOVE PADDLE');
  }
}
export default SkywardBrickBreaker;
