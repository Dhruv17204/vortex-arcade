import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class MagnetBootsOrbit extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Walk • E/Space: Flip Magnetic Boots (Floor <-> Ceiling) • Reach Airlock • P: Pause';
  }
  setupWorld() {
    this.px = 80; this.py = 385; this.ceiling = false;
    this.hazards = [{ x: 320, y: 385 }, { x: 560, y: 115 }];
  }
  update(dt) {
    if (this.input.consumePress('KeyE') || this.input.consumePress('Space')) {
      this.ceiling = !this.ceiling; this.py = this.ceiling ? 115 : 385; if (this.sound?.click) this.sound.click();
    }
    const move = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.px = Math.max(30, Math.min(this.W - 30, this.px + move * 240 * dt));
    for (const h of this.hazards) {
      if (Math.hypot(h.x - this.px, h.y - this.py) < 26) { this.failGame(); return; }
    }
    this.reportScore(Math.round(this.px));
    if (this.px >= 870) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#050816'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#334155'; ctx.fillRect(0, 0, this.W, 95); ctx.fillRect(0, 405, this.W, 135);
    for (const h of this.hazards) { ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(h.x, h.y, 16, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#22c55e'; ctx.fillRect(870, 320, 30, 85);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(this.px - 12, this.py - 16, 24, 32);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`MAGNET BOOTS • POLARITY: ${this.ceiling ? 'CEILING' : 'FLOOR'} (E/SPACE)`, 20, 30);
  }
}
export default MagnetBootsOrbit;
