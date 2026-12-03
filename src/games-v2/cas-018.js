import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class WhackAGopher extends BaseCanvas2DGame {
  getControls() {
    return '1/2/3/4/5/6 or Space: Whack Active Gopher • Whack 6 Gophers • P: Pause';
  }
  setupWorld() {
    this.active = 0; this.timer = 1.6; this.whacked = 0; this.t = 0;
  }
  whack(idx) {
    if (idx === this.active || idx === -1) {
      const gx = 230 + (this.active % 3) * 250, gy = 200 + Math.floor(this.active / 3) * 160;
      this.fx.burst(gx, gy - 12, { count: 18, colors: ['#facc15', '#ffffff', '#fb923c'], speed: 150 });
      this.fx.ring(gx, gy - 12, { color: '#facc15', maxRadius: 56, life: 0.3 });
      this.fx.floatText(gx, gy - 44, 'BONK! +150', '#facc15', 14);
      this.whacked++; this.active = (this.active + 1) % 6; this.timer = 1.6; this.sound?.collect?.();
    }
  }
  update(dt) {
    this.t += dt;
    for (let i = 1; i <= 6; i++) if (this.input.consumePress(`Digit${i}`)) this.whack(i - 1);
    if (this.input.consumePress('Space')) this.whack(-1);
    this.timer -= dt;
    if (this.timer <= 0) { this.timer = 1.6; this.active = (this.active + 1) % 6; }
    this.reportScore(this.whacked * 150);
    if (this.whacked >= 6) this.finishStage(3);
  }
  draw(ctx) {
    const lawn = ctx.createLinearGradient(0, 0, 0, this.H);
    lawn.addColorStop(0, '#166534'); lawn.addColorStop(1, '#052e16');
    ctx.fillStyle = lawn; ctx.fillRect(0, 0, this.W, this.H);
    for (let i = 0; i < 6; i++) {
      const x = 230 + (i % 3) * 250; const y = 200 + Math.floor(i / 3) * 160;
      ctx.fillStyle = '#78350f'; ctx.beginPath(); ctx.ellipse(x, y + 6, 56, 26, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#291506'; ctx.beginPath(); ctx.ellipse(x, y + 4, 44, 18, 0, 0, Math.PI * 2); ctx.fill();
      if (i === this.active) {
        const pop = Math.sin(this.t * 14) * 3;
        drawOrb(ctx, x, y - 16 + pop, 30, '#fde68a', '#d97706', '#78350f');
        ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(x - 10, y - 22 + pop, 3.5, 0, Math.PI * 2); ctx.arc(x + 10, y - 22 + pop, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fb7185'; ctx.beginPath(); ctx.arc(x, y - 13 + pop, 5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#fef08a'; ctx.font = '800 16px Inter, sans-serif'; ctx.fillText(String(i + 1), x - 5, y + 54);
    }
    drawGlassHud(ctx, this.W, 'WHACK-A-GOPHER', [
      { label: 'WHACKED', value: `${this.whacked}/6`, color: '#facc15' }
    ], '1-6 OR SPACE: WHACK');
  }
}
export default WhackAGopher;
