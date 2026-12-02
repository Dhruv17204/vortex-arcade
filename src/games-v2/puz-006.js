import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class TectonicShift extends BaseCanvas2DGame {
  getControls() {
    return 'WASD / Arrows: Slide Plate Into Lava Gap • Align Totems 1-2-3 on Top Row • Z: Undo • H: Hint • P: Pause';
  }

  setupWorld() {
    // 3x3 grid; 0 is lava gap; totems 1,2,3 need to be at indices 0,1,2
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
      return false;
    }
    this.history.push({ grid: [...this.grid], movesLeft: this.movesLeft });
    const tIdx = tr * 3 + tc;
    this.grid[gapIdx] = this.grid[tIdx];
    this.grid[tIdx] = 0;
    this.movesLeft--;
    if (this.sound?.click) this.sound.click();

    const aligned = (this.grid[0] === 1 ? 1 : 0) + (this.grid[1] === 2 ? 1 : 0) + (this.grid[2] === 3 ? 1 : 0);
    this.reportScore(aligned * 300);

    if (aligned === 3) {
      this.reportScore(1200 + this.movesLeft * 60);
      this.finishStage(this.movesLeft >= 6 ? 3 : 2);
    } else if (this.movesLeft <= 0) {
      this.failGame();
    }
    return true;
  }

  update(_dt) {
    // Pressing D slides tile from left into gap; A from right; S from top; W from bottom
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
    ctx.fillStyle = '#0c192c';
    ctx.fillRect(0, 0, this.W, this.H);

    const ox = 315;
    const oy = 110;
    const size = 104;
    for (let i = 0; i < 9; i++) {
      const r = Math.floor(i / 3);
      const c = i % 3;
      const val = this.grid[i];
      const x = ox + c * (size + 8);
      const y = oy + r * (size + 8);
      if (val === 0) {
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(x, y, size, size);
      } else {
        const isTotem = val <= 3;
        ctx.fillStyle = isTotem ? (this.grid[val - 1] === val ? '#22c55e' : '#38bdf8') : '#475569';
        ctx.fillRect(x, y, size, size);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 26px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(isTotem ? `T${val}` : `${val}`, x + size / 2, y + size / 2 + 9);
      }
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText(`TECTONIC SHIFT • MOVES LEFT: ${this.movesLeft}`, 30, 38);
    ctx.fillStyle = '#fde047';
    ctx.fillText(this.msg, 30, 485);
  }
}

export default TectonicShift;
