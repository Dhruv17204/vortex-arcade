import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class MailSorter9000 extends BaseCanvas2DGame {
  getControls() {
    return '1: Local Bin • 2: Express Bin • 3: Fragile Bin • Sort 8 Parcels Before Belt Overflow • P: Pause';
  }
  setupWorld() {
    this.parcels = [1, 2, 3, 1, 2, 3, 1, 2];
    this.sorted = 0; this.mistakes = 0;
  }
  sortBin(b) {
    if (this.parcels.length === 0) return;
    if (this.parcels[0] === b) {
      this.parcels.shift(); this.sorted++; this.sound?.collect?.();
      this.fx.burst(220 + (b - 1) * 260, 355, { count: 16, colors: ['#4ade80', '#facc15'], speed: 150 });
      this.fx.floatText(220 + (b - 1) * 260, 290, 'SORTED +125', '#4ade80', 16);
    } else {
      this.mistakes++; this.sound?.hit?.();
      this.fx.burst(480, 175, { count: 10, colors: ['#ef4444'], speed: 120 });
      if (this.mistakes >= 4) this.failGame('Too many misrouted parcels!');
    }
  }
  update() {
    if (this.input.consumePress('Digit1')) this.sortBin(1);
    if (this.input.consumePress('Digit2')) this.sortBin(2);
    if (this.input.consumePress('Digit3')) this.sortBin(3);
    this.reportScore(this.sorted * 125);
    if (this.parcels.length === 0) this.finishStage(this.mistakes === 0 ? 3 : 2);
  }
  draw(ctx) {
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, this.W, this.H);
    drawNeonGrid(ctx, this.W, this.H, 60, 'rgba(56, 189, 248, 0.14)', 0);

    const bins = ['1: LOCAL', '2: EXPRESS', '3: FRAGILE'];
    const cols = ['#22c55e', '#facc15', '#38bdf8'];
    for (let i = 0; i < 3; i++) {
      drawBevelBlock(ctx, 120 + i * 260, 300, 200, 120, '#334155', '#0f172a', 12, cols[i]);
      ctx.fillStyle = cols[i]; ctx.font = '800 18px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(bins[i], 220 + i * 260, 366);
    }
    ctx.textAlign = 'left';

    if (this.parcels.length > 0) {
      const idx = this.parcels[0] - 1;
      drawBevelBlock(ctx, 270, 125, 420, 90, '#475569', '#1e293b', 12, cols[idx]);
      ctx.fillStyle = cols[idx]; ctx.font = '800 22px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`PARCEL: ${bins[idx]}`, 480, 178);
      ctx.textAlign = 'left';
    }

    drawGlassHud(ctx, this.W, 'MAIL SORTER 9000', [
      { label: 'SORTED', value: `${this.sorted}/8`, color: '#4ade80' },
      { label: 'MISTAKES', value: `${this.mistakes}/4`, color: this.mistakes > 0 ? '#ef4444' : '#38bdf8' }
    ], `SCORE ${this.score}`);
  }
}
export default MailSorter9000;
