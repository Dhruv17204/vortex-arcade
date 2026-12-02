import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class KartTagArena extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • P1: WASD + Space (Boost) • P2: Arrows (or AI Bot) • Tag Rival 3x • P: Pause';
  }
  setupWorld() {
    this.p1 = { x: 200, y: 270 }; this.p2 = { x: 700, y: 270, dir: 1 };
    this.tags = 0; this.cd = 0;
  }
  update(dt) {
    if (this.cd > 0) this.cd -= dt;
    const mx = (this.input.anyDown(['KeyD']) ? 1 : 0) - (this.input.anyDown(['KeyA']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS']) ? 1 : 0) - (this.input.anyDown(['KeyW']) ? 1 : 0);
    const spd = this.input.anyDown(['Space']) ? 380 : 260;
    this.p1.x = Math.max(40, Math.min(this.W - 40, this.p1.x + mx * spd * dt));
    this.p1.y = Math.max(60, Math.min(this.H - 40, this.p1.y + my * spd * dt));
    this.p2.y += this.p2.dir * 160 * dt;
    if (this.p2.y < 80 || this.p2.y > 460) this.p2.dir *= -1;
    if (this.cd <= 0 && Math.hypot(this.p1.x - this.p2.x, this.p1.y - this.p2.y) < 38) {
      this.tags++; this.cd = 0.8; this.p2.x = 760 - this.tags * 140; this.sound?.collect?.();
    }
    this.reportScore(this.tags * 350);
    if (this.tags >= 3) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(this.p1.x - 16, this.p1.y - 12, 32, 24);
    ctx.fillStyle = '#f43f5e'; ctx.fillRect(this.p2.x - 16, this.p2.y - 12, 32, 24);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`KART TAG ARENA (LOCAL 2P/AI) • TAGS: ${this.tags}/3 • SPACE: BOOST`, 20, 30);
  }
}
export default KartTagArena;
