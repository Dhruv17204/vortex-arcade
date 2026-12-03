import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class TankRicochet2P extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • P1: WASD + Space (Fire) • P2: Arrows (or AI Bot) • 3 Hits to Win • P: Pause';
  }
  setupWorld() {
    this.p1 = { x: 160, y: 270, ang: 0 };
    this.p2 = { x: 800, y: 270, hp: 3, dir: 1 };
    this.shots = []; this.t = 0;
  }
  update(dt) {
    this.t += dt;
    const mx = (this.input.anyDown(['KeyD']) ? 1 : 0) - (this.input.anyDown(['KeyA']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS']) ? 1 : 0) - (this.input.anyDown(['KeyW']) ? 1 : 0);
    this.p1.x = Math.max(40, Math.min(440, this.p1.x + mx * 200 * dt));
    this.p1.y = Math.max(60, Math.min(480, this.p1.y + my * 200 * dt));
    this.p2.y += this.p2.dir * 120 * dt;
    if (this.p2.y < 90 || this.p2.y > 450) this.p2.dir *= -1;

    if (this.input.consumePress('Space')) {
      this.shots.push({ x: this.p1.x + 22, y: this.p1.y, vx: 460, vy: 80 });
      this.sound?.jump?.();
      this.fx.burst(this.p1.x + 26, this.p1.y, { count: 10, colors: ['#facc15', '#f97316'], speed: 120 });
    }
    for (const s of this.shots) {
      if (s.x > 1000) continue;
      s.x += s.vx * dt; s.y += s.vy * dt;
      this.fx.trail(s.x, s.y, { color: '#facc15', size: 5, life: 0.2 });
      if (s.y < 50 || s.y > 500) {
        s.vy *= -1;
        this.fx.burst(s.x, s.y, { count: 6, colors: ['#38bdf8', '#ffffff'], speed: 80 });
      }
      if (Math.hypot(s.x - this.p2.x, s.y - this.p2.y) < 28) {
        s.x = 1200; this.p2.hp--; this.sound?.collect?.();
        this.fx.burst(this.p2.x, this.p2.y, { count: 22, colors: ['#ef4444', '#facc15', '#ffffff'], speed: 170 });
        this.fx.shake(6, 0.2);
      }
    }
    this.reportScore((3 - this.p2.hp) * 350);
    if (this.p2.hp <= 0) this.finishStage(3);
  }
  draw(ctx) {
    drawNeonGrid(ctx, this.W, this.H, 92, 'rgba(56,189,248,0.16)', this.t * 14);
    // Ricochet armor walls top & bottom
    drawBevelBlock(ctx, 20, 38, this.W - 40, 14, '#475569', '#1e293b', 4, '#38bdf8');
    drawBevelBlock(ctx, 20, 498, this.W - 40, 14, '#475569', '#1e293b', 4, '#38bdf8');
    // Armored tanks with treads, hull & cannon barrel
    const drawTank = (x, y, hi, mid, barrelDir) => {
      drawBevelBlock(ctx, x - 20, y - 19, 40, 8, '#1e293b', '#0f172a', 2);
      drawBevelBlock(ctx, x - 20, y + 11, 40, 8, '#1e293b', '#0f172a', 2);
      drawBevelBlock(ctx, x - 18, y - 14, 36, 28, hi, mid, 5);
      drawBevelBlock(ctx, x + (barrelDir > 0 ? 4 : -30), y - 3, 26, 6, '#e2e8f0', '#94a3b8', 2);
      drawOrb(ctx, x, y, 9, '#f8fafc', mid, '#0f172a');
    };
    drawTank(this.p1.x, this.p1.y, '#38bdf8', '#0284c7', 1);
    drawTank(this.p2.x, this.p2.y, '#ef4444', '#991b1b', -1);
    for (const s of this.shots) if (s.x < 980) drawOrb(ctx, s.x, s.y, 7.5, '#fef08a', '#facc15', '#ca8a04');
    drawGlassHud(ctx, this.W, 'TANK RICOCHET 2P', [
      { label: 'P2/BOT HP', value: `${this.p2.hp}/3`, color: '#ef4444' }
    ], 'WASD: DRIVE • SPACE: FIRE');
  }
}
export default TankRicochet2P;
