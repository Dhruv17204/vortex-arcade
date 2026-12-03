import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class ClockworkSpireAscent extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Run • Space/W: Wall-Jump • F: Grapple Hook • E: Pocket Watch Time-Slow • Reach Summit • P: Pause';
  }
  setupWorld() {
    this.px = 200; this.py = 440; this.vx = 0; this.vy = 0; this.slow = 0; this.animT = 0;
    this.plats = [{ x: 100, y: 460, w: 300 }, { x: 460, y: 360, w: 280 }, { x: 180, y: 250, w: 260 }, { x: 420, y: 140, w: 280 }];
  }
  update(dt) {
    this.animT += dt;
    if (this.slow > 0) this.slow -= dt;
    if (this.input.consumePress('KeyE')) {
      this.slow = 3.0;
      this.fx.ring(this.px, this.py, { color: '#38bdf8', maxRadius: 90, life: 0.45 });
    }
    const tScale = this.slow > 0 ? 0.5 : 1.0;
    const move = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.px = Math.max(40, Math.min(this.W - 40, this.px + move * 240 * dt));
    if (this.input.consumePress('Space') || this.input.consumePress('KeyW')) {
      this.vy = -440;
      this.fx.burst(this.px, this.py + 14, { count: 7, colors: ['#fde68a', '#f59e0b'], speed: 80 });
      if (this.sound?.jump) this.sound.jump();
    }
    if (this.input.consumePress('KeyF')) {
      this.vy = -520;
      this.fx.burst(this.px, this.py - 20, { count: 10, colors: ['#38bdf8', '#facc15'], speed: 120 });
      if (this.sound?.jump) this.sound.jump();
    }
    this.vy += 880 * dt * tScale; this.py += this.vy * dt * tScale;
    for (const p of this.plats) {
      if (this.px > p.x && this.px < p.x + p.w && this.py >= p.y - 16 && this.py <= p.y + 10 && this.vy >= 0) {
        this.py = p.y - 16; this.vy = 0;
      }
    }
    if (this.py > this.H) { this.py = 440; this.px = 200; this.vy = 0; }
    this.reportScore(Math.max(0, Math.round(460 - this.py) * 3));
    if (this.py <= 130 && this.px > 420) this.finishStage(3);
  }
  _drawGear(ctx, cx, cy, r, teeth, rot, col) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
    ctx.strokeStyle = col; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(Math.cos(a) * (r + 12), Math.sin(a) * (r + 12)); ctx.stroke();
    }
    ctx.restore();
  }
  draw(ctx) {
    // Gothic Clocktower Interior with Spinning Brass Gears
    drawSky(ctx, this.W, this.H, '#0f0a1e', '#1e1b4b', '#312e81', { time: this.animT, stars: true });
    const gSpd = this.slow > 0 ? 0.25 : 0.65;
    this._drawGear(ctx, 210, 290, 95, 12, this.animT * gSpd, 'rgba(217, 119, 6, 0.22)');
    this._drawGear(ctx, 740, 210, 120, 14, -this.animT * gSpd * 0.8, 'rgba(250, 204, 21, 0.18)');

    // Riveted Copper & Brass Clockwork Platforms
    for (const p of this.plats) {
      drawBevelBlock(ctx, p.x, p.y, p.w, 18, '#f59e0b', '#92400e', 5, '#fef3c7');
    }
    // Illuminated Summit Exit Archway
    drawBevelBlock(ctx, 536, 92, 48, 50, '#4ade80', '#15803d', 8, '#bbf7d0');

    // Time-Slow Pocket Watch Aura
    if (this.slow > 0) {
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(this.px, this.py, 28, 0, Math.PI * 2); ctx.stroke();
    }
    drawCharacterSprite(ctx, this.px, this.py + 16, {
      scale: 1.15, bodyCol: this.slow > 0 ? '#38bdf8' : '#eab308', trimCol: '#78350f', facing: 1, hat: 'helmet', shadow: true
    });

    drawGlassHud(ctx, this.W, 'CLOCKWORK SPIRE ASCENT', [
      { label: 'ALTITUDE', value: `${Math.max(0, Math.round(460 - this.py))}m`, color: '#facc15' },
      { label: 'CHRONO', value: this.slow > 0 ? `${this.slow.toFixed(1)}s` : 'READY (E)', color: '#38bdf8' }
    ], `SCORE ${this.score}`);
  }
}
export default ClockworkSpireAscent;
