import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class WhackAGopher extends BaseCanvas2DGame {
  getControls() {
    return '1/2/3/4/5/6 or Space: Whack Active Gopher • Whack 6 Gophers • P: Pause';
  }
  setupWorld() {
    this.active = 0; this.timer = 1.6; this.whacked = 0;
  }
  whack(idx) {
    if (idx === this.active || idx === -1) {
      this.whacked++; this.active = (this.active + 1) % 6; this.timer = 1.6; this.sound?.collect?.();
    }
  }
  update(dt) {
    for (let i = 1; i <= 6; i++) if (this.input.consumePress(`Digit${i}`)) this.whack(i - 1);
    if (this.input.consumePress('Space')) this.whack(-1);
    this.timer -= dt;
    if (this.timer <= 0) { this.timer = 1.6; this.active = (this.active + 1) % 6; }
    this.reportScore(this.whacked * 150);
    if (this.whacked >= 6) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#14532d'; ctx.fillRect(0, 0, this.W, this.H);
    for (let i = 0; i < 6; i++) {
      const x = 230 + (i % 3) * 250; const y = 200 + Math.floor(i / 3) * 160;
      ctx.fillStyle = '#451a03'; ctx.beginPath(); ctx.arc(x, y, 48, 0, Math.PI * 2); ctx.fill();
      if (i === this.active) {
        ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(x, y - 10, 30, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#fff'; ctx.font = '800 16px Inter, sans-serif'; ctx.fillText(String(i + 1), x - 5, y + 68);
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`WHACK-A-GOPHER • WHACKED: ${this.whacked}/6 • 1-6 or SPACE: WHACK`, 20, 30);
  }
}
export default WhackAGopher;
