import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class PogoBot extends BaseCanvas2DGame {
  getControls() {
    return 'A/D or Left/Right: Air-Tilt Pogo Bot • Space: Super Spring Boost • Collect Batteries & Reach Pad • P: Pause';
  }
  setupWorld() {
    this.bx = 90; this.by = 340; this.vx = 0; this.vy = 0; this.tilt = 0;
    this.boost = false; this.cells = 0;
    this.platforms = [
      { x: 40, y: 420, w: 140 },
      { x: 240, y: 380, w: 120 },
      { x: 420, y: 330, w: 120 },
      { x: 600, y: 280, w: 120 },
      { x: 780, y: 240, w: 140 }
    ];
    this.batteries = [
      { x: 300, y: 320, got: false },
      { x: 480, y: 270, got: false },
      { x: 660, y: 220, got: false }
    ];
  }
  update(dt) {
    const dir = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.tilt = dir * 0.35;
    this.vx += dir * 480 * dt;
    this.vx *= Math.pow(0.4, dt);
    if (this.input.consumePress('Space')) this.boost = true;

    const prevY = this.by;
    this.bx = Math.max(20, Math.min(this.W - 20, this.bx + this.vx * dt));
    this.vy += 980 * dt;
    this.by += this.vy * dt;

    for (const p of this.platforms) {
      if (this.bx > p.x && this.bx < p.x + p.w && prevY <= p.y && this.by >= p.y && this.vy >= 0) {
        this.by = p.y;
        const sup = this.boost;
        this.vy = sup ? -540 : -430;
        this.boost = false;
        this.fx.burst(this.bx, p.y, { count: sup ? 14 : 6, colors: sup ? ['#facc15', '#38bdf8'] : ['#94a3b8'], speed: 120 });
        this.sound?.jump?.();
        break;
      }
    }
    for (const bat of this.batteries) {
      if (!bat.got && Math.hypot(bat.x - this.bx, bat.y - (this.by - 20)) < 26) {
        bat.got = true; this.cells++; this.sound?.collect?.();
        this.fx.burst(bat.x, bat.y, { count: 14, colors: ['#facc15', '#ffffff'], speed: 140 });
        this.fx.floatText(bat.x, bat.y - 20, '+150 CELL!', '#facc15', 15);
      }
    }
    if (this.by > this.H + 30) {
      this.sound?.hit?.();
      this.bx = 90; this.by = 340; this.vx = 0; this.vy = 0;
    }
    this.reportScore(Math.round(this.bx) + this.cells * 150);
    if (this.bx >= 820 && this.by <= 260) this.finishStage(this.cells >= 2 ? 3 : 2);
  }
  draw(ctx) {
    // High-Tech Foundry Workshop Grid
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, this.W, this.H);
    drawNeonGrid(ctx, this.W, this.H, 60, 'rgba(56, 189, 248, 0.14)', 0);

    for (const p of this.platforms) drawBevelBlock(ctx, p.x, p.y, p.w, 18, '#64748b', '#1e293b', 4, '#38bdf8');
    drawBevelBlock(ctx, 830, 186, 44, 54, '#4ade80', '#15803d', 8, '#bbf7d0');
    for (const bat of this.batteries) {
      if (bat.got) continue;
      drawBevelBlock(ctx, bat.x - 9, bat.y - 11, 18, 22, '#facc15', '#b45309', 4, '#fef08a');
    }

    // Spring-Loaded Pogo Bot
    ctx.save();
    ctx.translate(this.bx, this.by - 18);
    ctx.rotate(this.tilt);
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-4, 6); ctx.lineTo(4, 12); ctx.lineTo(0, 18); ctx.stroke();
    drawBevelBlock(ctx, -13, -24, 26, 24, '#38bdf8', '#0284c7', 6, this.boost ? '#facc15' : '#bae6fd');
    ctx.fillStyle = '#fef08a'; ctx.fillRect(0, -18, 8, 5);
    ctx.restore();

    drawGlassHud(ctx, this.W, 'POGO BOT', [
      { label: 'CELLS', value: `${this.cells}/3`, color: '#facc15' },
      { label: 'GOAL', value: `${Math.round(this.bx)}/820`, color: '#38bdf8' }
    ], 'SPACE: SUPER SPRING');
  }
}
export default PogoBot;
