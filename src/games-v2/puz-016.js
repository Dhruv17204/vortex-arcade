import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class TileSlide15X extends BaseCanvas2DGame {
  getControls() {
    return 'WASD / Arrows: Slide Tile Into Walnut Gap • Order Tiles 1-15 • Z: Undo • H: Hint • P: Pause';
  }

  setupWorld() {
    // 4x4 tray; 0 = gap; 3 moves from solved: [1..10, 0, 12, 13, 14, 11, 15]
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
      return false;
    }
    this.history.push({ grid: [...this.grid], moves: this.moves });
    const t = tr * 4 + tc;
    this.grid[gap] = this.grid[t];
    this.grid[t] = 0;
    this.moves++;
    if (this.sound?.click) this.sound.click();

    const solved = this.grid.slice(0, 15).every((v, i) => v === i + 1) && this.grid[15] === 0;
    if (solved) {
      this.reportScore(Math.max(400, 1400 - this.moves * 80));
      this.finishStage(this.moves <= this.par ? 3 : 2);
    }
    return true;
  }

  update(_dt) {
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
    ctx.fillStyle = '#292018';
    ctx.fillRect(0, 0, this.W, this.H);

    const ox = 310;
    const oy = 90;
    const size = 82;
    for (let i = 0; i < 16; i++) {
      const r = Math.floor(i / 4);
      const c = i % 4;
      const v = this.grid[i];
      const x = ox + c * (size + 6);
      const y = oy + r * (size + 6);
      if (v === 0) {
        ctx.fillStyle = '#1c1917';
        ctx.fillRect(x, y, size, size);
      } else {
        ctx.fillStyle = v === i + 1 ? '#22c55e' : '#64748b';
        ctx.fillRect(x, y, size, size);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 24px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(v), x + size / 2, y + size / 2 + 8);
      }
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText(`TILE SLIDE 15X • MOVES: ${this.moves} (PAR ${this.par})`, 30, 38);
    ctx.fillStyle = '#fde047';
    ctx.fillText(this.msg, 30, 505);
  }
}

export default TileSlide15X;
