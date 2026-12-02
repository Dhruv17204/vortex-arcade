import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class PinataSmash extends BaseCanvas2DGame {
  getControls() {
    return 'Space/Click: Swing Bat at Swinging Pinata • Smash 8 Hits for Candy Rain • P: Pause';
  }
  setupWorld() {
    this.t = 0; this.hits = 0; this.swing = 0;
  }
  update(dt) {
    this.t += dt;
    if (this.swing > 0) this.swing -= dt;
    if (this.input.consumePress('Space')) {
      this.swing = 0.25; this.hits++; this.sound?.collect?.();
    }
    this.reportScore(this.hits * 150);
    if (this.hits >= 8) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#1e1b4b'; ctx.fillRect(0, 0, this.W, this.H);
    const px = 480 + Math.sin(this.t * 3) * 90;
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(480, 0); ctx.lineTo(px, 240); ctx.stroke();
    ctx.fillStyle = '#f472b6'; ctx.fillRect(px - 28, 220, 56, 56);
    if (this.swing > 0) {
      ctx.fillStyle = '#facc15'; ctx.fillRect(px - 70, 245, 75, 14);
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`PINATA SMASH • HITS: ${this.hits}/8 • SPACE: SWING BAT`, 20, 30);
  }
}
export default PinataSmash;
