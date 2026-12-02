import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class CatapultSiege extends BaseCanvas2DGame {
  getControls() {
    return 'W/S: Adjust Launch Power • Space: Fire Boulder • Smash 3 Castle Towers • P: Pause';
  }
  setupWorld() {
    this.power = 65; this.boulder = null; this.hits = 0;
    this.towers = [{ x: 640, dead: false }, { x: 740, dead: false }, { x: 840, dead: false }];
  }
  update(dt) {
    if (this.input.anyDown(['KeyW', 'ArrowUp'])) this.power = Math.min(100, this.power + 35 * dt);
    if (this.input.anyDown(['KeyS', 'ArrowDown'])) this.power = Math.max(30, this.power - 35 * dt);
    if (this.input.consumePress('Space') && !this.boulder) {
      const spd = 280 + this.power * 4.5;
      this.boulder = { x: 140, y: 390, vx: spd * 0.72, vy: -spd * 0.68 };
      this.sound?.jump?.();
    }
    if (this.boulder) {
      this.boulder.x += this.boulder.vx * dt;
      this.boulder.vy += 520 * dt;
      this.boulder.y += this.boulder.vy * dt;
      for (const t of this.towers) {
        if (!t.dead && Math.abs(this.boulder.x - t.x) < 35 && this.boulder.y > 260) {
          t.dead = true; this.hits++; this.boulder = null; this.sound?.collect?.(); break;
        }
      }
      if (this.boulder && (this.boulder.y > 430 || this.boulder.x > this.W)) this.boulder = null;
    }
    this.reportScore(this.hits * 300);
    if (this.hits >= 3) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#334155'; ctx.fillRect(0, 420, this.W, 120);
    ctx.fillStyle = '#b45309'; ctx.fillRect(110, 380, 60, 40);
    for (const t of this.towers) {
      if (t.dead) continue;
      ctx.fillStyle = '#94a3b8'; ctx.fillRect(t.x - 20, 290, 40, 130);
    }
    if (this.boulder) { ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(this.boulder.x, this.boulder.y, 12, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`CATAPULT SIEGE • TOWERS: ${this.hits}/3 • POWER: ${Math.round(this.power)}% (W/S) • SPACE: FIRE`, 20, 30);
  }
}
export default CatapultSiege;
