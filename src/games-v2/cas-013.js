import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class FlappySparrow extends BaseCanvas2DGame {
  getControls() {
    return 'Space/W: Flap Wings • Fly Through 5 Pipe Gaps • P: Pause';
  }
  setupWorld() {
    this.by = 250; this.vy = 0; this.passed = 0; this.started = false; this.t = 0;
    this.pipes = Array.from({ length: 6 }, (_, i) => ({ x: 450 + i * 240, gapY: 200 + (i % 3) * 60, ok: false }));
  }
  update(dt) {
    this.t += dt;
    if (this.input.consumePress('Space') || this.input.consumePress('KeyW')) {
      this.started = true; this.vy = -340; this.sound?.jump?.();
      this.fx.burst(170, this.by + 8, { count: 8, colors: ['#fef08a', '#ffffff'], speed: 95 });
    }
    if (!this.started) return;
    this.vy += 880 * dt; this.by += this.vy * dt;
    for (const p of this.pipes) {
      p.x -= 180 * dt;
      if (Math.abs(p.x - 180) < 28 && Math.abs(this.by - p.gapY) > 85) {
        this.failGame('Hit a pipe!'); return;
      }
      if (!p.ok && p.x < 150) {
        p.ok = true; this.passed++; this.sound?.collect?.();
        this.fx.floatText(180, this.by - 28, '+200', '#facc15', 14);
      }
    }
    if (this.by < 10 || this.by > this.H - 10) { this.failGame('Flew out of bounds!'); return; }
    this.reportScore(this.passed * 200);
    if (this.passed >= 5) this.finishStage(3);
  }
  draw(ctx) {
    drawSky(ctx, this.W, this.H, '#0369a1', '#38bdf8', '#bae6fd', { time: this.t, sun: { x: 820, y: 95, r: 34, color: '#fef08a' }, clouds: 6 });
    drawParallaxHills(ctx, this.W, this.H, this.t * 36, [
      { y: 410, amp: 24, freq: 0.008, color: '#0284c7' },
      { y: 465, amp: 16, freq: 0.015, color: '#15803d' }
    ]);
    for (const p of this.pipes) {
      const topH = Math.max(0, p.gapY - 85);
      const botY = p.gapY + 85;
      drawBevelBlock(ctx, p.x - 24, 0, 48, topH, '#22c55e', '#15803d', 4, '#86efac');
      drawBevelBlock(ctx, p.x - 28, topH - 18, 56, 18, '#4ade80', '#16a34a', 4);
      drawBevelBlock(ctx, p.x - 24, botY, 48, this.H - botY, '#22c55e', '#15803d', 4, '#86efac');
      drawBevelBlock(ctx, p.x - 28, botY, 56, 18, '#4ade80', '#16a34a', 4);
    }
    // Sparrow body, wing flap, beak & eye
    drawOrb(ctx, 180, this.by, 16, '#fef08a', '#facc15', '#ca8a04');
    ctx.fillStyle = '#f97316';
    ctx.beginPath(); ctx.moveTo(194, this.by - 2); ctx.lineTo(206, this.by + 3); ctx.lineTo(194, this.by + 7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(187, this.by - 5, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fef9c3'; ctx.beginPath(); ctx.ellipse(174, this.by + Math.sin(this.t * 18) * 4, 8, 5, -0.3, 0, Math.PI * 2); ctx.fill();
    drawGlassHud(ctx, this.W, 'FLAPPY SPARROW', [
      { label: 'PIPES', value: `${this.passed}/5`, color: '#facc15' }
    ], 'SPACE / W: FLAP');
  }
}
export default FlappySparrow;
