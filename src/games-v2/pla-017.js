import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class PogoBot extends BaseCanvas2DGame {
  getControls() {
    return 'A/D or Left/Right: Air-Tilt Pogo Bot • Space: Super Spring Boost • Collect Batteries & Reach Pad • P: Pause';
  }
  setupWorld() {
    this.bx = 90; this.by = 340; this.vx = 0; this.vy = 0; this.tilt = 0;
    this.boost = false; this.cells = 0;
    this.platforms = [
      { x: 40, y: 420, w: 140 },
      { x: 240, y: 380, w: 120 },
      { x: 420, y: 330, w: 120 },
      { x: 600, y: 280, w: 120 },
      { x: 780, y: 240, w: 140 }
    ];
    this.batteries = [
      { x: 300, y: 320, got: false },
      { x: 480, y: 270, got: false },
      { x: 660, y: 220, got: false }
    ];
  }
  update(dt) {
    const dir = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.tilt = dir * 0.35;
    this.vx += dir * 480 * dt;
    this.vx *= Math.pow(0.4, dt);
    if (this.input.consumePress('Space')) this.boost = true;

    const prevY = this.by;
    this.bx = Math.max(20, Math.min(this.W - 20, this.bx + this.vx * dt));
    this.vy += 980 * dt;
    this.by += this.vy * dt;

    for (const p of this.platforms) {
      if (this.bx > p.x && this.bx < p.x + p.w && prevY <= p.y && this.by >= p.y && this.vy >= 0) {
        this.by = p.y;
        this.vy = this.boost ? -540 : -430;
        this.boost = false;
        this.sound?.jump?.();
        break;
      }
    }
    for (const bat of this.batteries) {
      if (!bat.got && Math.hypot(bat.x - this.bx, bat.y - (this.by - 20)) < 26) {
        bat.got = true; this.cells++; this.sound?.collect?.();
      }
    }
    if (this.by > this.H + 30) {
      this.sound?.hit?.();
      this.bx = 90; this.by = 340; this.vx = 0; this.vy = 0;
    }
    this.reportScore(Math.round(this.bx) + this.cells * 150);
    if (this.bx >= 820 && this.by <= 260) this.finishStage(this.cells >= 2 ? 3 : 2);
  }
  draw(ctx) {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#334155';
    for (const p of this.platforms) ctx.fillRect(p.x, p.y, p.w, 16);
    ctx.fillStyle = '#22c55e'; ctx.fillRect(830, 190, 40, 50);
    for (const bat of this.batteries) {
      if (bat.got) continue;
      ctx.fillStyle = '#facc15'; ctx.fillRect(bat.x - 8, bat.y - 10, 16, 20);
    }
    ctx.save();
    ctx.translate(this.bx, this.by - 18);
    ctx.rotate(this.tilt);
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(-3, 0, 6, 18);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(-12, -22, 24, 24);
    ctx.restore();
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`POGO BOT • CELLS: ${this.cells}/3 • X: ${Math.round(this.bx)}/820 • SPACE: SUPER SPRING`, 20, 30);
  }
}
export default PogoBot;
