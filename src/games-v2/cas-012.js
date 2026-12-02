import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class MagnetCraneClaw extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Position Crane • Space: Lower Magnet Claw & Grab Prizes • Collect 3 Treasures • P: Pause';
  }
  setupWorld() {
    this.cx = 300; this.grabbed = 0; this.drop = 0;
    this.prizes = [{ x: 300, got: false }, { x: 480, got: false }, { x: 660, got: false }];
  }
  update(dt) {
    const dir = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.cx = Math.max(160, Math.min(800, this.cx + dir * 280 * dt));
    if (this.drop > 0) this.drop -= dt;
    if (this.input.consumePress('Space')) {
      this.drop = 0.3;
      const p = this.prizes.find(x => !x.got && Math.abs(x.x - this.cx) < 48);
      if (p) { p.got = true; this.grabbed++; this.sound?.collect?.(); }
      else this.sound?.click?.();
    }
    this.reportScore(this.grabbed * 300);
    if (this.grabbed >= 3) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#334155'; ctx.fillRect(this.cx - 6, 80, 12, this.drop > 0 ? 310 : 120);
    for (const p of this.prizes) {
      if (p.got) continue;
      ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(p.x, 410, 22, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`MAGNET CRANE CLAW • PRIZES: ${this.grabbed}/3 • A/D: MOVE • SPACE: GRAB`, 20, 30);
  }
}
export default MagnetCraneClaw;
