import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class MagnetCraneClaw extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Position Crane • Space: Lower Magnet Claw & Grab Prizes • Collect 3 Treasures • P: Pause';
  }
  setupWorld() {
    this.cx = 300; this.grabbed = 0; this.drop = 0; this.t = 0;
    this.prizes = [{ x: 300, got: false }, { x: 480, got: false }, { x: 660, got: false }];
  }
  update(dt) {
    this.t += dt;
    const dir = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.cx = Math.max(160, Math.min(800, this.cx + dir * 280 * dt));
    if (this.drop > 0) this.drop -= dt;
    if (this.input.consumePress('Space')) {
      this.drop = 0.3;
      const p = this.prizes.find(x => !x.got && Math.abs(x.x - this.cx) < 48);
      if (p) {
        p.got = true; this.grabbed++; this.sound?.collect?.();
        this.fx.burst(p.x, 410, { count: 22, colors: ['#facc15', '#38bdf8', '#ffffff'], speed: 165 });
        this.fx.ring(p.x, 410, { color: '#facc15', maxRadius: 52, life: 0.35 });
        this.fx.floatText(p.x, 365, '+300 PRIZE!', '#facc15', 15);
      } else {
        this.sound?.click?.();
      }
    }
    this.reportScore(this.grabbed * 300);
    if (this.grabbed >= 3) this.finishStage(3);
  }
  draw(ctx) {
    drawNeonGrid(ctx, this.W, this.H, 92, 'rgba(250,204,21,0.16)', this.t * 14);
    // Arcade claw machine glass frame & gantry rail
    drawBevelBlock(ctx, 110, 68, 740, 404, 'rgba(30,41,59,0.55)', 'rgba(15,23,42,0.85)', 16, '#facc15');
    drawBevelBlock(ctx, 118, 76, 724, 18, '#64748b', '#334155', 4);
    drawBevelBlock(ctx, 118, 434, 724, 30, '#475569', '#1e293b', 4);
    // Trolley, cable & magnet claw
    const clawY = this.drop > 0 ? 390 : 195;
    drawBevelBlock(ctx, this.cx - 24, 72, 48, 26, '#38bdf8', '#0284c7', 6);
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(this.cx, 98); ctx.lineTo(this.cx, clawY); ctx.stroke();
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(this.cx, clawY + 12, 18, Math.PI, 0); ctx.stroke();
    for (const p of this.prizes) {
      if (p.got) continue;
      drawOrb(ctx, p.x, 410, 22, '#fef08a', '#facc15', '#b45309');
    }
    drawGlassHud(ctx, this.W, 'MAGNET CRANE CLAW', [
      { label: 'PRIZES', value: `${this.grabbed}/3`, color: '#facc15' }
    ], 'A/D: MOVE • SPACE: GRAB');
  }
}
export default MagnetCraneClaw;
