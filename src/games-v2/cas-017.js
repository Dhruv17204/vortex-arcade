import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class CoinPusherCarnival extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Aim Slot • Space: Drop Gold Token onto Pusher Bar • Collect 500 Pts • P: Pause';
  }
  setupWorld() {
    this.dropX = 480; this.pusherY = 260; this.dir = 1;
    this.coins = [{ x: 440, y: 310 }, { x: 520, y: 310 }];
    this.pts = 0;
  }
  update(dt) {
    const d = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.dropX = Math.max(260, Math.min(700, this.dropX + d * 260 * dt));
    this.pusherY += this.dir * 55 * dt;
    if (this.pusherY > 290 || this.pusherY < 230) this.dir *= -1;
    if (this.input.consumePress('Space')) {
      this.coins.push({ x: this.dropX, y: 275 });
      for (const c of this.coins) if (Math.abs(c.x - this.dropX) < 55) c.y += 42;
      this.sound?.click?.();
    }
    for (const c of this.coins) {
      if (c.y >= 380) { c.y = -999; this.pts += 150; this.sound?.collect?.(); }
    }
    this.coins = this.coins.filter(c => c.y > 0);
    this.reportScore(this.pts);
    if (this.pts >= 450) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#18181b'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#334155'; ctx.fillRect(220, 220, 520, 170);
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(220, this.pusherY - 14, 520, 28);
    for (const c of this.coins) { ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(c.x, c.y, 14, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.dropX, 150, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`COIN PUSHER CARNIVAL • SCORE: ${this.pts}/450 • A/D: AIM • SPACE: DROP`, 20, 30);
  }
}
export default CoinPusherCarnival;
