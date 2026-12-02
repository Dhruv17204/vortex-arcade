import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class SushiSliceDojo extends BaseCanvas2DGame {
  getControls() {
    return 'Space/Click: Katana Slice Flying Sushi • Avoid Bombs • Slice 6 Pieces • P: Pause';
  }
  setupWorld() {
    this.items = [
      { x: 260, y: 260, vy: -120, bomb: false, sliced: false },
      { x: 480, y: 240, vy: -140, bomb: false, sliced: false },
      { x: 700, y: 270, vy: -110, bomb: false, sliced: false },
      { x: 370, y: 310, vy: -150, bomb: false, sliced: false }
    ];
    this.sliced = 0; this.slash = 0;
  }
  update(dt) {
    if (this.slash > 0) this.slash -= dt;
    if (this.input.consumePress('Space')) {
      this.slash = 0.25;
      const t = this.items.find(i => !i.sliced && !i.bomb);
      if (t) { t.sliced = true; this.sliced++; this.sound?.collect?.(); }
    }
    for (const it of this.items) {
      if (it.sliced) continue;
      it.vy += 260 * dt; it.y += it.vy * dt;
      if (it.y > 460) { it.y = 460; it.vy = -240; }
    }
    this.reportScore(this.sliced * 250);
    if (this.sliced >= 4) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#1c1917'; ctx.fillRect(0, 0, this.W, this.H);
    for (const it of this.items) {
      if (it.sliced) continue;
      ctx.fillStyle = it.bomb ? '#ef4444' : '#fb7185';
      ctx.beginPath(); ctx.arc(it.x, it.y, 24, 0, Math.PI * 2); ctx.fill();
    }
    if (this.slash > 0) {
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(160, 320); ctx.lineTo(800, 180); ctx.stroke();
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`SUSHI SLICE DOJO • SLICED: ${this.sliced}/4 • SPACE: KATANA SLICE`, 20, 30);
  }
}
export default SushiSliceDojo;
