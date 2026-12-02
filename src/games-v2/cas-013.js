import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class FlappySparrow extends BaseCanvas2DGame {
  getControls() {
    return 'Space/W: Flap Wings • Fly Through 5 Pipe Gaps • P: Pause';
  }
  setupWorld() {
    this.by = 250; this.vy = 0; this.passed = 0; this.started = false;
    this.pipes = Array.from({ length: 6 }, (_, i) => ({ x: 450 + i * 240, gapY: 200 + (i % 3) * 60, ok: false }));
  }
  update(dt) {
    if (this.input.consumePress('Space') || this.input.consumePress('KeyW')) { this.started = true; this.vy = -340; this.sound?.jump?.(); }
    if (!this.started) return;
    this.vy += 880 * dt; this.by += this.vy * dt;
    for (const p of this.pipes) {
      p.x -= 180 * dt;
      if (Math.abs(p.x - 180) < 28 && Math.abs(this.by - p.gapY) > 85) {
        this.failGame('Hit a pipe!'); return;
      }
      if (!p.ok && p.x < 150) { p.ok = true; this.passed++; this.sound?.collect?.(); }
    }
    if (this.by < 10 || this.by > this.H - 10) { this.failGame('Flew out of bounds!'); return; }
    this.reportScore(this.passed * 200);
    if (this.passed >= 5) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#0284c7'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#22c55e';
    for (const p of this.pipes) {
      ctx.fillRect(p.x - 24, 0, 48, p.gapY - 85);
      ctx.fillRect(p.x - 24, p.gapY + 85, 48, this.H);
    }
    ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(180, this.by, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`FLAPPY SPARROW • PIPES: ${this.passed}/5 • SPACE: FLAP`, 20, 30);
  }
}
export default FlappySparrow;
