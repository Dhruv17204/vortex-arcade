import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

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
    if (this.input.anyDown(['KeyW', 'ArrowUp'])) { this.vx += Math.cos(this.ang) * 260 * dt; this.vy += Math.sin(this.ang) * 260 * dt; }
    if (this.input.consumePress('KeyE')) this.shield = 2.0;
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
      for (const r of this.rocks) {
        if (r.r > 0 && Math.hypot(r.x - s.x, r.y - s.y) < r.r + 6) {
          s.life = 0;
          this.reportScore(this.score + 200);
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
    ctx.fillStyle = '#020617'; ctx.fillRect(0, 0, this.W, this.H);
    for (const r of this.rocks) { ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke(); }
    for (const s of this.shots) { ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(s.x, s.y, 4, 0, Math.PI * 2); ctx.fill(); }
    if (this.shield > 0) { ctx.strokeStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.px, this.py, 22, 0, Math.PI * 2); ctx.stroke(); }
    ctx.save(); ctx.translate(this.px, this.py); ctx.rotate(this.ang);
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-12, -10); ctx.lineTo(-12, 10); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`ASTEROID BELT BLITZ • ROCKS: ${this.rocks.length} • E: SHIELD`, 20, 30);
  }
}

export default AsteroidBeltBlitz;
