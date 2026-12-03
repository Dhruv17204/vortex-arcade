import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class ZooKeeperFeeding extends BaseCanvas2DGame {
  getControls() {
    return '1: Feed Lions • 2: Feed Penguins • 3: Feed Giraffes • Keep All Enclosures Fed • P: Pause';
  }
  setupWorld() {
    this.hunger = [55, 65, 50]; this.feeds = 0; this.elapsed = 0;
  }
  feed(idx) {
    this.hunger[idx] = Math.min(100, this.hunger[idx] + 35);
    this.feeds++; this.sound?.collect?.();
    this.fx.burst(220 + idx * 260, 275, { count: 14, colors: ['#4ade80', '#facc15'], speed: 140 });
    this.fx.floatText(220 + idx * 260, 165, 'FED!', '#4ade80', 17);
  }
  update(dt) {
    if (this.input.consumePress('Digit1')) this.feed(0);
    if (this.input.consumePress('Digit2')) this.feed(1);
    if (this.input.consumePress('Digit3')) this.feed(2);
    this.elapsed += dt;
    for (let i = 0; i < 3; i++) {
      this.hunger[i] -= (4.2 + i * 0.6) * dt;
      if (this.hunger[i] <= 0) { this.failGame('An animal habitat went unfed!'); return; }
    }
    this.reportScore(this.feeds * 100 + Math.round(this.elapsed * 20));
    if (this.feeds >= 6) this.finishStage(3);
  }
  draw(ctx) {
    drawSky(ctx, this.W, 400, '#064e3b', '#047857', '#10b981', { clouds: true });
    drawParallaxHills(ctx, this.W, 420, 0, [{ yBase: 385, amp: 24, freq: 0.006, speed: 0, color: '#065f46' }]);
    ctx.fillStyle = '#052e16'; ctx.fillRect(0, 400, this.W, 140);

    const names = ['1: LIONS', '2: PENGUINS', '3: GIRAFFES'];
    const cols = ['#f59e0b', '#38bdf8', '#fde047'];
    for (let i = 0; i < 3; i++) {
      const x = 130 + i * 260;
      const pct = this.hunger[i];
      drawBevelBlock(ctx, x, 185, 180, 195, '#065f46', '#052e16', 14, pct > 40 ? '#4ade80' : '#ef4444');
      drawOrb(ctx, x + 90, 275, 24, '#ffffff', cols[i], '#78350f');
      drawBevelBlock(ctx, x + 20, 326, 140, 22, '#0f172a', '#020617', 6);
      drawBevelBlock(ctx, x + 22, 328, Math.max(8, 136 * (pct / 100)), 18, pct > 40 ? '#4ade80' : '#ef4444', '#14532d', 5);
      ctx.fillStyle = '#f8fafc'; ctx.font = '800 16px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(names[i], x + 90, 222);
    }
    ctx.textAlign = 'left';

    drawGlassHud(ctx, this.W, 'ZOO KEEPER FEEDING', [
      { label: 'FEEDS', value: `${this.feeds}/6`, color: '#4ade80' }
    ], `SCORE ${this.score}`);
  }
}
export default ZooKeeperFeeding;
