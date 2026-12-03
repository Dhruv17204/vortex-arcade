import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class LaserTagVault extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Aim Ricochet Laser • Space: Fire Bank Shot Around Cover • Hit All Bots • P: Pause';
  }

  setupWorld() {
    this.ang = -0.5; this.shots = [];
    this.cover = { x: 420, y: 200, w: 40, h: 180 };
    this.bots = [{ x: 740, y: 150, alive: true }, { x: 740, y: 380, alive: true }];
  }

  update(dt) {
    const turn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.ang += turn * 2.4 * dt;
    if (this.input.consumePress('Space')) {
      this.shots.push({ x: 140, y: 280, vx: Math.cos(this.ang) * 520, vy: Math.sin(this.ang) * 520, life: 2.2 });
      this.fx.burst(140, 280, { count: 6, colors: ['#22d3ee', '#ffffff'], speed: 80 });
      if (this.sound?.hit) this.sound.hit();
    }
    for (const s of this.shots) {
      s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
      this.fx.trail(s.x, s.y, { color: 'rgba(34, 211, 238, 0.55)', size: 5, life: 0.22 });
      if (s.y < 30 || s.y > this.H - 30) { s.vy *= -1; this.fx.burst(s.x, s.y, { count: 6, colors: ['#22d3ee'], speed: 70 }); }
      if (s.x < 30 || s.x > this.W - 30) { s.vx *= -1; this.fx.burst(s.x, s.y, { count: 6, colors: ['#22d3ee'], speed: 70 }); }
      if (s.x > this.cover.x && s.x < this.cover.x + this.cover.w && s.y > this.cover.y && s.y < this.cover.y + this.cover.h) {
        s.vx *= -1;
        this.fx.burst(s.x, s.y, { count: 8, colors: ['#facc15', '#22d3ee'], speed: 95 });
      }
      for (const b of this.bots) {
        if (b.alive && Math.hypot(b.x - s.x, b.y - s.y) < 26) {
          b.alive = false; s.life = 0; this.reportScore(this.score + 500);
          this.fx.burst(b.x, b.y, { count: 18, colors: ['#ef4444', '#22d3ee', '#facc15'], speed: 170 });
          this.fx.floatText(b.x, b.y - 24, 'TARGET +500', '#4ade80', 16);
          if (this.sound?.score) this.sound.score();
        }
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
    if (this.bots.every((b) => !b.alive)) this.finishStage(3);
  }

  draw(ctx) {
    ctx.fillStyle = '#060913'; ctx.fillRect(0, 0, this.W, this.H);
    drawNeonGrid(ctx, this.W, this.H, 52, 'rgba(34, 211, 238, 0.16)', 0);

    // Arena Reflective Perimeter Frame
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
    ctx.strokeRect(26, 28, this.W - 52, this.H - 56);

    // Titanium Mirror Cover Pillar
    drawBevelBlock(ctx, this.cover.x, this.cover.y, this.cover.w, this.cover.h, '#64748b', '#1e293b', 6, '#38bdf8');

    for (const b of this.bots) {
      if (!b.alive) continue;
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.4)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(b.x, b.y, 24, 0, Math.PI * 2); ctx.stroke();
      drawOrb(ctx, b.x, b.y, 16, '#fca5a5', '#ef4444', '#7f1d1d');
    }
    for (const s of this.shots) drawOrb(ctx, s.x, s.y, 6, '#ffffff', '#22d3ee', '#0284c7');

    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(140, 280); ctx.lineTo(140 + Math.cos(this.ang) * 110, 280 + Math.sin(this.ang) * 110); ctx.stroke();
    ctx.setLineDash([]);
    drawOrb(ctx, 140, 280, 15, '#bae6fd', '#38bdf8', '#0369a1');

    drawGlassHud(ctx, this.W, 'LASER TAG VAULT', [
      { label: 'BOTS LEFT', value: `${this.bots.filter((b) => b.alive).length}/2`, color: '#ef4444' }
    ], `SCORE ${this.score}`);
  }
}

export default LaserTagVault;
