import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class SupermarketCheckout extends BaseCanvas2DGame {
  getControls() {
    return '1: Scan Produce • 2: Scan Dairy • 3: Scan Bakery • Space: Bag & Total • Clear 6 Items • P: Pause';
  }
  setupWorld() {
    this.belt = [1, 2, 3, 1, 2, 3];
    this.scanned = 0; this.readyBag = false; this.total = 0; this.timer = 40;
  }
  scan(kind) {
    if (this.belt.length === 0 || this.readyBag) return;
    if (this.belt[0] === kind) {
      this.belt.shift(); this.scanned++; this.total += kind * 12;
      if (this.scanned % 2 === 0) this.readyBag = true;
      this.sound?.score?.();
    } else {
      this.sound?.hit?.();
    }
  }
  update(dt) {
    if (this.input.consumePress('Digit1')) this.scan(1);
    if (this.input.consumePress('Digit2')) this.scan(2);
    if (this.input.consumePress('Digit3')) this.scan(3);
    if (this.input.consumePress('Space') && this.readyBag) {
      this.readyBag = false; this.sound?.collect?.();
    }
    this.timer -= dt;
    this.reportScore(this.scanned * 100 + this.total);
    if (this.timer <= 0) { this.failGame('Checkout queue backed up!'); return; }
    if (this.belt.length === 0 && !this.readyBag) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#334155'; ctx.fillRect(140, 240, 680, 60);
    const lbls = { 1: '1:PRODUCE', 2: '2:DAIRY', 3: '3:BAKERY' };
    this.belt.forEach((b, i) => {
      ctx.fillStyle = b === 1 ? '#22c55e' : (b === 2 ? '#38bdf8' : '#f59e0b');
      ctx.fillRect(170 + i * 95, 250, 75, 40);
      ctx.fillStyle = '#090d16'; ctx.font = '800 11px Inter, sans-serif';
      ctx.fillText(lbls[b], 176 + i * 95, 275);
    });
    ctx.fillStyle = this.readyBag ? '#facc15' : '#94a3b8';
    ctx.font = '800 18px Inter, sans-serif';
    ctx.fillText(this.readyBag ? 'PRESS SPACE TO BAG ITEMS!' : `NEXT ITEM: ${lbls[this.belt[0]] || 'DONE'}`, 280, 170);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`SUPERMARKET CHECKOUT • SCANNED: ${this.scanned}/6 • SALES: $${this.total} • TIME: ${Math.ceil(this.timer)}S`, 20, 30);
  }
}
export default SupermarketCheckout;
