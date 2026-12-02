import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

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
      for (const e of this.enemies) {
        if (e.alive && Math.hypot(e.x - 480, e.y - 270) < 200) { e.alive = false; this.reportScore(this.score + 250); }
      }
      if (this.sound?.score) this.sound.score();
    }
    if (this.input.consumePress('Space') && !this.overheat) {
      this.heat = Math.min(100, this.heat + 22);
      if (this.heat >= 100) this.overheat = true;
      this.shots.push({ x: 480, y: 270, vx: Math.cos(this.ang) * 520, vy: Math.sin(this.ang) * 520, life: 1.2 });
      if (this.sound?.hit) this.sound.hit();
    }
    for (const s of this.shots) {
      s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
      for (const e of this.enemies) {
        if (e.alive && Math.hypot(e.x - s.x, e.y - s.y) < 26) { e.alive = false; s.life = 0; this.reportScore(this.score + 250); }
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
    ctx.fillStyle = '#1c1917'; ctx.fillRect(0, 0, this.W, this.H);
    for (const e of this.enemies) if (e.alive) { ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(e.x, e.y, 16, 0, Math.PI * 2); ctx.fill(); }
    for (const s of this.shots) { ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#475569'; ctx.beginPath(); ctx.arc(480, 270, 28, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = this.overheat ? '#ef4444' : '#38bdf8'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(480, 270); ctx.lineTo(480 + Math.cos(this.ang) * 44, 270 + Math.sin(this.ang) * 44); ctx.stroke();
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`BUNKER 360 • HEAT: ${Math.round(this.heat)}% • HP: ${Math.round(this.hp)}% • E: SHOCKWAVE`, 20, 30);
  }
}

export default Bunker360;
