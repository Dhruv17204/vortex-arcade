import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class TankRicochet2P extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • P1: WASD + Space (Fire) • P2: Arrows (or AI Bot) • 3 Hits to Win • P: Pause';
  }
  setupWorld() {
    this.p1 = { x: 160, y: 270, ang: 0 };
    this.p2 = { x: 800, y: 270, hp: 3, dir: 1 };
    this.shots = [];
  }
  update(dt) {
    const mx = (this.input.anyDown(['KeyD']) ? 1 : 0) - (this.input.anyDown(['KeyA']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS']) ? 1 : 0) - (this.input.anyDown(['KeyW']) ? 1 : 0);
    this.p1.x = Math.max(40, Math.min(440, this.p1.x + mx * 200 * dt));
    this.p1.y = Math.max(60, Math.min(480, this.p1.y + my * 200 * dt));
    this.p2.y += this.p2.dir * 120 * dt;
    if (this.p2.y < 90 || this.p2.y > 450) this.p2.dir *= -1;

    if (this.input.consumePress('Space')) {
      this.shots.push({ x: this.p1.x + 22, y: this.p1.y, vx: 460, vy: 80 });
      this.sound?.jump?.();
    }
    for (const s of this.shots) {
      if (s.x > 1000) continue;
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.y < 50 || s.y > 500) s.vy *= -1;
      if (Math.hypot(s.x - this.p2.x, s.y - this.p2.y) < 28) {
        s.x = 1200; this.p2.hp--; this.sound?.collect?.();
      }
    }
    this.reportScore((3 - this.p2.hp) * 350);
    if (this.p2.hp <= 0) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(this.p1.x - 18, this.p1.y - 14, 36, 28);
    ctx.fillStyle = '#ef4444'; ctx.fillRect(this.p2.x - 18, this.p2.y - 14, 36, 28);
    for (const s of this.shots) if (s.x < 980) { ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(s.x, s.y, 7, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`TANK RICOCHET 2P (LOCAL 2P/AI) • P2/BOT HP: ${this.p2.hp}/3 • SPACE: FIRE`, 20, 30);
  }
}
export default TankRicochet2P;
