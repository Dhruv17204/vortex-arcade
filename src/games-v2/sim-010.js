import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class HarborCraneCommand extends BaseCanvas2DGame {
  getControls() {
    return 'A/D or Left/Right: Move Gantry Crane • Space: Grab/Drop Container onto Target Dock • P: Pause';
  }
  setupWorld() {
    this.craneX = 240; this.holding = false;
    this.pickupX = 240; this.dockX = 700; this.stacked = 0; this.timer = 45;
  }
  update(dt) {
    const dir = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.craneX = Math.max(100, Math.min(860, this.craneX + dir * 320 * dt));
    if (this.input.consumePress('Space')) {
      if (!this.holding && Math.abs(this.craneX - this.pickupX) < 55) {
        this.holding = true; this.sound?.click?.();
      } else if (this.holding && Math.abs(this.craneX - this.dockX) < 60) {
        this.holding = false; this.stacked++; this.sound?.collect?.();
      }
    }
    this.timer -= dt;
    this.reportScore(this.stacked * 200);
    if (this.timer <= 0) { this.failGame('Turnaround deadline missed!'); return; }
    if (this.stacked >= 4) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#0284c7'; ctx.fillRect(0, 420, this.W, 120);
    ctx.fillStyle = '#475569'; ctx.fillRect(160, 390, 160, 30); ctx.fillRect(620, 390, 160, 30);
    ctx.fillStyle = '#334155'; ctx.fillRect(this.craneX - 8, 60, 16, 170);
    if (this.holding) { ctx.fillStyle = '#f97316'; ctx.fillRect(this.craneX - 24, 230, 48, 30); }
    for (let i = 0; i < this.stacked; i++) {
      ctx.fillStyle = '#22c55e'; ctx.fillRect(this.dockX - 24, 360 - i * 32, 48, 28);
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`HARBOR CRANE COMMAND • STACKED: ${this.stacked}/4 • TIME: ${Math.ceil(this.timer)}S • SPACE: GRAB/DROP`, 20, 30);
  }
}
export default HarborCraneCommand;
