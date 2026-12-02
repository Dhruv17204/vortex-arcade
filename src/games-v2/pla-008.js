import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class PaperKnight extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Run • S: Fold-Flat (Slip Under Cracks) • Space/W: Jump & Draft Glide • P: Pause';
  }
  setupWorld() {
    this.px = 80; this.py = 380; this.vy = 0; this.folded = false;
    this.walls = [{ x: 380, y: 120, w: 30, h: 255 }, { x: 640, y: 120, w: 30, h: 255 }];
  }
  update(dt) {
    this.folded = this.input.anyDown(['KeyS', 'ArrowDown']);
    const move = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    let nx = Math.max(30, Math.min(this.W - 30, this.px + move * 230 * dt));
    for (const w of this.walls) {
      if (!this.folded && nx + 12 > w.x && nx - 12 < w.x + w.w && this.py < w.y + w.h) nx = this.px;
    }
    this.px = nx;
    if ((this.input.consumePress('Space') || this.input.consumePress('KeyW')) && this.py >= 379) this.vy = -420;
    this.vy += 860 * dt; this.py = Math.min(380, this.py + this.vy * dt); if (this.py === 380) this.vy = 0;
    this.reportScore(Math.round(this.px));
    if (this.px >= 870) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#292524'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#78716c'; ctx.fillRect(0, 400, this.W, 140);
    for (const w of this.walls) ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.fillStyle = '#22c55e'; ctx.fillRect(870, 320, 30, 80);
    ctx.fillStyle = '#fef3c7'; ctx.fillRect(this.px - 12, this.py - (this.folded ? -6 : 24), 24, this.folded ? 14 : 44);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`PAPER KNIGHT • ${this.folded ? 'FOLDED FLAT' : 'UPRIGHT'} (HOLD S TO SLIP UNDER CRACKS)`, 20, 30);
  }
}
export default PaperKnight;
