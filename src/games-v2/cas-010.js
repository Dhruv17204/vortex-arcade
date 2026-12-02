import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class NeonSnakeEvolution extends BaseCanvas2DGame {
  getControls() {
    return 'WASD or Arrows: Steer Neon Snake • Eat 5 Energy Orbs • Avoid Walls • P: Pause';
  }
  setupWorld() {
    this.sx = 220; this.sy = 270; this.dx = 1; this.dy = 0;
    this.trail = []; this.len = 14; this.orbs = 0;
    this.orb = { x: 480, y: 270 };
  }
  update(dt) {
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) { this.dx = 0; this.dy = -1; }
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) { this.dx = 0; this.dy = 1; }
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) { this.dx = -1; this.dy = 0; }
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) { this.dx = 1; this.dy = 0; }
    this.sx += this.dx * 220 * dt; this.sy += this.dy * 220 * dt;
    this.trail.push({ x: this.sx, y: this.sy });
    while (this.trail.length > this.len) this.trail.shift();
    if (Math.hypot(this.sx - this.orb.x, this.sy - this.orb.y) < 28) {
      this.orbs++; this.len += 8; this.sound?.collect?.();
      this.orb = { x: 180 + (this.orbs * 130) % 600, y: 140 + (this.orbs * 95) % 260 };
    }
    if (this.sx < 20 || this.sx > this.W - 20 || this.sy < 50 || this.sy > this.H - 20) {
      this.failGame('Crashed into arena wall!'); return;
    }
    this.reportScore(this.orbs * 200);
    if (this.orbs >= 5) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(this.orb.x, this.orb.y, 12, 0, Math.PI * 2); ctx.fill();
    for (const p of this.trail) {
      ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`NEON SNAKE EVOLUTION • ORBS: ${this.orbs}/5 • WASD: STEER`, 20, 30);
  }
}
export default NeonSnakeEvolution;
