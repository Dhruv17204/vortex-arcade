import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class BioDomeBotanist extends BaseCanvas2DGame {
  getControls() {
    return '1: Mist Humidity • 2: UV Grow Lamps • 3: Release Pollinators • Space: Harvest Bloom • P: Pause';
  }
  setupWorld() {
    this.humidity = 62; this.uv = 70; this.pollen = 40;
    this.blooms = 0; this.growth = 25;
  }
  update(dt) {
    if (this.input.consumePress('Digit1')) { this.humidity = Math.min(100, this.humidity + 22); this.sound?.click?.(); }
    if (this.input.consumePress('Digit2')) { this.uv = Math.min(100, this.uv + 22); this.sound?.click?.(); }
    if (this.input.consumePress('Digit3')) { this.pollen = Math.min(100, this.pollen + 28); this.sound?.score?.(); }
    if (this.input.consumePress('Space') && this.growth >= 100) {
      this.growth = 20; this.blooms++; this.sound?.collect?.();
    }
    this.humidity = Math.max(0, this.humidity - 3.5 * dt);
    this.uv = Math.max(0, this.uv - 3.0 * dt);
    this.pollen = Math.max(0, this.pollen - 2.5 * dt);
    const rate = (this.humidity > 40 && this.uv > 40) ? 18 : 6;
    this.growth = Math.min(100, this.growth + rate * dt);
    this.reportScore(this.blooms * 200 + Math.round(this.growth));
    if (this.blooms >= 3) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#052e16'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#14532d'; ctx.fillRect(280, 140, 400, 260);
    ctx.fillStyle = '#4ade80';
    const h = this.growth * 1.8;
    ctx.fillRect(465, 380 - h, 30, h);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`BIODOME BOTANIST • BLOOMS: ${this.blooms}/3 • GROWTH: ${Math.round(this.growth)}% • HUM:${Math.round(this.humidity)}% UV:${Math.round(this.uv)}%`, 20, 30);
  }
}
export default BioDomeBotanist;
