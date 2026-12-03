import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class Bunker360 extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Rotate Turret 360° • Space: Fire (Watch Barrel Heat!) • E: Grenade Shockwave • P: Pause';
  }

  setupWorld() {
    this.ang = 0; this.heat = 0; this.overheat = false;
    this.shots = []; this.hp = 100;
    this.enemies = [{ x: 140, y: 120, alive: true }, { x: 820, y: 140, alive: true }, { x: 800, y: 420, alive: true }, { x: 160, y: 420, alive: true }];
  }

  update(dt) {
    const turn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.ang += turn * 3.4 * dt;
    this.heat = Math.max(0, this.heat - 22 * dt);
    if (this.heat < 30) this.overheat = false;

    if (this.input.consumePress('KeyE')) {
      this.fx.ring(480, 270, { color: '#38bdf8', maxRadius: 200, life: 0.4 });
      for (const e of this.enemies) {
        if (e.alive && Math.hypot(e.x - 480, e.y - 270) < 200) {
          e.alive = false; this.reportScore(this.score + 250);
          this.fx.burst(e.x, e.y, { count: 14, colors: ['#ef4444', '#38bdf8'], speed: 150 });
        }
      }
      if (this.sound?.score) this.sound.score();
    }
    if (this.input.consumePress('Space') && !this.overheat) {
      this.heat = Math.min(100, this.heat + 22);
      if (this.heat >= 100) this.overheat = true;
      this.shots.push({ x: 480, y: 270, vx: Math.cos(this.ang) * 520, vy: Math.sin(this.ang) * 520, life: 1.2 });
      this.fx.burst(480 + Math.cos(this.ang) * 44, 270 + Math.sin(this.ang) * 44, { count: 6, colors: ['#facc15', '#ffffff'], speed: 80 });
      if (this.sound?.hit) this.sound.hit();
    }
    for (const s of this.shots) {
      s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
      this.fx.trail(s.x, s.y, { color: 'rgba(250, 204, 21, 0.45)', size: 4, life: 0.14 });
      for (const e of this.enemies) {
        if (e.alive && Math.hypot(e.x - s.x, e.y - s.y) < 26) {
          e.alive = false; s.life = 0; this.reportScore(this.score + 250);
          this.fx.burst(e.x, e.y, { count: 14, colors: ['#ef4444', '#facc15'], speed: 150 });
        }
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const dx = 480 - e.x; const dy = 270 - e.y; const d = Math.hypot(dx, dy) || 1;
      e.x += (dx / d) * 35 * dt; e.y += (dy / d) * 35 * dt;
      if (d < 34) this.hp = Math.max(0, this.hp - 20 * dt);
    }
    if (this.enemies.every((e) => !e.alive)) this.finishStage(3);
    else if (this.hp <= 0) this.failGame();
  }

  draw(ctx) {
    // Concrete Bunker Battlefield with Tactical Defense Perimeter Rings
    const bg = ctx.createRadialGradient(480, 270, 50, 480, 270, 520);
    bg.addColorStop(0, '#292524');
    bg.addColorStop(1, '#0c0a09');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, this.W, this.H);

    for (const r of [90, 200, 320]) {
      ctx.strokeStyle = r === 200 ? 'rgba(56, 189, 248, 0.25)' : 'rgba(148, 163, 184, 0.15)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(480, 270, r, 0, Math.PI * 2); ctx.stroke();
    }

    for (const e of this.enemies) {
      if (!e.alive) continue;
      drawOrb(ctx, e.x, e.y, 16, '#fca5a5', '#ef4444', '#7f1d1d');
    }
    for (const s of this.shots) drawOrb(ctx, s.x, s.y, 5.5, '#ffffff', '#facc15', '#ea580c');

    // Armored 360° Bunker Core + Thermal Barrel Ring
    drawOrb(ctx, 480, 270, 30, '#94a3b8', '#475569', '#1e293b');
    ctx.strokeStyle = this.overheat ? '#ef4444' : '#f97316';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(480, 270, 36, -Math.PI / 2, -Math.PI / 2 + (this.heat / 100) * Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = this.overheat ? '#ef4444' : '#38bdf8';
    ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(480, 270); ctx.lineTo(480 + Math.cos(this.ang) * 46, 270 + Math.sin(this.ang) * 46); ctx.stroke();

    drawGlassHud(ctx, this.W, 'BUNKER 360', [
      { label: 'HEAT', value: `${Math.round(this.heat)}%`, color: this.overheat ? '#ef4444' : '#f97316' },
      { label: 'HP', value: `${Math.round(this.hp)}%`, color: '#4ade80' },
      { label: 'HOSTILES', value: `${this.enemies.filter((e) => e.alive).length}`, color: '#ef4444' }
    ], 'E: SHOCKWAVE');
  }
}

export default Bunker360;
