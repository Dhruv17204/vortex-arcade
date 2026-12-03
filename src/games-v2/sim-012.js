import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class FirewatchDispatch extends BaseCanvas2DGame {
  getControls() {
    return '1/2/3: Dispatch Water Bomber to Sector 1/2/3 • Space: Backburn Firebreak • Save the Forest • P: Pause';
  }
  setupWorld() {
    this.fires = [45, 70, 30]; this.extinguished = 0; this.forestHp = 100;
  }
  drop(sec) {
    if (this.fires[sec] > 0) {
      this.fires[sec] = Math.max(0, this.fires[sec] - 45);
      this.fx.burst(230 + sec * 260, 240, { count: 16, colors: ['#38bdf8', '#bae6fd', '#ffffff'], speed: 150 });
      if (this.fires[sec] === 0) { this.extinguished++; this.sound?.collect?.(); }
      else this.sound?.click?.();
    }
  }
  update(dt) {
    if (this.input.consumePress('Digit1')) this.drop(0);
    if (this.input.consumePress('Digit2')) this.drop(1);
    if (this.input.consumePress('Digit3')) this.drop(2);
    if (this.input.consumePress('Space')) {
      for (let i = 0; i < 3; i++) this.fires[i] = Math.max(0, this.fires[i] - 15);
      this.fx.ring(480, 290, { color: '#38bdf8', maxRadius: 240, life: 0.45 });
      this.sound?.score?.();
    }
    let active = 0;
    for (let i = 0; i < 3; i++) {
      if (this.fires[i] > 0) { this.fires[i] = Math.min(100, this.fires[i] + 5.5 * dt); active++; }
    }
    this.forestHp -= active * 2.2 * dt;
    this.reportScore(this.extinguished * 200 + Math.round(this.forestHp * 3));
    if (this.forestHp <= 0) { this.failGame('Forest overwhelmed by wildfire!'); return; }
    if (active === 0) this.finishStage(this.forestHp >= 75 ? 3 : 2);
  }
  draw(ctx) {
    drawSky(ctx, this.W, this.H, '#052e16', '#064e3b', '#14532d', {});
    for (let i = 0; i < 3; i++) {
      const x = 140 + i * 260;
      const pct = this.fires[i];
      drawBevelBlock(ctx, x, 175, 180, 215, '#15803d', '#052e16', 12, pct > 0 ? '#ef4444' : '#4ade80');
      const h = (pct / 100) * 150;
      if (h > 2) {
        const fg = ctx.createLinearGradient(0, 360 - h, 0, 360);
        fg.addColorStop(0, '#facc15'); fg.addColorStop(0.5, '#f97316'); fg.addColorStop(1, '#dc2626');
        ctx.fillStyle = fg; ctx.fillRect(x + 28, 365 - h, 124, h);
      }
      ctx.fillStyle = '#f8fafc'; ctx.font = '800 16px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`SECTOR ${i + 1}: ${Math.round(pct)}%`, x + 90, 208);
    }
    ctx.textAlign = 'left';

    drawGlassHud(ctx, this.W, 'FIREWATCH DISPATCH', [
      { label: 'FOREST HP', value: `${Math.round(this.forestHp)}%`, color: this.forestHp > 45 ? '#4ade80' : '#ef4444' }
    ], '1/2/3: WATER DROP • SPACE: FIREBREAK');
  }
}
export default FirewatchDispatch;
