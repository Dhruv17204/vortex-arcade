import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class CarWashExpress extends BaseCanvas2DGame {
  getControls() {
    return '1: Foam Wash • 2: Spin Brush • 3: Air Dry • Space: Advance Next Car • Clean 4 Cars • P: Pause';
  }
  setupWorld() {
    this.stage = 0; // 0=foam, 1=brush, 2=dry, 3=done
    this.cleaned = 0; this.cash = 0; this.timer = 40;
  }
  stepWash(btn) {
    if (this.stage === btn - 1) {
      this.stage++; this.sound?.score?.();
      this.fx.burst(480, 280, { count: 16, colors: [this.stage === 1 ? '#ffffff' : (this.stage === 2 ? '#38bdf8' : '#4ade80'), '#bae6fd'], speed: 150 });
      if (this.stage === 3) this.sound?.collect?.();
    } else this.sound?.hit?.();
  }
  update(dt) {
    if (this.input.consumePress('Digit1')) this.stepWash(1);
    if (this.input.consumePress('Digit2')) this.stepWash(2);
    if (this.input.consumePress('Digit3')) this.stepWash(3);
    if (this.input.consumePress('Space') && this.stage === 3) {
      this.stage = 0; this.cleaned++; this.cash += 150; this.sound?.collect?.();
      this.fx.floatText(480, 210, '+$150 SPARKLING!', '#4ade80', 18);
    }
    this.timer -= dt;
    this.reportScore(this.cash);
    if (this.timer <= 0) { this.failGame('Car wash line stalled!'); return; }
    if (this.cleaned >= 4) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#082f49'; ctx.fillRect(0, 0, this.W, this.H);
    drawNeonGrid(ctx, this.W, this.H, 60, 'rgba(56, 189, 248, 0.16)', 0);

    // Express Tunnel Wash Gantry
    drawBevelBlock(ctx, 210, 180, 540, 210, '#0f172a', '#020617', 16, '#38bdf8');
    // Sedan Vehicle Body
    drawBevelBlock(ctx, 280, 250, 400, 88, this.stage === 3 ? '#38bdf8' : '#64748b', '#1e293b', 18, '#bae6fd');
    drawBevelBlock(ctx, 350, 214, 240, 46, '#bae6fd', '#0284c7', 12, '#ffffff');
    drawOrb(ctx, 360, 344, 24, '#cbd5e1', '#1e293b', '#020617');
    drawOrb(ctx, 600, 344, 24, '#cbd5e1', '#1e293b', '#020617');

    // Stage Foam / Brush Effect Overlay
    if (this.stage === 1) {
      for (let x = 310; x <= 650; x += 68) drawOrb(ctx, x, 246, 22, '#ffffff', '#e0f2fe', '#7dd3fc');
    } else if (this.stage === 2) {
      drawBevelBlock(ctx, 320, 194, 48, 130, '#f43f5e', '#9f1239', 16);
      drawBevelBlock(ctx, 592, 194, 48, 130, '#f43f5e', '#9f1239', 16);
    }

    const prompts = ['1: FOAM WASH', '2: SPIN BRUSH', '3: AIR DRY', 'SPACE: NEXT CAR!'];
    drawBevelBlock(ctx, 250, 96, 460, 62, '#1e293b', '#0f172a', 10, this.stage === 3 ? '#4ade80' : '#facc15');
    ctx.fillStyle = this.stage === 3 ? '#4ade80' : '#f8fafc';
    ctx.font = '800 18px Inter, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`NEXT STEP: ${prompts[this.stage]}`, 480, 134);
    ctx.textAlign = 'left';

    drawGlassHud(ctx, this.W, 'CAR WASH EXPRESS', [
      { label: 'CLEANED', value: `${this.cleaned}/4`, color: '#4ade80' },
      { label: 'CASH', value: `$${this.cash}`, color: '#facc15' },
      { label: 'TIME', value: `${Math.ceil(this.timer)}s`, color: '#38bdf8' }
    ], `SCORE ${this.score}`);
  }
}
export default CarWashExpress;
