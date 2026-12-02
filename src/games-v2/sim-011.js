import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class PixelForgeTycoon extends BaseCanvas2DGame {
  getControls() {
    return '1: Hire Artist • 2: Upgrade Engine • Space: Ship Game Release • Build Hype & Sales • P: Pause';
  }
  setupWorld() {
    this.cash = 200; this.devs = 2; this.quality = 20; this.progress = 0; this.shipped = 0;
  }
  update(dt) {
    if (this.input.consumePress('Digit1') && this.cash >= 80) { this.cash -= 80; this.devs++; this.sound?.click?.(); }
    if (this.input.consumePress('Digit2') && this.cash >= 100) { this.cash -= 100; this.quality += 18; this.sound?.score?.(); }
    this.progress = Math.min(100, this.progress + this.devs * 11 * dt);
    if (this.input.consumePress('Space') && this.progress >= 100) {
      this.progress = 0; this.shipped++; this.cash += 140 + this.quality * 3; this.sound?.collect?.();
    }
    this.reportScore(this.cash + this.shipped * 200);
    if (this.shipped >= 3) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#1e293b'; ctx.fillRect(180, 180, 600, 180);
    ctx.fillStyle = this.progress >= 100 ? '#22c55e' : '#a855f7';
    ctx.fillRect(210, 270, 540 * (this.progress / 100), 28);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 16px Inter, sans-serif';
    ctx.fillText(`PIXEL FORGE TYCOON • SHIPPED: ${this.shipped}/3 • CASH: $${this.cash} • DEVS: ${this.devs} • QUAL: ${this.quality}`, 20, 30);
    ctx.fillText(this.progress >= 100 ? 'BUILD READY! PRESS SPACE TO SHIP' : `DEVELOPING BUILD: ${Math.round(this.progress)}%`, 290, 235);
  }
}
export default PixelForgeTycoon;
