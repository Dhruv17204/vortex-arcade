import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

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
    this.sound?.click?.();
  }
  update(dt) {
    if (this.input.consumePress('Digit1')) this.addIng(1);
    if (this.input.consumePress('Digit2')) this.addIng(2);
    if (this.input.consumePress('Digit3')) this.addIng(3);
    if (this.input.consumePress('Space') && this.orders.length > 0) {
      const target = this.orders[0];
      const ok = target.length === this.cup.length && target.every(x => this.cup.includes(x));
      if (ok) { this.orders.shift(); this.served++; this.sound?.collect?.(); }
      else this.sound?.hit?.();
      this.cup = [];
    }
    this.timer -= dt;
    this.reportScore(this.served * 180);
    if (this.timer <= 0) { this.failGame('Morning rush expired!'); return; }
    if (this.orders.length === 0) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#1c1917'; ctx.fillRect(0, 0, this.W, this.H);
    const names = { 1: '1:ESPRESSO', 2: '2:MILK', 3: '3:CARAMEL' };
    const want = this.orders[0]?.map(x => names[x]).join(' + ') || 'DONE';
    ctx.fillStyle = '#fde047'; ctx.font = '800 20px Inter, sans-serif';
    ctx.fillText(`ORDER: ${want}`, 240, 180);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`IN CUP: ${this.cup.map(x => names[x]).join(' + ') || '(EMPTY)'} • SPACE TO SERVE`, 240, 260);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`COFFEE BARISTA RUSH • SERVED: ${this.served}/5 • TIME: ${Math.ceil(this.timer)}S`, 20, 30);
  }
}
export default CoffeeBaristaRush;
