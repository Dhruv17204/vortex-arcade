import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class CoffeeBaristaRush extends BaseCanvas2DGame {
  getControls() {
    return '1: Espresso Shot • 2: Steamed Milk • 3: Caramel Drizzle • Space: Serve Cup • Match 5 Orders • P: Pause';
  }
  setupWorld() {
    this.orders = [[1, 2], [1, 2, 3], [1, 3], [1, 2], [1, 2, 3]];
    this.cup = []; this.served = 0; this.timer = 45;
  }
  addIng(n) {
    if (!this.cup.includes(n)) this.cup.push(n);
    this.fx.burst(480, 320, { count: 9, colors: [n === 1 ? '#78350f' : (n === 2 ? '#fef3c7' : '#f59e0b')], speed: 100 });
    this.sound?.click?.();
  }
  update(dt) {
    if (this.input.consumePress('Digit1')) this.addIng(1);
    if (this.input.consumePress('Digit2')) this.addIng(2);
    if (this.input.consumePress('Digit3')) this.addIng(3);
    if (this.input.consumePress('Space') && this.orders.length > 0) {
      const target = this.orders[0];
      const ok = target.length === this.cup.length && target.every(x => this.cup.includes(x));
      if (ok) {
        this.orders.shift(); this.served++; this.sound?.collect?.();
        this.fx.burst(480, 290, { count: 16, colors: ['#4ade80', '#facc15'], speed: 150 });
        this.fx.floatText(480, 240, '+180 ORDER UP!', '#4ade80', 18);
      } else {
        this.sound?.hit?.();
      }
      this.cup = [];
    }
    this.timer -= dt;
    this.reportScore(this.served * 180);
    if (this.timer <= 0) { this.failGame('Morning rush expired!'); return; }
    if (this.orders.length === 0) this.finishStage(3);
  }
  draw(ctx) {
    // Artisan Cafe Chalkboard & Countertop
    const bg = ctx.createLinearGradient(0, 0, 0, this.H);
    bg.addColorStop(0, '#1c1917'); bg.addColorStop(1, '#292524');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, this.W, this.H);

    const names = { 1: '1: ESPRESSO', 2: '2: MILK', 3: '3: CARAMEL' };
    const want = this.orders[0]?.map(x => names[x]).join(' + ') || 'DONE';
    drawBevelBlock(ctx, 180, 96, 600, 74, '#44403c', '#1c1917', 10, '#f59e0b');
    ctx.fillStyle = '#fde047'; ctx.font = '800 20px Inter, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`ORDER: ${want}`, 480, 140);
    ctx.textAlign = 'left';

    // Porcelain Cup & Ingredient Layers
    drawBevelBlock(ctx, 415, 250, 130, 130, '#f8fafc', '#cbd5e1', 16, '#94a3b8');
    if (this.cup.includes(1)) drawBevelBlock(ctx, 430, 336, 100, 32, '#78350f', '#451a03', 6);
    if (this.cup.includes(2)) drawBevelBlock(ctx, 430, 300, 100, 32, '#fef3c7', '#fde68a', 6);
    if (this.cup.includes(3)) drawBevelBlock(ctx, 430, 266, 100, 28, '#f59e0b', '#b45309', 6);

    for (let i = 1; i <= 3; i++) {
      const bx = 140 + (i - 1) * 260;
      const col = i === 1 ? '#92400e' : (i === 2 ? '#fde68a' : '#f59e0b');
      drawBevelBlock(ctx, bx, 416, 180, 62, '#44403c', '#1c1917', 10, col);
      drawOrb(ctx, bx + 28, 447, 10, '#ffffff', col, '#1c1917');
      ctx.fillStyle = '#f8fafc'; ctx.font = '800 14px Inter, sans-serif';
      ctx.fillText(names[i], bx + 48, 452);
    }

    drawGlassHud(ctx, this.W, 'COFFEE BARISTA RUSH', [
      { label: 'SERVED', value: `${this.served}/5`, color: '#4ade80' },
      { label: 'TIME', value: `${Math.ceil(this.timer)}s`, color: '#facc15' }
    ], 'SPACE: SERVE CUP');
  }
}
export default CoffeeBaristaRush;
