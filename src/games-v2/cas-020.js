import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class SpinningTopDuel extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Steer Bey-Top • Space: Spin Burst • Knock Rival Top Out of Bowl • P: Pause';
  }
  setupWorld() {
    this.p1 = { x: 420, y: 270, vx: 0, vy: 0 };
    this.p2 = { x: 540, y: 270, vx: 0, vy: 0 };
    this.kos = 0; this.t = 0;
  }
  update(dt) {
    this.t += dt;
    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    this.p1.vx += mx * 460 * dt; this.p1.vy += my * 460 * dt;
    if (this.input.consumePress('Space')) {
      this.p1.vx += (mx || 1) * 280; this.p1.vy += my * 280; this.sound?.score?.();
      this.fx.ring(this.p1.x, this.p1.y, { color: '#38bdf8', maxRadius: 48, life: 0.28 });
    }
    this.p1.vx *= Math.pow(0.2, dt); this.p1.vy *= Math.pow(0.2, dt);
    this.p1.x += this.p1.vx * dt; this.p1.y += this.p1.vy * dt;

    this.p2.vx += Math.sign(this.p1.x - this.p2.x) * 140 * dt;
    this.p2.vy += Math.sign(this.p1.y - this.p2.y) * 140 * dt;
    this.p2.vx *= Math.pow(0.25, dt); this.p2.vy *= Math.pow(0.25, dt);
    this.p2.x += this.p2.vx * dt; this.p2.y += this.p2.vy * dt;

    const dx = this.p2.x - this.p1.x, dy = this.p2.y - this.p1.y;
    const d = Math.hypot(dx, dy);
    if (d < 44 && d > 0.1) {
      this.p2.vx += (dx / d) * 340; this.p2.vy += (dy / d) * 340; this.sound?.hit?.();
      this.fx.burst((this.p1.x + this.p2.x) * 0.5, (this.p1.y + this.p2.y) * 0.5, { count: 16, colors: ['#facc15', '#38bdf8', '#ffffff'], speed: 170 });
      this.fx.shake(4, 0.15);
    }
    if (Math.hypot(this.p2.x - 480, this.p2.y - 270) > 195) {
      this.fx.burst(this.p2.x, this.p2.y, { count: 24, colors: ['#f43f5e', '#facc15'], speed: 185 });
      this.kos++; this.p2 = { x: 540, y: 270, vx: 0, vy: 0 }; this.sound?.collect?.();
    }
    this.reportScore(this.kos * 500);
    if (this.kos >= 2) this.finishStage(3);
  }
  draw(ctx) {
    drawNeonGrid(ctx, this.W, this.H, 92, 'rgba(56,189,248,0.18)', this.t * 18);
    // Beyblade stadium bowl dish
    const dish = ctx.createRadialGradient(480, 270, 20, 480, 270, 195);
    dish.addColorStop(0, '#0f172a'); dish.addColorStop(0.75, '#1e293b'); dish.addColorStop(1, '#334155');
    ctx.fillStyle = dish; ctx.beginPath(); ctx.arc(480, 270, 194, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(480, 270, 192, 0, Math.PI * 2); ctx.stroke();
    const drawTop = (x, y, hi, mid, edge) => {
      drawOrb(ctx, x, y, 22, hi, mid, edge);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2.5;
      for (let i = 0; i < 3; i++) {
        const a = this.t * 14 + (i * Math.PI * 2) / 3;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 18, y + Math.sin(a) * 18); ctx.stroke();
      }
    };
    drawTop(this.p1.x, this.p1.y, '#bae6fd', '#38bdf8', '#0284c7');
    drawTop(this.p2.x, this.p2.y, '#fecdd3', '#f43f5e', '#9f1239');
    drawGlassHud(ctx, this.W, 'SPINNING TOP DUEL', [
      { label: 'RING-OUTS', value: `${this.kos}/2`, color: '#38bdf8' }
    ], 'WASD: STEER • SPACE: SPIN BURST');
  }
}
export default SpinningTopDuel;
