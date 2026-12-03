import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class NeonSnakeEvolution extends BaseCanvas2DGame {
  getControls() {
    return 'WASD or Arrows: Steer Neon Snake • Eat 5 Energy Orbs • Avoid Walls • P: Pause';
  }
  setupWorld() {
    this.sx = 220; this.sy = 270; this.dx = 1; this.dy = 0; this.t = 0;
    this.trail = []; this.len = 14; this.orbs = 0;
    this.orb = { x: 480, y: 270 };
  }
  update(dt) {
    this.t += dt;
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) { this.dx = 0; this.dy = -1; }
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) { this.dx = 0; this.dy = 1; }
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) { this.dx = -1; this.dy = 0; }
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) { this.dx = 1; this.dy = 0; }
    this.sx += this.dx * 220 * dt; this.sy += this.dy * 220 * dt;
    this.trail.push({ x: this.sx, y: this.sy });
    while (this.trail.length > this.len) this.trail.shift();
    if (Math.hypot(this.sx - this.orb.x, this.sy - this.orb.y) < 28) {
      this.fx.burst(this.orb.x, this.orb.y, { count: 20, colors: ['#facc15', '#4ade80', '#ffffff'], speed: 155 });
      this.fx.ring(this.orb.x, this.orb.y, { color: '#facc15', maxRadius: 48, life: 0.3 });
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
    drawNeonGrid(ctx, this.W, this.H, 92, 'rgba(34,197,94,0.2)', this.t * 22);
    ctx.strokeStyle = 'rgba(34,197,94,0.45)'; ctx.lineWidth = 3;
    ctx.strokeRect(18, 48, this.W - 36, this.H - 66);
    drawOrb(ctx, this.orb.x, this.orb.y, 13 + Math.sin(this.t * 6) * 1.5, '#fef08a', '#facc15', '#ca8a04');
    for (let i = 0; i < this.trail.length; i++) {
      const p = this.trail[i];
      const frac = (i + 1) / this.trail.length;
      const r = 6 + frac * 6;
      if (i === this.trail.length - 1) drawOrb(ctx, p.x, p.y, 13, '#bbf7d0', '#22c55e', '#15803d');
      else {
        ctx.fillStyle = `rgba(34,197,94,${0.35 + frac * 0.65})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      }
    }
    drawGlassHud(ctx, this.W, 'NEON SNAKE EVOLUTION', [
      { label: 'ORBS', value: `${this.orbs}/5`, color: '#facc15' },
      { label: 'LENGTH', value: `${this.len}`, color: '#4ade80' }
    ], 'WASD / ARROWS: STEER');
  }
}
export default NeonSnakeEvolution;
