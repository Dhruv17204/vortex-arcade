import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class SlapHandReflex extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • P1: Space (Slap when Green!) • P2: Enter (or AI Bot) • 3 Slaps to Win • P: Pause';
  }
  setupWorld() {
    this.green = true; this.timer = 2.0; this.s1 = 0; this.s2 = 0; this.t = 0;
  }
  update(dt) {
    this.t += dt;
    this.timer -= dt;
    if (this.timer <= 0) {
      this.green = !this.green;
      this.timer = this.green ? 1.4 : 1.0;
    }
    if (this.input.consumePress('Space')) {
      if (this.green) {
        this.s1++; this.green = false; this.timer = 0.9; this.sound?.collect?.();
        this.fx.burst(480, 270, { count: 24, colors: ['#22c55e', '#facc15', '#ffffff'], speed: 185 });
        this.fx.ring(480, 270, { color: '#22c55e', maxRadius: 130, life: 0.4 });
        this.fx.floatText(480, 150, 'SLAP HIT!', '#22c55e', 18);
      } else {
        this.s2++; this.sound?.hit?.();
        this.fx.shake(6, 0.2);
      }
    }
    if (this.input.consumePress('Enter') && this.green) { this.s2++; this.green = false; this.timer = 0.9; }
    this.reportScore(this.s1 * 350);
    if (this.s1 >= 3) this.finishStage(3);
    else if (this.s2 >= 3) this.failGame('AI Bot / P2 won the reflex duel!');
  }
  draw(ctx) {
    drawNeonGrid(ctx, this.W, this.H, 92, this.green ? 'rgba(34,197,94,0.22)' : 'rgba(239,68,68,0.2)', this.t * 18);
    // Tabletop & dueling gloves
    drawBevelBlock(ctx, 210, 130, 540, 290, '#1e293b', '#0f172a', 26, this.green ? '#22c55e' : '#ef4444');
    drawOrb(ctx, 295, 270, 34, '#bae6fd', '#0284c7', '#0c4a6e');
    drawOrb(ctx, 665, 270, 34, '#fecdd3', '#e11d48', '#881337');
    drawOrb(ctx, 480, 270, 92, this.green ? '#bbf7d0' : '#fecaca', this.green ? '#22c55e' : '#ef4444', this.green ? '#14532d' : '#7f1d1d');
    ctx.fillStyle = '#ffffff'; ctx.font = '900 22px Inter, sans-serif';
    ctx.fillText(this.green ? 'SLAP! (SPACE)' : 'HOLD...', this.green ? 404 : 440, 278);
    drawGlassHud(ctx, this.W, 'SLAP HAND REFLEX (2P/AI)', [
      { label: 'P1', value: `${this.s1}/3`, color: '#38bdf8' },
      { label: 'P2/BOT', value: `${this.s2}/3`, color: '#f43f5e' }
    ], 'SPACE: P1 SLAP • ENTER: P2');
  }
}
export default SlapHandReflex;
