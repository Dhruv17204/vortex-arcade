import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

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
    } else {
      this.mistakes++; this.sound?.hit?.();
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
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, this.W, this.H);
    const bins = ['1: LOCAL', '2: EXPRESS', '3: FRAGILE'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = '#1e293b'; ctx.fillRect(120 + i * 260, 300, 200, 110);
      ctx.fillStyle = '#facc15'; ctx.font = '800 18px Inter, sans-serif';
      ctx.fillText(bins[i], 160 + i * 260, 360);
    }
    if (this.parcels.length > 0) {
      ctx.fillStyle = '#38bdf8'; ctx.font = '800 22px Inter, sans-serif';
      ctx.fillText(`CURRENT PARCEL: ${bins[this.parcels[0] - 1]}`, 310, 175);
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`MAIL SORTER 9000 • SORTED: ${this.sorted}/8 • MISTAKES: ${this.mistakes}/4`, 20, 30);
  }
}
export default MailSorter9000;
