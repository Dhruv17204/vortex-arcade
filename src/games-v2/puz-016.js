import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class TileSlide15X extends BaseCanvas2DGame {
  getControls() {
    return 'WASD / Arrows: Slide Tile Into Walnut Gap • Order Tiles 1-15 • Z: Undo • H: Hint • P: Pause';
  }

  setupWorld() {
    this.time = 0;
    this.grid = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 0, 12, 13, 14, 11, 15];
    this.moves = 0;
    this.par = 6;
    this.history = [];
    this.msg = 'Slide tiles 1–15 into ascending order!';
  }

  slideFrom(dr, dc) {
    const gap = this.grid.indexOf(0);
    const gr = Math.floor(gap / 4);
    const gc = gap % 4;
    const tr = gr + dr;
    const tc = gc + dc;
    if (tr < 0 || tr > 3 || tc < 0 || tc > 3) {
      this.msg = 'Invalid slide: Walnut frame edge!';
      this.fx.shake(4, 0.12);
      return false;
    }
    this.history.push({ grid: [...this.grid], moves: this.moves });
    const t = tr * 4 + tc;
    this.grid[gap] = this.grid[t];
    this.grid[t] = 0;
    this.moves++;
    this.fx.burst(310 + gc * 88 + 41, 96 + gr * 88 + 41, { count: 10, colors: ['#fde68a', '#4ade80'], speed: 120 });
    if (this.sound?.click) this.sound.click();

    const solved = this.grid.slice(0, 15).every((v, i) => v === i + 1) && this.grid[15] === 0;
    if (solved) {
      this.fx.burst(480, 260, { count: 32, colors: ['#4ade80', '#facc15', '#fff'], speed: 230 });
      this.reportScore(Math.max(400, 1400 - this.moves * 80));
      this.finishStage(this.moves <= this.par ? 3 : 2);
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
      const p = this.history.pop();
      this.grid = p.grid;
      this.moves = p.moves;
    }
    if (this.input.consumePress('KeyH')) {
      this.msg = 'HINT: Slide Up (W) to place 11, then Left (A) to place 15!';
    }
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#292018'); bg.addColorStop(1, '#140f0b');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

    const ox = 310;
    const oy = 92;
    const size = 82;
    drawBevelBlock(ctx, ox - 16, oy - 16, 4 * 88 + 26, 4 * 88 + 26, '#78350f', '#451a03', 16, '#d97706');

    for (let i = 0; i < 16; i++) {
      const r = Math.floor(i / 4);
      const c = i % 4;
      const v = this.grid[i];
      const x = ox + c * (size + 6);
      const y = oy + r * (size + 6);
      if (v === 0) {
        ctx.fillStyle = '#1c140e';
        ctx.beginPath(); ctx.roundRect(x, y, size, size, 10); ctx.fill();
      } else {
        const correct = v === i + 1;
        drawBevelBlock(ctx, x, y, size, size, correct ? '#4ade80' : '#fef3c7', correct ? '#15803d' : '#d6b88c', 10, correct ? '#bbf7d0' : '#fff');
        ctx.fillStyle = correct ? '#052e16' : '#451a03';
        ctx.font = '800 26px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(v), x + size / 2, y + size / 2 + 9);
      }
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#fde047'; ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText(this.msg, 30, 505);

    drawGlassHud(ctx, w, 'Tile Slide 15X', [
      { text: `Moves: ${this.moves} (Par ${this.par})`, color: '#facc15' },
    ], '[WASD] Slide Tile Into Walnut Gap • [Z] Undo');
  }
}

export default TileSlide15X;
