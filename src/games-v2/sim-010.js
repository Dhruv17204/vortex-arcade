import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class HarborCraneCommand extends BaseCanvas2DGame {
  getControls() {
    return 'A/D or Left/Right: Move Gantry Crane • Space: Grab/Drop Container onto Target Dock • P: Pause';
  }
  setupWorld() {
    this.craneX = 240; this.holding = false;
    this.pickupX = 240; this.dockX = 700; this.stacked = 0; this.timer = 45; this.animT = 0;
  }
  update(dt) {
    this.animT += dt;
    const dir = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.craneX = Math.max(100, Math.min(860, this.craneX + dir * 320 * dt));
    if (this.input.consumePress('Space')) {
      if (!this.holding && Math.abs(this.craneX - this.pickupX) < 55) {
        this.holding = true; this.sound?.click?.();
        this.fx.burst(this.craneX, 230, { count: 10, colors: ['#f97316', '#facc15'], speed: 100 });
      } else if (this.holding && Math.abs(this.craneX - this.dockX) < 60) {
        this.holding = false; this.stacked++; this.sound?.collect?.();
        this.fx.burst(this.dockX, 360 - (this.stacked - 1) * 32, { count: 14, colors: ['#4ade80', '#facc15'], speed: 140 });
        this.fx.floatText(this.dockX, 320 - this.stacked * 26, '+200 STACKED!', '#4ade80', 16);
      }
    }
    this.timer -= dt;
    this.reportScore(this.stacked * 200);
    if (this.timer <= 0) { this.failGame('Turnaround deadline missed!'); return; }
    if (this.stacked >= 4) this.finishStage(3);
  }
  draw(ctx) {
    // Sunset Maritime Shipping Harbor
    drawSky(ctx, this.W, 420, '#0f172a', '#1e3a8a', '#0284c7', { time: this.animT, clouds: true, sun: { x: 800, y: 120, r: 42, color: '#fde047' } });

    // Overhead Steel Gantry Truss & Ocean Water
    drawBevelBlock(ctx, 40, 60, this.W - 80, 18, '#facc15', '#b45309', 4, '#fef08a');
    ctx.fillStyle = '#0369a1'; ctx.fillRect(0, 420, this.W, 120);
    ctx.fillStyle = 'rgba(186, 230, 253, 0.25)';
    for (let x = 20; x < this.W; x += 90) ctx.fillRect(x, 450 + Math.sin(this.animT * 3 + x) * 4, 48, 4);

    // Loading & Dock Quays
    drawBevelBlock(ctx, 160, 390, 160, 32, '#64748b', '#334155', 4, '#94a3b8');
    drawBevelBlock(ctx, 620, 390, 160, 32, '#64748b', '#334155', 4, '#4ade80');
    drawBevelBlock(ctx, 214, 358, 52, 32, '#f97316', '#9a3412', 4, '#fdba74');

    // Moving Crane Trolley & Cable
    drawBevelBlock(ctx, this.craneX - 18, 56, 36, 26, '#eab308', '#854d0e', 5, '#fef08a');
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(this.craneX, 82); ctx.lineTo(this.craneX, 230); ctx.stroke();
    if (this.holding) {
      drawBevelBlock(ctx, this.craneX - 26, 230, 52, 32, '#f97316', '#9a3412', 4, '#fef08a');
    }

    for (let i = 0; i < this.stacked; i++) {
      drawBevelBlock(ctx, this.dockX - 26, 358 - i * 33, 52, 30, '#4ade80', '#15803d', 4, '#bbf7d0');
    }

    drawGlassHud(ctx, this.W, 'HARBOR CRANE COMMAND', [
      { label: 'STACKED', value: `${this.stacked}/4`, color: '#4ade80' },
      { label: 'TIME', value: `${Math.ceil(this.timer)}s`, color: '#facc15' }
    ], 'A/D: GANTRY • SPACE: GRAB/DROP');
  }
}
export default HarborCraneCommand;
