import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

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
      if (this.sound?.hit) this.sound.hit();
    }
    for (const s of this.shots) {
      s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.y < 30 || s.y > this.H - 30) s.vy *= -1;
      if (s.x < 30 || s.x > this.W - 30) s.vx *= -1;
      if (s.x > this.cover.x && s.x < this.cover.x + this.cover.w && s.y > this.cover.y && s.y < this.cover.y + this.cover.h) s.vx *= -1;
      for (const b of this.bots) {
        if (b.alive && Math.hypot(b.x - s.x, b.y - s.y) < 26) { b.alive = false; s.life = 0; this.reportScore(this.score + 500); if (this.sound?.score) this.sound.score(); }
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
    if (this.bots.every((b) => !b.alive)) this.finishStage(3);
  }

  draw(ctx) {
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#475569'; ctx.fillRect(this.cover.x, this.cover.y, this.cover.w, this.cover.h);
    for (const b of this.bots) if (b.alive) { ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(b.x, b.y, 16, 0, Math.PI * 2); ctx.fill(); }
    for (const s of this.shots) { ctx.fillStyle = '#22d3ee'; ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#facc15'; ctx.beginPath(); ctx.moveTo(140, 280); ctx.lineTo(140 + Math.cos(this.ang) * 90, 280 + Math.sin(this.ang) * 90); ctx.stroke();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(140, 280, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`LASER TAG VAULT • BOTS LEFT: ${this.bots.filter((b) => b.alive).length}/2 • SPACE: RICOCHET`, 20, 30);
  }
}

export default LaserTagVault;
