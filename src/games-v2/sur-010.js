import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class HivePerimeter extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Move • Space: Plasma Rifle • E: Deploy Ammo Crate • Clear Hive Spitters • P: Pause';
  }

  setupWorld() {
    this.px = 480; this.py = 380; this.facing = -Math.PI / 2;
    this.ammo = 24; this.crates = 2; this.hp = 100;
    this.shots = [];
    this.spitters = [{ x: 240, y: 120, hp: 2, alive: true }, { x: 480, y: 100, hp: 2, alive: true }, { x: 720, y: 120, hp: 2, alive: true }];
  }

  update(dt) {
    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    if (mx !== 0 || my !== 0) {
      this.facing = Math.atan2(my, mx);
      this.px = Math.max(30, Math.min(this.W - 30, this.px + mx * 210 * dt));
      this.py = Math.max(30, Math.min(this.H - 30, this.py + my * 210 * dt));
    }
    if (this.input.consumePress('KeyE') && this.crates > 0) { this.crates--; this.ammo += 20; if (this.sound?.score) this.sound.score(); }
    if (this.input.consumePress('Space') && this.ammo > 0) {
      this.ammo--;
      this.shots.push({ x: this.px, y: this.py, vx: Math.cos(this.facing) * 460, vy: Math.sin(this.facing) * 460, life: 1.5 });
      if (this.sound?.hit) this.sound.hit();
    }

    for (const s of this.shots) {
      s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
      for (const sp of this.spitters) {
        if (sp.alive && Math.hypot(sp.x - s.x, sp.y - s.y) < 26) {
          sp.hp--; s.life = 0;
          if (sp.hp <= 0) { sp.alive = false; this.reportScore(this.score + 350); if (this.sound?.score) this.sound.score(); }
        }
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
    for (const sp of this.spitters) {
      if (!sp.alive) continue;
      const d = Math.hypot(this.px - sp.x, this.py - sp.y) || 1;
      sp.x += ((this.px - sp.x) / d) * 65 * dt; sp.y += ((this.py - sp.y) / d) * 65 * dt;
      if (d < 24) this.hp = Math.max(0, this.hp - 20 * dt);
    }

    if (this.spitters.every((s) => !s.alive)) this.finishStage(3);
    else if (this.hp <= 0) this.failGame();
  }

  draw(ctx) {
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, this.W, this.H);
    for (const sp of this.spitters) if (sp.alive) { ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.arc(sp.x, sp.y, 16, 0, Math.PI * 2); ctx.fill(); }
    for (const s of this.shots) { ctx.fillStyle = '#22d3ee'; ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.px, this.py, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`HIVE PERIMETER • SPITTERS: ${this.spitters.filter((s) => s.alive).length}/3 • AMMO: ${this.ammo} • CRATES: ${this.crates} (E)`, 20, 30);
  }
}

export default HivePerimeter;
