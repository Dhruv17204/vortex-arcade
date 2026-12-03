import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawOrb, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class NeonDodgeballClub extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • P1: WASD + Space (Throw) • P2: Arrows (or AI Bot) • 3 Hits to Win • P: Pause';
  }
  setupWorld() {
    this.p1 = { x: 180, y: 270, hp: 3 };
    this.p2 = { x: 780, y: 270, hp: 3, dir: 1 };
    this.balls = []; this.t = 0;
  }
  update(dt) {
    this.t += dt;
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
      this.fx.burst(this.p1.x + 20, this.p1.y, { count: 8, colors: ['#facc15', '#38bdf8'], speed: 95 });
    }
    for (const b of this.balls) {
      if (b.x > 1000) continue;
      b.x += b.vx * dt;
      this.fx.trail(b.x, b.y, { color: '#facc15', size: 6, life: 0.2 });
      if (Math.hypot(b.x - this.p2.x, b.y - this.p2.y) < 26) {
        b.x = 1200; this.p2.hp--; this.sound?.collect?.();
        this.fx.burst(this.p2.x, this.p2.y, { count: 22, colors: ['#facc15', '#f43f5e', '#ffffff'], speed: 170 });
        this.fx.ring(this.p2.x, this.p2.y, { color: '#f43f5e', maxRadius: 48, life: 0.3 });
        this.fx.floatText(this.p2.x, this.p2.y - 32, 'SMASH!', '#facc15', 15);
      }
    }
    this.reportScore((3 - this.p2.hp) * 350);
    if (this.p2.hp <= 0) this.finishStage(3);
  }
  draw(ctx) {
    drawNeonGrid(ctx, this.W, this.H, 92, 'rgba(244,63,94,0.16)', this.t * 20);
    // Gym court boundaries & center circle
    ctx.strokeStyle = 'rgba(248,250,252,0.28)'; ctx.lineWidth = 3;
    ctx.strokeRect(36, 58, this.W - 72, this.H - 86);
    ctx.beginPath(); ctx.moveTo(480, 58); ctx.lineTo(480, this.H - 28); ctx.stroke();
    ctx.beginPath(); ctx.arc(480, 285, 62, 0, Math.PI * 2); ctx.stroke();
    drawCharacterSprite(ctx, this.p1.x, this.p1.y + 18, { scale: 1.05, bodyCol: '#0284c7', trimCol: '#7dd3fc', skinCol: '#fde68a', facing: 1, walkPhase: this.t * 8, hat: 'cap' });
    drawCharacterSprite(ctx, this.p2.x, this.p2.y + 18, { scale: 1.05, bodyCol: '#e11d48', trimCol: '#fda4af', skinCol: '#fde68a', facing: -1, walkPhase: this.t * 8, hat: 'cap' });
    for (const b of this.balls) if (b.x < 980) drawOrb(ctx, b.x, b.y, 10, '#fef08a', '#facc15', '#b45309');
    drawGlassHud(ctx, this.W, 'NEON DODGEBALL (2P/AI)', [
      { label: 'P1 HP', value: `${this.p1.hp}/3`, color: '#38bdf8' },
      { label: 'P2/BOT HP', value: `${this.p2.hp}/3`, color: '#f43f5e' }
    ], 'WASD: MOVE • SPACE: THROW');
  }
}
export default NeonDodgeballClub;
