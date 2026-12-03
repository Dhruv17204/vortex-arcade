import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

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
    if (this.input.consumePress('KeyE') && this.crates > 0) {
      this.crates--; this.ammo += 20;
      this.fx.burst(this.px, this.py, { count: 14, colors: ['#38bdf8', '#facc15'], speed: 120 });
      this.fx.floatText(this.px, this.py - 22, '+20 AMMO!', '#38bdf8', 15);
      if (this.sound?.score) this.sound.score();
    }
    if (this.input.consumePress('Space') && this.ammo > 0) {
      this.ammo--;
      this.shots.push({ x: this.px, y: this.py, vx: Math.cos(this.facing) * 460, vy: Math.sin(this.facing) * 460, life: 1.5 });
      if (this.sound?.hit) this.sound.hit();
    }

    for (const s of this.shots) {
      s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
      this.fx.trail(s.x, s.y, { color: 'rgba(34, 211, 238, 0.55)', size: 5, life: 0.16 });
      for (const sp of this.spitters) {
        if (sp.alive && Math.hypot(sp.x - s.x, sp.y - s.y) < 26) {
          sp.hp--; s.life = 0;
          this.fx.burst(sp.x, sp.y, { count: 14, colors: ['#4ade80', '#bef264'], speed: 150 });
          if (sp.hp <= 0) {
            sp.alive = false;
            this.reportScore(this.score + 350);
            this.fx.floatText(sp.x, sp.y - 22, '+350', '#4ade80', 16);
            if (this.sound?.score) this.sound.score();
          }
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
    // Sci-Fi Perimeter Steel Deck & Neon Tactical Grid
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, this.W, this.H);
    drawNeonGrid(ctx, this.W, this.H, 60, 'rgba(34, 211, 238, 0.18)', 0);

    // Outpost Hazard Perimeter Line
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 58, this.W - 48, this.H - 78);

    // Acidic Bio-Luminescent Hive Spitters
    for (const sp of this.spitters) {
      if (!sp.alive) continue;
      ctx.strokeStyle = '#15803d'; ctx.lineWidth = 3;
      for (const a of [-0.6, 0.6]) {
        ctx.beginPath(); ctx.moveTo(sp.x - 18, sp.y + a * 18); ctx.lineTo(sp.x + 18, sp.y - a * 18); ctx.stroke();
      }
      drawOrb(ctx, sp.x, sp.y, 17, '#bef264', '#22c55e', '#14532d');
    }

    for (const s of this.shots) drawOrb(ctx, s.x, s.y, 6, '#ffffff', '#22d3ee', '#0284c7');

    // Armored Colonial Marine + Rifle Aim Barrel
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(this.px, this.py);
    ctx.lineTo(this.px + Math.cos(this.facing) * 24, this.py + Math.sin(this.facing) * 24);
    ctx.stroke();
    drawOrb(ctx, this.px, this.py, 15, '#93c5fd', '#38bdf8', '#1e3a8a');

    drawGlassHud(ctx, this.W, 'HIVE PERIMETER', [
      { label: 'SPITTERS', value: `${this.spitters.filter((s) => s.alive).length}/3`, color: '#4ade80' },
      { label: 'AMMO', value: `${this.ammo}`, color: '#22d3ee' },
      { label: 'CRATES', value: `${this.crates} (E)`, color: '#facc15' }
    ], `HP ${Math.round(this.hp)}%`);
  }
}

export default HivePerimeter;
