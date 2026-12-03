import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawBevelBlock, drawOrb, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class BalloonStomp extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • P1: A/D + Space (Jump) • P2: Arrows (or AI Bot) • Stomp Rival Balloons 3x • P: Pause';
  }
  setupWorld() {
    this.p1 = { x: 220, y: 380, vy: 0 }; this.p2 = { x: 700, y: 380, hp: 3, dir: -1 }; this.t = 0;
  }
  update(dt) {
    this.t += dt;
    const mx = (this.input.anyDown(['KeyD']) ? 1 : 0) - (this.input.anyDown(['KeyA']) ? 1 : 0);
    this.p1.x = Math.max(40, Math.min(920, this.p1.x + mx * 280 * dt));
    if (this.input.consumePress('Space') && this.p1.y >= 379) {
      this.p1.vy = -500; this.sound?.jump?.();
      this.fx.burst(this.p1.x, 380, { count: 8, colors: ['#38bdf8', '#ffffff'], speed: 90 });
    }
    this.p1.vy += 1100 * dt; this.p1.y = Math.min(380, this.p1.y + this.p1.vy * dt);
    if (this.p1.y === 380) this.p1.vy = 0;

    this.p2.x += this.p2.dir * 140 * dt;
    if (this.p2.x < 120 || this.p2.x > 840) this.p2.dir *= -1;
    if (this.p1.vy > 0 && Math.abs(this.p1.x - this.p2.x) < 38 && Math.abs(this.p1.y - (this.p2.y - 24)) < 32) {
      this.fx.burst(this.p2.x, this.p2.y - 42, { count: 22, colors: ['#facc15', '#f43f5e', '#ffffff'], speed: 170 });
      this.fx.ring(this.p2.x, this.p2.y - 42, { color: '#facc15', maxRadius: 48, life: 0.3 });
      this.fx.floatText(this.p2.x, this.p2.y - 68, 'POP!', '#facc15', 16);
      this.p1.vy = -420; this.p2.hp--; this.p2.x = 740; this.sound?.collect?.();
    }
    this.reportScore((3 - this.p2.hp) * 350);
    if (this.p2.hp <= 0) this.finishStage(3);
  }
  draw(ctx) {
    drawSky(ctx, this.W, 382, '#0c4a6e', '#38bdf8', '#bae6fd', { time: this.t, sun: { x: 820, y: 92, r: 34, color: '#fef08a' }, clouds: 6 });
    drawParallaxHills(ctx, this.W, 382, this.t * 10, [
      { y: 295, amp: 24, freq: 0.008, color: '#0369a1' },
      { y: 340, amp: 16, freq: 0.015, color: '#0284c7' }
    ]);
    // Carnival boardwalk stage
    drawBevelBlock(ctx, 0, 380, this.W, 160, '#b45309', '#451a03', 0);
    ctx.fillStyle = '#22c55e'; ctx.fillRect(0, 380, this.W, 12);
    // Floating player & rival balloons
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(this.p1.x, this.p1.y - 28); ctx.lineTo(this.p1.x, this.p1.y - 46); ctx.stroke();
    drawOrb(ctx, this.p1.x, this.p1.y - 54, 13, '#bae6fd', '#38bdf8', '#0284c7');
    ctx.beginPath(); ctx.moveTo(this.p2.x, this.p2.y - 28); ctx.lineTo(this.p2.x, this.p2.y - 42); ctx.stroke();
    drawOrb(ctx, this.p2.x, this.p2.y - 46, 14, '#fef08a', '#facc15', '#ca8a04');
    drawCharacterSprite(ctx, this.p1.x, this.p1.y, { scale: 1.0, bodyCol: '#0284c7', trimCol: '#7dd3fc', skinCol: '#fde68a', facing: 1, walkPhase: this.t * 9, hat: 'cap' });
    drawCharacterSprite(ctx, this.p2.x, this.p2.y, { scale: 1.0, bodyCol: '#e11d48', trimCol: '#fda4af', skinCol: '#fde68a', facing: this.p2.dir, walkPhase: this.t * 9, hat: 'cap' });
    drawGlassHud(ctx, this.W, 'BALLOON STOMP (2P/AI)', [
      { label: 'RIVAL BALLOONS', value: `${this.p2.hp}/3`, color: '#facc15' }
    ], 'A/D: MOVE • SPACE: JUMP');
  }
}
export default BalloonStomp;
