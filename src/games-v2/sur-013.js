import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class AsteroidBeltBlitz extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Rotate • W: Thrust • Space: Split-Rock Cannon • E: Shield Pulse • P: Pause';
  }

  setupWorld() {
    this.px = 480; this.py = 270; this.vx = 0; this.vy = 0; this.ang = -Math.PI / 2;
    this.shield = 0; this.shots = [];
    this.rocks = [{ x: 220, y: 140, vx: 45, vy: 35, r: 28 }, { x: 740, y: 150, vx: -50, vy: 40, r: 28 }, { x: 700, y: 400, vx: -40, vy: -45, r: 28 }];
  }

  update(dt) {
    if (this.shield > 0) this.shield -= dt;
    const turn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.ang += turn * 3.4 * dt;
    if (this.input.anyDown(['KeyW', 'ArrowUp'])) {
      this.vx += Math.cos(this.ang) * 260 * dt;
      this.vy += Math.sin(this.ang) * 260 * dt;
      this.fx.trail(this.px - Math.cos(this.ang) * 14, this.py - Math.sin(this.ang) * 14, { color: 'rgba(56, 189, 248, 0.55)', size: 6, life: 0.22 });
    }
    if (this.input.consumePress('KeyE')) {
      this.shield = 2.0;
      this.fx.ring(this.px, this.py, { color: '#38bdf8', maxRadius: 55, life: 0.35 });
    }
    if (this.input.consumePress('Space')) {
      this.shots.push({ x: this.px, y: this.py, vx: Math.cos(this.ang) * 480, vy: Math.sin(this.ang) * 480, life: 1.2 });
      if (this.sound?.hit) this.sound.hit();
    }

    this.vx *= Math.pow(0.65, dt); this.vy *= Math.pow(0.65, dt);
    this.px = (this.px + this.vx * dt + this.W) % this.W;
    this.py = (this.py + this.vy * dt + this.H) % this.H;

    const newRocks = [];
    for (const s of this.shots) {
      s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
      this.fx.trail(s.x, s.y, { color: 'rgba(250, 204, 21, 0.5)', size: 4, life: 0.14 });
      for (const r of this.rocks) {
        if (r.r > 0 && Math.hypot(r.x - s.x, r.y - s.y) < r.r + 6) {
          s.life = 0;
          this.reportScore(this.score + 200);
          this.fx.burst(r.x, r.y, { count: 16, colors: ['#94a3b8', '#facc15', '#ffffff'], speed: 170 });
          if (r.r > 18) {
            newRocks.push({ x: r.x, y: r.y, vx: 70, vy: -60, r: 14 }, { x: r.x, y: r.y, vx: -70, vy: 60, r: 14 });
          }
          r.r = 0;
          if (this.sound?.score) this.sound.score();
        }
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
    this.rocks = this.rocks.filter((r) => r.r > 0).concat(newRocks);
    for (const r of this.rocks) {
      r.x = (r.x + r.vx * dt + this.W) % this.W;
      r.y = (r.y + r.vy * dt + this.H) % this.H;
      if (this.shield <= 0 && Math.hypot(r.x - this.px, r.y - this.py) < r.r + 12) { this.failGame(); return; }
    }
    if (this.rocks.length === 0) this.finishStage(3);
  }

  draw(ctx) {
    drawSky(ctx, this.W, this.H, '#020617', '#090d16', '#1e1b4b', { stars: true });

    // Multi-faceted Jagged Rocky Asteroids
    for (const r of this.rocks) {
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rad = r.r * (0.82 + ((i * 37) % 3) * 0.14);
        const px = r.x + Math.cos(a) * rad;
        const py = r.y + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }

    for (const s of this.shots) drawOrb(ctx, s.x, s.y, 4.5, '#ffffff', '#facc15', '#ea580c');

    if (this.shield > 0) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(this.px, this.py, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // Sleek Delta Interceptor Ship
    ctx.save(); ctx.translate(this.px, this.py); ctx.rotate(this.ang);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-14, -12); ctx.lineTo(-8, 0); ctx.lineTo(-14, 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(2, 0, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    drawGlassHud(ctx, this.W, 'ASTEROID BELT BLITZ', [
      { label: 'ROCKS', value: `${this.rocks.length}`, color: '#cbd5e1' },
      { label: 'SHIELD', value: this.shield > 0 ? `${this.shield.toFixed(1)}s` : 'READY (E)', color: '#38bdf8' }
    ], `SCORE ${this.score}`);
  }
}

export default AsteroidBeltBlitz;
