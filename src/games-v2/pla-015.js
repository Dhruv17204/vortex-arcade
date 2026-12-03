import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawNeonGrid, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class SpikeVault extends BaseCanvas2DGame {
  getControls() {
    return 'Space/W/Click: Rhythm Jump • Time Jumps Over Spikes & Sawblades • Reach 3200m • P: Pause';
  }
  setupWorld() {
    this.py = 390; this.vy = 0; this.dist = 0; this.hp = 3; this.combo = 0;
    this.obstacles = [];
    for (let i = 1; i <= 16; i++) {
      this.obstacles.push({
        x: 420 + i * 210,
        kind: i % 3 === 0 ? 'saw' : 'spike',
        cleared: false,
        hit: false
      });
    }
  }
  update(dt) {
    if ((this.input.consumePress('Space') || this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) && this.py >= 389) {
      this.vy = -510;
      this.fx.burst(160, 390, { count: 8, colors: ['#22d3ee', '#ffffff'], speed: 95 });
      this.sound?.jump?.();
    }
    this.vy += 1350 * dt;
    this.py = Math.min(390, this.py + this.vy * dt);
    if (this.py === 390) this.vy = 0;

    const speed = 310;
    this.dist += speed * dt;
    this.fx.trail(144, this.py - 16, { color: 'rgba(34, 211, 238, 0.45)', size: 6, life: 0.18 });
    for (const o of this.obstacles) {
      o.x -= speed * dt;
      if (!o.hit && Math.abs(o.x - 160) < 22) {
        const hitY = o.kind === 'saw' ? 348 : 362;
        if (this.py > hitY) {
          o.hit = true;
          this.hp--;
          this.combo = 0;
          this.fx.burst(160, this.py - 16, { count: 14, colors: ['#ef4444', '#facc15'], speed: 160 });
          this.sound?.hit?.();
          if (this.hp <= 0) { this.failGame('Hit by spikes!'); return; }
        }
      }
      if (!o.cleared && o.x < 130) {
        o.cleared = true;
        if (!o.hit) { this.combo++; this.sound?.score?.(); }
      }
    }
    this.reportScore(Math.round(this.dist * 0.2 + this.combo * 40));
    if (this.dist >= 3400) this.finishStage(this.hp >= 3 ? 3 : 2);
  }
  draw(ctx) {
    drawSky(ctx, this.W, 390, '#020617', '#090d16', '#1e1b4b', { stars: true });
    drawNeonGrid(ctx, this.W, 390, 80, 'rgba(34, 211, 238, 0.16)', this.dist);
    drawBevelBlock(ctx, 0, 390, this.W, 150, '#334155', '#0f172a', 0, '#22d3ee');

    for (const o of this.obstacles) {
      if (o.x < -30 || o.x > this.W + 30) continue;
      if (o.kind === 'spike') {
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = '#fca5a5'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(o.x - 17, 390); ctx.lineTo(o.x, 350); ctx.lineTo(o.x + 17, 390); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else {
        ctx.save(); ctx.translate(o.x, 368); ctx.rotate(this.dist * 0.04);
        ctx.fillStyle = '#f97316';
        for (let i = 0; i < 6; i++) {
          ctx.rotate(Math.PI / 3);
          ctx.fillRect(-4, -22, 8, 44);
        }
        ctx.fillStyle = '#334155'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    drawBevelBlock(ctx, 144, this.py - 32, 32, 32, '#22d3ee', '#0284c7', 6, '#f8fafc');
    ctx.fillStyle = '#0f172a'; ctx.fillRect(160, this.py - 24, 10, 6);

    drawGlassHud(ctx, this.W, 'SPIKE VAULT', [
      { label: 'DIST', value: `${Math.round(this.dist)}/3400m`, color: '#22d3ee' },
      { label: 'COMBO', value: `x${this.combo}`, color: '#facc15' },
      { label: 'HP', value: `${this.hp}/3`, color: '#4ade80' }
    ], `SCORE ${this.score}`);
  }
}
export default SpikeVault;
