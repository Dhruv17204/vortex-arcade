import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class CoinPusherCarnival extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Aim Slot • Space: Drop Gold Token onto Pusher Bar • Collect 500 Pts • P: Pause';
  }
  setupWorld() {
    this.dropX = 480; this.pusherY = 260; this.dir = 1;
    this.coins = [{ x: 440, y: 310 }, { x: 520, y: 310 }];
    this.pts = 0; this.t = 0;
  }
  update(dt) {
    this.t += dt;
    const d = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.dropX = Math.max(260, Math.min(700, this.dropX + d * 260 * dt));
    this.pusherY += this.dir * 55 * dt;
    if (this.pusherY > 290 || this.pusherY < 230) this.dir *= -1;
    if (this.input.consumePress('Space')) {
      this.coins.push({ x: this.dropX, y: 275 });
      this.fx.burst(this.dropX, 275, { count: 10, colors: ['#facc15', '#ffffff'], speed: 95 });
      for (const c of this.coins) if (Math.abs(c.x - this.dropX) < 55) c.y += 42;
      this.sound?.click?.();
    }
    for (const c of this.coins) {
      if (c.y >= 380) {
        this.fx.burst(c.x, 385, { count: 18, colors: ['#facc15', '#fb923c', '#ffffff'], speed: 150 });
        this.fx.floatText(c.x, 350, '+150!', '#facc15', 14);
        c.y = -999; this.pts += 150; this.sound?.collect?.();
      }
    }
    this.coins = this.coins.filter(c => c.y > 0);
    this.reportScore(this.pts);
    if (this.pts >= 450) this.finishStage(3);
  }
  draw(ctx) {
    drawNeonGrid(ctx, this.W, this.H, 92, 'rgba(250,204,21,0.18)', this.t * 16);
    // Carnival cabinet & chrome pusher shelf
    drawBevelBlock(ctx, 200, 120, 560, 310, '#334155', '#0f172a', 18, '#facc15');
    drawBevelBlock(ctx, 220, 220, 520, 170, '#1e293b', '#090d16', 10, '#475569');
    drawBevelBlock(ctx, 220, this.pusherY - 14, 520, 28, '#cbd5e1', '#64748b', 6, '#f8fafc');
    for (const c of this.coins) drawOrb(ctx, c.x, c.y, 15, '#fef08a', '#eab308', '#a16207');
    drawOrb(ctx, this.dropX, 154, 15, '#bae6fd', '#38bdf8', '#0284c7');
    drawGlassHud(ctx, this.W, 'COIN PUSHER CARNIVAL', [
      { label: 'SCORE', value: `${this.pts}/450`, color: '#facc15' }
    ], 'A/D: AIM • SPACE: DROP');
  }
}
export default CoinPusherCarnival;
