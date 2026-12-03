import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class CatapultSiege extends BaseCanvas2DGame {
  getControls() {
    return 'W/S: Adjust Launch Power • Space: Fire Boulder • Smash 3 Castle Towers • P: Pause';
  }
  setupWorld() {
    this.power = 65; this.boulder = null; this.hits = 0; this.t = 0;
    this.towers = [{ x: 640, dead: false }, { x: 740, dead: false }, { x: 840, dead: false }];
  }
  update(dt) {
    this.t += dt;
    if (this.input.anyDown(['KeyW', 'ArrowUp'])) this.power = Math.min(100, this.power + 35 * dt);
    if (this.input.anyDown(['KeyS', 'ArrowDown'])) this.power = Math.max(30, this.power - 35 * dt);
    if (this.input.consumePress('Space') && !this.boulder) {
      const spd = 280 + this.power * 4.5;
      this.boulder = { x: 140, y: 390, vx: spd * 0.72, vy: -spd * 0.68 };
      this.sound?.jump?.();
      this.fx.burst(145, 385, { count: 14, colors: ['#f97316', '#facc15', '#d6d3d1'], speed: 120 });
    }
    if (this.boulder) {
      this.boulder.x += this.boulder.vx * dt;
      this.boulder.vy += 520 * dt;
      this.boulder.y += this.boulder.vy * dt;
      this.fx.trail(this.boulder.x, this.boulder.y, { color: '#fb923c', size: 7, life: 0.25 });
      for (const t of this.towers) {
        if (!t.dead && Math.abs(this.boulder.x - t.x) < 35 && this.boulder.y > 260) {
          t.dead = true; this.hits++; this.boulder = null; this.sound?.collect?.();
          this.fx.burst(t.x, 330, { count: 28, colors: ['#94a3b8', '#f97316', '#facc15'], speed: 200, gravity: 280 });
          this.fx.shake(8, 0.25);
          this.fx.floatText(t.x, 260, '+300 CRUSHED!', '#facc15', 15);
          break;
        }
      }
      if (this.boulder && (this.boulder.y > 430 || this.boulder.x > this.W)) {
        this.fx.burst(this.boulder.x, 420, { count: 10, colors: ['#94a3b8', '#78716c'], speed: 95 });
        this.boulder = null;
      }
    }
    this.reportScore(this.hits * 300);
    if (this.hits >= 3) this.finishStage(3);
  }
  draw(ctx) {
    drawSky(ctx, this.W, 420, '#0f172a', '#1e293b', '#7c2d12', { time: this.t, stars: 30, clouds: 4 });
    drawParallaxHills(ctx, this.W, 420, this.t * 4, [
      { y: 310, amp: 30, freq: 0.008, color: '#1e293b' },
      { y: 365, amp: 18, freq: 0.015, color: '#334155' }
    ]);
    // Battlefield grass & earth
    const turf = ctx.createLinearGradient(0, 418, 0, this.H);
    turf.addColorStop(0, '#365314'); turf.addColorStop(1, '#1a2e05');
    ctx.fillStyle = turf; ctx.fillRect(0, 418, this.W, this.H - 418);
    // Trajectory dotted preview
    if (!this.boulder) {
      const spd = 280 + this.power * 4.5;
      const vx = spd * 0.72, vy = -spd * 0.68;
      ctx.fillStyle = 'rgba(250,204,21,0.45)';
      for (let i = 1; i <= 7; i++) {
        const pt = i * 0.14;
        ctx.beginPath(); ctx.arc(140 + vx * pt, 390 + vy * pt + 0.5 * 520 * pt * pt, 3.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Timber catapult with iron wheels & throwing arm
    drawBevelBlock(ctx, 102, 384, 72, 26, '#b45309', '#78350f', 4);
    ctx.strokeStyle = '#d97706'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(138, 384); ctx.lineTo(this.boulder ? 156 : 114, 344); ctx.stroke();
    drawOrb(ctx, 114, 414, 11, '#9ca3af', '#4b5563', '#1f2937');
    drawOrb(ctx, 162, 414, 11, '#9ca3af', '#4b5563', '#1f2937');
    for (const t of this.towers) {
      if (t.dead) { drawBevelBlock(ctx, t.x - 22, 404, 44, 16, '#64748b', '#334155', 3); continue; }
      drawBevelBlock(ctx, t.x - 22, 290, 44, 130, '#94a3b8', '#475569', 4, '#cbd5e1');
      drawBevelBlock(ctx, t.x - 26, 276, 52, 18, '#64748b', '#334155', 3);
      ctx.fillStyle = '#ef4444'; ctx.fillRect(t.x - 6, 314, 12, 20);
    }
    if (this.boulder) drawOrb(ctx, this.boulder.x, this.boulder.y, 13, '#fef08a', '#f97316', '#7c2d12');
    drawGlassHud(ctx, this.W, 'CATAPULT SIEGE', [
      { label: 'TOWERS', value: `${this.hits}/3`, color: '#22c55e' },
      { label: 'POWER', value: `${Math.round(this.power)}%`, color: '#facc15' }
    ], 'W/S: POWER • SPACE: FIRE');
  }
}
export default CatapultSiege;
