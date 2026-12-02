import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class SpinningTopDuel extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Steer Bey-Top • Space: Spin Burst • Knock Rival Top Out of Bowl • P: Pause';
  }
  setupWorld() {
    this.p1 = { x: 420, y: 270, vx: 0, vy: 0 };
    this.p2 = { x: 540, y: 270, vx: 0, vy: 0 };
    this.kos = 0;
  }
  update(dt) {
    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    this.p1.vx += mx * 460 * dt; this.p1.vy += my * 460 * dt;
    if (this.input.consumePress('Space')) { this.p1.vx += (mx || 1) * 280; this.p1.vy += my * 280; this.sound?.score?.(); }
    this.p1.vx *= Math.pow(0.2, dt); this.p1.vy *= Math.pow(0.2, dt);
    this.p1.x += this.p1.vx * dt; this.p1.y += this.p1.vy * dt;

    this.p2.vx += Math.sign(this.p1.x - this.p2.x) * 140 * dt;
    this.p2.vy += Math.sign(this.p1.y - this.p2.y) * 140 * dt;
    this.p2.vx *= Math.pow(0.25, dt); this.p2.vy *= Math.pow(0.25, dt);
    this.p2.x += this.p2.vx * dt; this.p2.y += this.p2.vy * dt;

    const dx = this.p2.x - this.p1.x, dy = this.p2.y - this.p1.y;
    const d = Math.hypot(dx, dy);
    if (d < 44 && d > 0.1) { this.p2.vx += (dx / d) * 340; this.p2.vy += (dy / d) * 340; this.sound?.hit?.(); }
    if (Math.hypot(this.p2.x - 480, this.p2.y - 270) > 195) {
      this.kos++; this.p2 = { x: 540, y: 270, vx: 0, vy: 0 }; this.sound?.collect?.();
    }
    this.reportScore(this.kos * 500);
    if (this.kos >= 2) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(480, 270, 190, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.p1.x, this.p1.y, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(this.p2.x, this.p2.y, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`SPINNING TOP DUEL • RING-OUTS: ${this.kos}/2 • WASD + SPACE: SPIN BURST`, 20, 30);
  }
}
export default SpinningTopDuel;
