import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class CorsairArmadaTactics extends BaseCanvas2DGame {
  getControls() {
    return 'W/S: Sail Speed • A/D: Turn Helm • Space: Fire Broadside Cannons • Sink 3 Enemy Galleons • P: Pause';
  }
  setupWorld() {
    this.sx = 200; this.sy = 270; this.ang = 0;
    this.ships = [{ x: 640, y: 160, hp: 2 }, { x: 700, y: 280, hp: 2 }, { x: 640, y: 400, hp: 2 }];
    this.sunk = 0; this.cd = 0; this.animT = 0;
  }
  update(dt) {
    this.animT += dt;
    const turn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const thr = (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0) - (this.input.anyDown(['KeyS', 'ArrowDown']) ? 0.5 : 0);
    this.ang += turn * 2.4 * dt;
    this.sx = Math.max(40, Math.min(this.W - 40, this.sx + Math.cos(this.ang) * (90 + thr * 120) * dt));
    this.sy = Math.max(60, Math.min(this.H - 40, this.sy + Math.sin(this.ang) * (90 + thr * 120) * dt));
    this.fx.trail(this.sx - Math.cos(this.ang) * 20, this.sy - Math.sin(this.ang) * 20, { color: 'rgba(224, 242, 254, 0.35)', size: 7, life: 0.25 });

    if (this.cd > 0) this.cd -= dt;
    if (this.input.consumePress('Space') && this.cd <= 0) {
      this.cd = 0.25;
      const target = this.ships.find(s => s.hp > 0 && Math.hypot(s.x - this.sx, s.y - this.sy) < 340);
      if (target) {
        target.hp--; this.sound?.score?.();
        this.fx.burst(target.x, target.y, { count: 14, colors: ['#f97316', '#facc15', '#ffffff'], speed: 150 });
        if (target.hp <= 0) {
          this.sunk++; this.sound?.collect?.();
          this.fx.floatText(target.x, target.y - 24, 'SUNK +300!', '#4ade80', 17);
        }
      }
    }
    this.reportScore(this.sunk * 300);
    if (this.sunk >= 3) this.finishStage(3);
  }
  _drawGalleon(ctx, x, y, ang, hullTop, hullBot, sailCol) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    drawBevelBlock(ctx, -22, -12, 44, 24, hullTop, hullBot, 10, '#f8fafc');
    drawBevelBlock(ctx, -6, -15, 14, 30, sailCol, '#cbd5e1', 4);
    ctx.restore();
  }
  draw(ctx) {
    drawSky(ctx, this.W, this.H, '#075985', '#0c4a6e', '#0369a1', { time: this.animT });
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.2)'; ctx.lineWidth = 2;
    for (let y = 90; y < this.H; y += 75) {
      ctx.beginPath(); ctx.moveTo(40, y + Math.sin(this.animT * 2 + y) * 5); ctx.lineTo(this.W - 40, y + Math.cos(this.animT * 2 + y) * 5); ctx.stroke();
    }

    for (const s of this.ships) {
      if (s.hp <= 0) continue;
      this._drawGalleon(ctx, s.x, s.y, Math.PI, '#ef4444', '#7f1d1d', '#f1f5f9');
    }
    this._drawGalleon(ctx, this.sx, this.sy, this.ang, '#facc15', '#a16207', '#ffffff');

    drawGlassHud(ctx, this.W, 'CORSAIR ARMADA', [
      { label: 'GALLEONS SUNK', value: `${this.sunk}/3`, color: '#4ade80' }
    ], 'WASD: SAIL • SPACE: BROADSIDE');
  }
}
export default CorsairArmadaTactics;
