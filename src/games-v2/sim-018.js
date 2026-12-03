import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class PizzaOvenTimer extends BaseCanvas2DGame {
  getControls() {
    return '1/2/3: Pull Baked Pizza from Oven 1/2/3 in the Green Zone (70-95%) • Dont Burn! • P: Pause';
  }
  setupWorld() {
    this.ovens = [40, 20, 0];
    this.baked = 0; this.burnt = 0;
  }
  pull(i) {
    if (this.ovens[i] >= 65 && this.ovens[i] <= 98) {
      this.baked++; this.ovens[i] = 5; this.sound?.collect?.();
      this.fx.burst(220 + i * 260, 290, { count: 16, colors: ['#4ade80', '#facc15'], speed: 150 });
      this.fx.floatText(220 + i * 260, 175, 'BAKED +160!', '#4ade80', 17);
    } else {
      this.sound?.hit?.();
    }
  }
  update(dt) {
    if (this.input.consumePress('Digit1')) this.pull(0);
    if (this.input.consumePress('Digit2')) this.pull(1);
    if (this.input.consumePress('Digit3')) this.pull(2);
    for (let i = 0; i < 3; i++) {
      this.ovens[i] += (18 + i * 4) * dt;
      if (this.ovens[i] > 100) {
        this.ovens[i] = 10; this.burnt++; this.sound?.hit?.();
        this.fx.burst(220 + i * 260, 290, { count: 12, colors: ['#ef4444', '#78350f'], speed: 130 });
        if (this.burnt >= 3) { this.failGame('Too many burnt pizzas!'); return; }
      }
    }
    this.reportScore(this.baked * 160);
    if (this.baked >= 5) this.finishStage(this.burnt === 0 ? 3 : 2);
  }
  draw(ctx) {
    // Brick Wood-Fired Pizzeria Kitchen
    const bg = ctx.createLinearGradient(0, 0, 0, this.H);
    bg.addColorStop(0, '#1c100b'); bg.addColorStop(1, '#29150d');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, this.W, this.H);

    for (let i = 0; i < 3; i++) {
      const x = 130 + i * 260;
      const pct = this.ovens[i];
      const ready = pct >= 65;
      drawBevelBlock(ctx, x, 190, 180, 200, '#78350f', '#451a03', 16, ready ? '#4ade80' : '#f97316');
      drawOrb(ctx, x + 90, 285, 42, '#fef08a', '#f59e0b', '#92400e');
      drawOrb(ctx, x + 76, 275, 7, '#ef4444', '#dc2626', '#7f1d1d');
      drawOrb(ctx, x + 104, 295, 7, '#ef4444', '#dc2626', '#7f1d1d');
      drawBevelBlock(ctx, x + 20, 342, 140, 22, '#0f172a', '#020617', 6);
      drawBevelBlock(ctx, x + 22, 344, Math.max(8, 136 * (pct / 100)), 18, ready ? '#4ade80' : '#f97316', '#7c2d12', 5);
      ctx.fillStyle = '#f8fafc'; ctx.font = '800 16px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`OVEN ${i + 1}: ${Math.round(pct)}%`, x + 90, 224);
    }
    ctx.textAlign = 'left';

    drawGlassHud(ctx, this.W, 'PIZZA OVEN TIMER', [
      { label: 'BAKED', value: `${this.baked}/5`, color: '#4ade80' },
      { label: 'BURNT', value: `${this.burnt}/3`, color: this.burnt > 0 ? '#ef4444' : '#facc15' }
    ], 'PULL AT 65-98% (1/2/3)');
  }
}
export default PizzaOvenTimer;
