import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class AirHockeyNeon extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • P1: WASD • P2: Arrows (or AI Bot) • First to 3 Goals • P: Pause';
  }
  setupWorld() {
    this.p1 = { x: 140, y: 270 }; this.p2 = { x: 820, y: 270 };
    this.puck = { x: 480, y: 270, vx: -220, vy: 120 };
    this.s1 = 0; this.s2 = 0; this.t = 0;
  }
  update(dt) {
    this.t += dt;
    const mx = (this.input.anyDown(['KeyD']) ? 1 : 0) - (this.input.anyDown(['KeyA']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS']) ? 1 : 0) - (this.input.anyDown(['KeyW']) ? 1 : 0);
    this.p1.x = Math.max(40, Math.min(450, this.p1.x + mx * 340 * dt));
    this.p1.y = Math.max(50, Math.min(490, this.p1.y + my * 340 * dt));

    const p2y = (this.input.anyDown(['ArrowDown']) ? 1 : 0) - (this.input.anyDown(['ArrowUp']) ? 1 : 0);
    if (p2y !== 0) this.p2.y = Math.max(50, Math.min(490, this.p2.y + p2y * 320 * dt));
    else this.p2.y += Math.sign(this.puck.y - this.p2.y) * 200 * dt;

    this.puck.x += this.puck.vx * dt; this.puck.y += this.puck.vy * dt;
    this.fx.trail(this.puck.x, this.puck.y, { color: '#facc15', size: 7, life: 0.18 });
    if (this.puck.y < 30 || this.puck.y > this.H - 30) {
      this.puck.vy *= -1;
      this.fx.burst(this.puck.x, this.puck.y, { count: 8, colors: ['#38bdf8', '#facc15'], speed: 95 });
    }
    if (Math.hypot(this.puck.x - this.p1.x, this.puck.y - this.p1.y) < 34) {
      this.puck.vx = Math.abs(this.puck.vx) + 40; this.puck.vy += (this.puck.y - this.p1.y) * 4; this.sound?.score?.();
      this.fx.burst(this.puck.x, this.puck.y, { count: 12, colors: ['#38bdf8', '#ffffff'], speed: 120 });
    }
    if (Math.hypot(this.puck.x - this.p2.x, this.puck.y - this.p2.y) < 34) {
      this.puck.vx = -Math.abs(this.puck.vx) - 20; this.sound?.click?.();
      this.fx.burst(this.puck.x, this.puck.y, { count: 12, colors: ['#f43f5e', '#ffffff'], speed: 120 });
    }
    if (this.puck.x > this.W) {
      this.s1++; this.fx.burst(this.W - 20, this.puck.y, { count: 24, colors: ['#38bdf8', '#facc15'], speed: 180 });
      this.puck = { x: 480, y: 270, vx: -220, vy: 90 }; this.sound?.collect?.();
    }
    if (this.puck.x < 0) {
      this.s2++; this.fx.burst(20, this.puck.y, { count: 24, colors: ['#f43f5e', '#facc15'], speed: 180 });
      this.puck = { x: 480, y: 270, vx: 220, vy: -90 }; this.sound?.hit?.();
    }
    this.reportScore(this.s1 * 350);
    if (this.s1 >= 3) this.finishStage(3);
    else if (this.s2 >= 3) this.failGame('AI Bot / P2 scored 3 goals!');
  }
  draw(ctx) {
    drawNeonGrid(ctx, this.W, this.H, 92, 'rgba(56,189,248,0.2)', this.t * 18);
    // Air hockey table frame, rink markings & goal creases
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4;
    ctx.strokeRect(20, 26, this.W - 40, this.H - 52);
    ctx.strokeStyle = 'rgba(56,189,248,0.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(480, 26); ctx.lineTo(480, this.H - 26); ctx.stroke();
    ctx.beginPath(); ctx.arc(480, 270, 72, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(20, 270, 95, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(this.W - 20, 270, 95, Math.PI / 2, Math.PI * 1.5); ctx.stroke();
    drawOrb(ctx, this.p1.x, this.p1.y, 24, '#bae6fd', '#0284c7', '#0c4a6e');
    drawOrb(ctx, this.p2.x, this.p2.y, 24, '#fecdd3', '#e11d48', '#881337');
    drawOrb(ctx, this.puck.x, this.puck.y, 13, '#fef08a', '#facc15', '#a16207');
    drawGlassHud(ctx, this.W, 'AIR HOCKEY NEON (2P/AI)', [
      { label: 'P1', value: `${this.s1}/3`, color: '#38bdf8' },
      { label: 'P2/BOT', value: `${this.s2}/3`, color: '#f43f5e' }
    ], 'WASD: P1 • ARROWS: P2');
  }
}
export default AirHockeyNeon;
