import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class CorsairArmadaTactics extends BaseCanvas2DGame {
  getControls() {
    return 'W/S: Sail Speed • A/D: Turn Helm • Space: Fire Broadside Cannons • Sink 3 Enemy Galleons • P: Pause';
  }
  setupWorld() {
    this.sx = 200; this.sy = 270; this.ang = 0;
    this.ships = [{ x: 640, y: 160, hp: 2 }, { x: 700, y: 280, hp: 2 }, { x: 640, y: 400, hp: 2 }];
    this.sunk = 0; this.cd = 0;
  }
  update(dt) {
    const turn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const thr = (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0) - (this.input.anyDown(['KeyS', 'ArrowDown']) ? 0.5 : 0);
    this.ang += turn * 2.4 * dt;
    this.sx = Math.max(40, Math.min(this.W - 40, this.sx + Math.cos(this.ang) * (90 + thr * 120) * dt));
    this.sy = Math.max(60, Math.min(this.H - 40, this.sy + Math.sin(this.ang) * (90 + thr * 120) * dt));
    if (this.cd > 0) this.cd -= dt;
    if (this.input.consumePress('Space') && this.cd <= 0) {
      this.cd = 0.25;
      const target = this.ships.find(s => s.hp > 0 && Math.hypot(s.x - this.sx, s.y - this.sy) < 340);
      if (target) {
        target.hp--; this.sound?.score?.();
        if (target.hp <= 0) { this.sunk++; this.sound?.collect?.(); }
      }
    }
    this.reportScore(this.sunk * 300);
    if (this.sunk >= 3) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#0c4a6e'; ctx.fillRect(0, 0, this.W, this.H);
    for (const s of this.ships) {
      if (s.hp <= 0) continue;
      ctx.fillStyle = '#ef4444'; ctx.fillRect(s.x - 22, s.y - 12, 44, 24);
    }
    ctx.save(); ctx.translate(this.sx, this.sy); ctx.rotate(this.ang);
    ctx.fillStyle = '#facc15'; ctx.fillRect(-20, -10, 40, 20);
    ctx.restore();
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`CORSAIR ARMADA • SUNK: ${this.sunk}/3 • WASD: SAIL • SPACE: BROADSIDE`, 20, 30);
  }
}
export default CorsairArmadaTactics;
