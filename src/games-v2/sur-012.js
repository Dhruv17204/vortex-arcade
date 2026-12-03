import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class SolarFlareStation9 extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Aim • Space: Fire (Zero-G Recoil!) • E: Seal Hull Breach • Defeat Rogue Drones • P: Pause';
  }

  setupWorld() {
    this.px = 480; this.py = 270; this.vx = 0; this.vy = 0; this.ang = 0;
    this.shots = []; this.breaches = [{ x: 180, y: 140, sealed: false }, { x: 760, y: 380, sealed: false }];
    this.drones = [{ x: 240, y: 360, hp: 2, alive: true }, { x: 720, y: 150, hp: 2, alive: true }];
  }

  update(dt) {
    const turn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.ang += turn * 3.2 * dt;
    if (this.input.consumePress('Space')) {
      this.shots.push({ x: this.px, y: this.py, vx: Math.cos(this.ang) * 460, vy: Math.sin(this.ang) * 460, life: 1.4 });
      this.vx -= Math.cos(this.ang) * 140;
      this.vy -= Math.sin(this.ang) * 140;
      this.fx.burst(this.px, this.py, { count: 7, colors: ['#38bdf8', '#facc15'], speed: 95 });
      if (this.sound?.hit) this.sound.hit();
    }
    if (this.input.consumePress('KeyE')) {
      for (const b of this.breaches) {
        if (!b.sealed && Math.hypot(b.x - this.px, b.y - this.py) < 55) {
          b.sealed = true; this.reportScore(this.score + 350);
          this.fx.burst(b.x, b.y, { count: 16, colors: ['#4ade80', '#38bdf8'], speed: 140 });
          this.fx.floatText(b.x, b.y - 20, 'SEALED +350', '#4ade80', 15);
          if (this.sound?.score) this.sound.score();
        }
      }
    }
    this.vx *= Math.pow(0.45, dt); this.vy *= Math.pow(0.45, dt);
    this.px = Math.max(30, Math.min(this.W - 30, this.px + this.vx * dt));
    this.py = Math.max(30, Math.min(this.H - 30, this.py + this.vy * dt));

    for (const s of this.shots) {
      s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
      this.fx.trail(s.x, s.y, { color: 'rgba(56, 189, 248, 0.5)', size: 4, life: 0.16 });
      for (const d of this.drones) {
        if (d.alive && Math.hypot(d.x - s.x, d.y - s.y) < 24) {
          d.hp--; s.life = 0;
          this.fx.burst(d.x, d.y, { count: 14, colors: ['#f97316', '#ef4444', '#facc15'], speed: 150 });
          if (d.hp <= 0) { d.alive = false; this.reportScore(this.score + 300); }
        }
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
    if (this.breaches.every((b) => b.sealed) && this.drones.every((d) => !d.alive)) this.finishStage(3);
  }

  draw(ctx) {
    // Space Station Bay with Solar Flare Starfield Backdrop
    drawSky(ctx, this.W, this.H, '#020617', '#0f172a', '#1e1b4b', { stars: true, sun: { x: 800, y: 120, r: 52, color: '#f97316' } });
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)'; ctx.lineWidth = 2;
    ctx.strokeRect(36, 56, this.W - 72, this.H - 76);

    // Hull Breaches (Hazard vs Welded Seal)
    for (const b of this.breaches) {
      drawBevelBlock(ctx, b.x - 19, b.y - 19, 38, 38, b.sealed ? '#4ade80' : '#f97316', b.sealed ? '#15803d' : '#9a3412', 6, '#fde68a');
    }
    // Rogue Security Drones with Sensor Halos
    for (const d of this.drones) {
      if (!d.alive) continue;
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(d.x, d.y, 20, 0, Math.PI * 2); ctx.stroke();
      drawOrb(ctx, d.x, d.y, 14, '#fca5a5', '#ef4444', '#7f1d1d');
    }
    for (const s of this.shots) drawOrb(ctx, s.x, s.y, 5.5, '#ffffff', '#38bdf8', '#0284c7');

    // Zero-G Astronaut EVA Suit + Jet Pack + Thruster Cannon
    ctx.save(); ctx.translate(this.px, this.py); ctx.rotate(this.ang);
    drawBevelBlock(ctx, -16, -12, 32, 24, '#f8fafc', '#94a3b8', 7, '#38bdf8');
    ctx.fillStyle = '#0284c7'; ctx.fillRect(4, -5, 10, 10);
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(14, -2, 10, 4);
    ctx.restore();

    drawGlassHud(ctx, this.W, 'SOLAR FLARE STATION 9', [
      { label: 'BREACHES', value: `${this.breaches.filter((b) => !b.sealed).length} OPEN`, color: '#f97316' },
      { label: 'DRONES', value: `${this.drones.filter((d) => d.alive).length} LEFT`, color: '#ef4444' }
    ], `SCORE ${this.score}`);
  }
}

export default SolarFlareStation9;
