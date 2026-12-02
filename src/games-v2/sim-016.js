import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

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
      if (this.stage === 3) this.sound?.collect?.();
    } else this.sound?.hit?.();
  }
  update(dt) {
    if (this.input.consumePress('Digit1')) this.stepWash(1);
    if (this.input.consumePress('Digit2')) this.stepWash(2);
    if (this.input.consumePress('Digit3')) this.stepWash(3);
    if (this.input.consumePress('Space') && this.stage === 3) {
      this.stage = 0; this.cleaned++; this.cash += 150; this.sound?.collect?.();
    }
    this.timer -= dt;
    this.reportScore(this.cash);
    if (this.timer <= 0) { this.failGame('Car wash line stalled!'); return; }
    if (this.cleaned >= 4) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#0c4a6e'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(280, 230, 400, 110);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 18px Inter, sans-serif';
    const prompts = ['1: FOAM WASH', '2: SPIN BRUSH', '3: AIR DRY', 'SPACE: NEXT CAR!'];
    ctx.fillText(`NEXT STEP: ${prompts[this.stage]}`, 330, 170);
    ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`CAR WASH EXPRESS • CLEANED: ${this.cleaned}/4 • CASH: $${this.cash} • TIME: ${Math.ceil(this.timer)}S`, 20, 30);
  }
}
export default CarWashExpress;
