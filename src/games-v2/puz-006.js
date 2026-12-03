import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class TectonicShift extends BaseCanvas2DGame {
  getControls() {
    return 'WASD / Arrows: Slide Plate Into Lava Gap • Align Totems 1-2-3 on Top Row • Z: Undo • H: Hint • P: Pause';
  }

  setupWorld() {
    this.time = 0;
    this.grid = [1, 3, 0, 4, 2, 5, 6, 7, 8];
    this.movesLeft = 14;
    this.history = [];
    this.msg = 'Slide basalt plates so Totems [1, 2, 3] align across the top row!';
  }

  slideFrom(dr, dc) {
    const gapIdx = this.grid.indexOf(0);
    const gr = Math.floor(gapIdx / 3);
    const gc = gapIdx % 3;
    const tr = gr + dr;
    const tc = gc + dc;
    if (tr < 0 || tr > 2 || tc < 0 || tc > 2) {
      this.msg = 'Invalid slide: Edge of tectonic shelf!';
      this.fx.shake(4, 0.12);
      return false;
    }
    this.history.push({ grid: [...this.grid], movesLeft: this.movesLeft });
    const tIdx = tr * 3 + tc;
    this.grid[gapIdx] = this.grid[tIdx];
    this.grid[tIdx] = 0;
    this.movesLeft--;
    const gx = 315 + gc * 112 + 52;
    const gy = 110 + gr * 112 + 52;
    this.fx.burst(gx, gy, { count: 12, colors: ['#f97316', '#facc15', '#38bdf8'], speed: 130 });
    if (this.sound?.click) this.sound.click();

    const aligned = (this.grid[0] === 1 ? 1 : 0) + (this.grid[1] === 2 ? 1 : 0) + (this.grid[2] === 3 ? 1 : 0);
    this.reportScore(aligned * 300);

    if (aligned === 3) {
      this.fx.burst(480, 160, { count: 30, colors: ['#4ade80', '#facc15', '#fff'], speed: 220 });
      this.reportScore(1200 + this.movesLeft * 60);
      this.finishStage(this.movesLeft >= 6 ? 3 : 2);
    } else if (this.movesLeft <= 0) {
      this.failGame();
    }
    return true;
  }

  update(dt) {
    this.time += dt;
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.slideFrom(0, -1);
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.slideFrom(0, 1);
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) this.slideFrom(-1, 0);
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) this.slideFrom(1, 0);
    if (this.input.consumePress('KeyZ') && this.history.length > 0) {
      const prev = this.history.pop();
      this.grid = prev.grid;
      this.movesLeft = prev.movesLeft;
    }
    if (this.input.consumePress('KeyH')) {
      this.msg = 'HINT: Slide Up (W) to bring Totem 2 up, then Left (A) & Down (S) to place 1-2-3!';
    }
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    drawSky(ctx, w, h, '#090d16', '#1e1b4b', '#7c2d12', { time: this.time, stars: 20 });

    const ox = 315;
    const oy = 110;
    const size = 104;
    drawBevelBlock(ctx, ox - 16, oy - 16, 356, 356, '#27272a', '#090d16', 14, '#f97316');

    for (let i = 0; i < 9; i++) {
      const r = Math.floor(i / 3);
      const c = i % 3;
      const val = this.grid[i];
      const x = ox + c * (size + 8);
      const y = oy + r * (size + 8);
      if (val === 0) {
        drawBevelBlock(ctx, x, y, size, size, '#f97316', '#9a3412', 10, '#fde047');
      } else {
        const isTotem = val <= 3;
        const ok = isTotem && this.grid[val - 1] === val;
        const top = isTotem ? (ok ? '#22c55e' : '#38bdf8') : '#64748b';
        const bot = isTotem ? (ok ? '#15803d' : '#0369a1') : '#334155';
        drawBevelBlock(ctx, x, y, size, size, top, bot, 10, isTotem ? '#fef08a' : '#94a3b8');
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 28px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(isTotem ? `T${val}` : `${val}`, x + size / 2, y + size / 2 + 10);
      }
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fde047'; ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText(this.msg, 30, 505);

    drawGlassHud(ctx, w, 'Tectonic Shift', [
      { text: `Moves Left: ${this.movesLeft}`, color: '#facc15' },
    ], '[WASD] Slide Basalt Into Magma Gap • [Z] Undo');
  }
}

export default TectonicShift;
