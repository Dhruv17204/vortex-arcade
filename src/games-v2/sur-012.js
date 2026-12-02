import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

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
      if (this.sound?.hit) this.sound.hit();
    }
    if (this.input.consumePress('KeyE')) {
      for (const b of this.breaches) {
        if (!b.sealed && Math.hypot(b.x - this.px, b.y - this.py) < 55) {
          b.sealed = true; this.reportScore(this.score + 350); if (this.sound?.score) this.sound.score();
        }
      }
    }
    this.vx *= Math.pow(0.45, dt); this.vy *= Math.pow(0.45, dt);
    this.px = Math.max(30, Math.min(this.W - 30, this.px + this.vx * dt));
    this.py = Math.max(30, Math.min(this.H - 30, this.py + this.vy * dt));

    for (const s of this.shots) {
      s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
      for (const d of this.drones) {
        if (d.alive && Math.hypot(d.x - s.x, d.y - s.y) < 24) {
          d.hp--; s.life = 0; if (d.hp <= 0) { d.alive = false; this.reportScore(this.score + 300); }
        }
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
    if (this.breaches.every((b) => b.sealed) && this.drones.every((d) => !d.alive)) this.finishStage(3);
  }

  draw(ctx) {
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, this.W, this.H);
    for (const b of this.breaches) { ctx.fillStyle = b.sealed ? '#22c55e' : '#f97316'; ctx.fillRect(b.x - 16, b.y - 16, 32, 32); }
    for (const d of this.drones) if (d.alive) { ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(d.x, d.y, 14, 0, Math.PI * 2); ctx.fill(); }
    for (const s of this.shots) { ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, Math.PI * 2); ctx.fill(); }
    ctx.save(); ctx.translate(this.px, this.py); ctx.rotate(this.ang);
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(-14, -10, 28, 20);
    ctx.restore();
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`SOLAR FLARE STATION 9 • BREACHES: ${this.breaches.filter((b) => !b.sealed).length} • DRONES: ${this.drones.filter((d) => d.alive).length}`, 20, 30);
  }
}

export default SolarFlareStation9;
