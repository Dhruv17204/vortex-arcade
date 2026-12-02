import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class NeonSpaceInvaderX extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Move Laser Cannon • Space: Fire Laser • Clear Invaders • P: Pause';
  }

  setupWorld() {
    this.px = 480; this.shots = []; this.dir = 1;
    this.shields = [220, 480, 740].map((x) => ({ x, hp: 3 }));
    this.invaders = [];
    for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) this.invaders.push({ x: 220 + c * 95, y: 100 + r * 55, alive: true });
  }

  update(dt) {
    const move = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.px = Math.max(40, Math.min(this.W - 40, this.px + move * 320 * dt));
    if (this.input.consumePress('Space')) {
      this.shots.push({ x: this.px, y: 455, vy: -480, life: 1.5 });
      if (this.sound?.hit) this.sound.hit();
    }
    let edge = false;
    for (const inv of this.invaders) {
      if (!inv.alive) continue;
      inv.x += this.dir * 55 * dt;
      if (inv.x < 60 || inv.x > this.W - 60) edge = true;
    }
    if (edge) { this.dir *= -1; for (const inv of this.invaders) inv.y += 18; }

    for (const s of this.shots) {
      s.life -= dt; s.y += s.vy * dt;
      for (const inv of this.invaders) {
        if (inv.alive && Math.hypot(inv.x - s.x, inv.y - s.y) < 24) {
          inv.alive = false; s.life = 0; this.reportScore(this.score + 150); if (this.sound?.score) this.sound.score();
        }
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
    if (this.invaders.every((i) => !i.alive)) this.finishStage(3);
  }

  draw(ctx) {
    ctx.fillStyle = '#050816'; ctx.fillRect(0, 0, this.W, this.H);
    for (const sh of this.shields) if (sh.hp > 0) { ctx.fillStyle = '#22c55e'; ctx.fillRect(sh.x - 30, 390, 60, 18); }
    for (const inv of this.invaders) if (inv.alive) { ctx.fillStyle = '#a855f7'; ctx.fillRect(inv.x - 16, inv.y - 12, 32, 24); }
    for (const s of this.shots) { ctx.fillStyle = '#22d3ee'; ctx.fillRect(s.x - 2, s.y - 10, 4, 16); }
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(this.px - 22, 460, 44, 18);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`NEON SPACE INVADER X • REMAINING: ${this.invaders.filter((i) => i.alive).length}`, 20, 30);
  }
}

export default NeonSpaceInvaderX;
