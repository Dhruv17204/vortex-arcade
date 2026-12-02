import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class NeonDodgeballClub extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • P1: WASD + Space (Throw) • P2: Arrows (or AI Bot) • 3 Hits to Win • P: Pause';
  }
  setupWorld() {
    this.p1 = { x: 180, y: 270, hp: 3 };
    this.p2 = { x: 780, y: 270, hp: 3, dir: 1 };
    this.balls = [];
  }
  update(dt) {
    const mx = (this.input.anyDown(['KeyD']) ? 1 : 0) - (this.input.anyDown(['KeyA']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS']) ? 1 : 0) - (this.input.anyDown(['KeyW']) ? 1 : 0);
    this.p1.x = Math.max(40, Math.min(440, this.p1.x + mx * 260 * dt));
    this.p1.y = Math.max(60, Math.min(480, this.p1.y + my * 260 * dt));

    const p2y = (this.input.anyDown(['ArrowDown']) ? 1 : 0) - (this.input.anyDown(['ArrowUp']) ? 1 : 0);
    if (p2y !== 0) this.p2.y = Math.max(60, Math.min(480, this.p2.y + p2y * 240 * dt));
    else {
      this.p2.y += this.p2.dir * 140 * dt;
      if (this.p2.y < 80 || this.p2.y > 460) this.p2.dir *= -1;
    }

    if (this.input.consumePress('Space')) {
      this.balls.push({ x: this.p1.x + 20, y: this.p1.y, vx: 520 });
      this.sound?.jump?.();
    }
    for (const b of this.balls) {
      if (b.x > 1000) continue;
      b.x += b.vx * dt;
      if (Math.hypot(b.x - this.p2.x, b.y - this.p2.y) < 26) {
        b.x = 1200; this.p2.hp--; this.sound?.collect?.();
      }
    }
    this.reportScore((3 - this.p2.hp) * 350);
    if (this.p2.hp <= 0) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.strokeStyle = '#334155'; ctx.beginPath(); ctx.moveTo(480, 0); ctx.lineTo(480, this.H); ctx.stroke();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.p1.x, this.p1.y, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(this.p2.x, this.p2.y, 18, 0, Math.PI * 2); ctx.fill();
    for (const b of this.balls) if (b.x < 980) { ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(b.x, b.y, 9, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`NEON DODGEBALL (LOCAL 2P/AI) • P1 HP:${this.p1.hp} • P2/BOT HP:${this.p2.hp} • SPACE: THROW`, 20, 30);
  }
}
export default NeonDodgeballClub;
