import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawOrb, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class BubbleReefShooter extends BaseCanvas2DGame {
  getControls() {
    return 'A/D or Left/Right: Aim Cannon • Space: Fire Bubble • Pop 6 Reef Bubbles • P: Pause';
  }
  setupWorld() {
    this.ang = -Math.PI / 2; this.shots = []; this.popped = 0; this.t = 0;
    this.bubbles = Array.from({ length: 6 }, (_, i) => ({ x: 230 + i * 100, y: 120, dead: false }));
  }
  update(dt) {
    this.t += dt;
    const dir = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.ang = Math.max(-2.6, Math.min(-0.5, this.ang + dir * 1.8 * dt));
    if (this.input.consumePress('Space')) {
      this.shots.push({ x: 480, y: 460, vx: Math.cos(this.ang) * 460, vy: Math.sin(this.ang) * 460 });
      this.sound?.jump?.();
      this.fx.burst(480 + Math.cos(this.ang) * 44, 460 + Math.sin(this.ang) * 44, { count: 8, colors: ['#38bdf8', '#facc15'], speed: 95 });
    }
    for (const s of this.shots) {
      if (s.y < -20) continue;
      s.x += s.vx * dt; s.y += s.vy * dt;
      this.fx.trail(s.x, s.y, { color: '#facc15', size: 5, life: 0.18 });
      for (const b of this.bubbles) {
        if (!b.dead && Math.hypot(b.x - s.x, b.y - s.y) < 34) {
          b.dead = true; s.y = -999; this.popped++; this.sound?.collect?.();
          this.fx.burst(b.x, b.y, { count: 22, colors: ['#38bdf8', '#e0f2fe', '#facc15'], speed: 165 });
          this.fx.ring(b.x, b.y, { color: '#38bdf8', maxRadius: 48, life: 0.3 });
          break;
        }
      }
    }
    this.reportScore(this.popped * 200);
    if (this.popped >= 6) this.finishStage(3);
  }
  draw(ctx) {
    drawSky(ctx, this.W, this.H, '#042f2e', '#0f766e', '#115e59', { time: this.t, clouds: 4 });
    // Sunbeams underwater
    ctx.fillStyle = 'rgba(153,246,228,0.08)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(140 + i * 210, 0); ctx.lineTo(220 + i * 210, 0); ctx.lineTo(310 + i * 210, this.H); ctx.lineTo(170 + i * 210, this.H); ctx.closePath(); ctx.fill();
    }
    // Reef coral silhouette base
    drawBevelBlock(ctx, 0, 468, this.W, 72, '#134e4a', '#042f2e', 0);
    for (const b of this.bubbles) {
      if (b.dead) continue;
      drawOrb(ctx, b.x, b.y + Math.sin(this.t * 3 + b.x) * 4, 25, '#e0f2fe', '#38bdf8', '#0284c7');
    }
    for (const s of this.shots) if (s.y > 0) drawOrb(ctx, s.x, s.y, 13, '#fef08a', '#facc15', '#ca8a04');
    // Aim dotted laser & coral pearl cannon
    ctx.strokeStyle = 'rgba(250,204,21,0.45)'; ctx.lineWidth = 2; ctx.setLineDash([6, 8]);
    ctx.beginPath(); ctx.moveTo(480, 460); ctx.lineTo(480 + Math.cos(this.ang) * 260, 460 + Math.sin(this.ang) * 260); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(480, 460); ctx.lineTo(480 + Math.cos(this.ang) * 56, 460 + Math.sin(this.ang) * 56); ctx.stroke();
    drawOrb(ctx, 480, 468, 22, '#fde68a', '#d97706', '#78350f');
    drawGlassHud(ctx, this.W, 'BUBBLE REEF SHOOTER', [
      { label: 'POPPED', value: `${this.popped}/6`, color: '#38bdf8' }
    ], 'A/D: AIM • SPACE: SHOOT');
  }
}
export default BubbleReefShooter;
