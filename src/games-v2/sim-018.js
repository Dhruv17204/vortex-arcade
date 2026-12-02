import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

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
        if (this.burnt >= 3) { this.failGame('Too many burnt pizzas!'); return; }
      }
    }
    this.reportScore(this.baked * 160);
    if (this.baked >= 5) this.finishStage(this.burnt === 0 ? 3 : 2);
  }
  draw(ctx) {
    ctx.fillStyle = '#1c100b'; ctx.fillRect(0, 0, this.W, this.H);
    for (let i = 0; i < 3; i++) {
      const x = 130 + i * 260;
      ctx.fillStyle = '#292524'; ctx.fillRect(x, 200, 180, 180);
      ctx.fillStyle = this.ovens[i] >= 65 ? '#22c55e' : '#f97316';
      ctx.fillRect(x + 20, 330, 140 * (this.ovens[i] / 100), 20);
      ctx.fillStyle = '#f8fafc'; ctx.font = '800 16px Inter, sans-serif';
      ctx.fillText(`OVEN ${i + 1}: ${Math.round(this.ovens[i])}%`, x + 36, 250);
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`PIZZA OVEN TIMER • BAKED: ${this.baked}/5 • BURNT: ${this.burnt}/3 • PRESS 1/2/3 AT 65-98%`, 20, 30);
  }
}
export default PizzaOvenTimer;
