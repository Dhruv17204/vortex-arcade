import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class WastelandConvoy extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Aim 360° Roof Turret • Space: Fire Cannon • Shift: Nitro Ram • E: Scrap Repair • P: Pause';
  }

  setupWorld() {
    this.turretAng = 0;
    this.hull = 100; this.scrap = 3; this.nitro = 100;
    this.shots = [];
    this.raiders = [{ x: 740, y: 180, hp: 2, alive: true }, { x: 800, y: 360, hp: 2, alive: true }, { x: 680, y: 270, hp: 2, alive: true }];
  }

  update(dt) {
    const turn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.turretAng += turn * 3.0 * dt;

    if (this.input.consumePress('KeyE') && this.scrap > 0 && this.hull < 100) {
      this.scrap--; this.hull = Math.min(100, this.hull + 30);
      if (this.sound?.score) this.sound.score();
    }
    if (this.input.consumePress('ShiftLeft') && this.nitro >= 30) {
      this.nitro -= 30;
      for (const r of this.raiders) if (r.alive && r.x < 320) { r.alive = false; this.reportScore(this.score + 300); }
    }
    if (this.input.consumePress('Space')) {
      this.shots.push({ x: 180, y: 270, vx: Math.cos(this.turretAng) * 480, vy: Math.sin(this.turretAng) * 480, life: 1.8 });
      if (this.sound?.hit) this.sound.hit();
    }

    for (const s of this.shots) {
      s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
      for (const r of this.raiders) {
        if (r.alive && Math.hypot(r.x - s.x, r.y - s.y) < 28) {
          r.hp--; s.life = 0;
          if (r.hp <= 0) { r.alive = false; this.reportScore(this.score + 350); if (this.sound?.score) this.sound.score(); }
        }
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
    for (const r of this.raiders) {
      if (!r.alive) continue;
      r.x -= 45 * dt;
      if (r.x < 210) { this.hull = Math.max(0, this.hull - 15 * dt); }
    }

    if (this.raiders.every((r) => !r.alive)) this.finishStage(3);
    else if (this.hull <= 0) this.failGame();
  }

  draw(ctx) {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(120, 240, 100, 60);
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(180, 270); ctx.lineTo(180 + Math.cos(this.turretAng) * 46, 270 + Math.sin(this.turretAng) * 46); ctx.stroke();

    for (const r of this.raiders) if (r.alive) { ctx.fillStyle = '#ef4444'; ctx.fillRect(r.x - 18, r.y - 14, 36, 28); }
    for (const s of this.shots) { ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`WASTELAND CONVOY • RAIDERS: ${this.raiders.filter((r) => r.alive).length}/3 • HULL: ${Math.round(this.hull)}% • SCRAP: ${this.scrap} (E)`, 20, 30);
  }
}

export default WastelandConvoy;
