import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class SumokuGrid extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Move Cell • 1-9: Place Unique Digit • Backspace/0: Clear • Hit Row & Col Target Sums! • H: Hint • P: Pause';
  }

  setupWorld() {
    // 3x3 magic-style sumoku: solution [[8,1,6],[3,5,7],[4,9,2]], all rows/cols sum to 15
    this.fixed = [
      [8, 0, 6],
      [3, 5, 0],
      [0, 9, 2]
    ];
    this.grid = this.fixed.map((r) => [...r]);
    this.rowTargets = [15, 15, 15];
    this.colTargets = [15, 15, 15];
    this.cursor = { r: 0, c: 1 };
    this.msg = 'Place unique digits 1–9 so every row & column sums to 15!';
  }

  placeDigit(d) {
    const { r, c } = this.cursor;
    if (this.fixed[r][c] !== 0) {
      this.msg = 'Invalid: Cannot overwrite fixed chalkboard digit!';
      return;
    }
    if (d !== 0 && this.grid.some((row, rr) => row.some((v, cc) => v === d && (rr !== r || cc !== c)))) {
      this.msg = `Invalid: Digit ${d} is already used on the board!`;
      if (this.sound?.hit) this.sound.hit();
      return;
    }
    this.grid[r][c] = d;
    if (this.sound?.click) this.sound.click();

    const rowsOk = this.grid.every((row, rr) => row.reduce((a, b) => a + b, 0) === this.rowTargets[rr] && row.every((v) => v > 0));
    const colsOk = [0, 1, 2].every((cc) => this.grid[0][cc] + this.grid[1][cc] + this.grid[2][cc] === this.colTargets[cc]);
    if (rowsOk && colsOk) {
      this.reportScore(1200);
      this.finishStage(3);
    }
  }

  update(_dt) {
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.cursor.c = Math.min(2, this.cursor.c + 1);
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.cursor.c = Math.max(0, this.cursor.c - 1);
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) this.cursor.r = Math.min(2, this.cursor.r + 1);
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) this.cursor.r = Math.max(0, this.cursor.r - 1);

    for (let d = 0; d <= 9; d++) {
      if (this.input.consumePress(`Digit${d}`)) this.placeDigit(d);
    }
    if (this.input.consumePress('Backspace')) this.placeDigit(0);
    if (this.input.consumePress('KeyH')) {
      this.msg = 'HINT: (0,1)=1, (1,2)=7, (2,0)=4!';
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#0f291e';
    ctx.fillRect(0, 0, this.W, this.H);

    const ox = 320;
    const oy = 110;
    const cell = 96;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const x = ox + c * cell;
        const y = oy + r * cell;
        ctx.fillStyle = this.fixed[r][c] ? '#1e3a2f' : '#14532d';
        ctx.fillRect(x, y, cell - 6, cell - 6);
        if (this.grid[r][c] > 0) {
          ctx.fillStyle = this.fixed[r][c] ? '#cbd5e1' : '#facc15';
          ctx.font = '800 32px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(String(this.grid[r][c]), x + 45, y + 56);
        }
        if (this.cursor.r === r && this.cursor.c === c) {
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 4;
          ctx.strokeRect(x, y, cell - 6, cell - 6);
        }
      }
      ctx.fillStyle = '#4ade80';
      ctx.font = '700 18px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`= ${this.rowTargets[r]}`, ox + 300, oy + r * cell + 52);
    }

    ctx.textAlign = 'center';
    for (let c = 0; c < 3; c++) {
      ctx.fillStyle = '#4ade80';
      ctx.fillText(`=${this.colTargets[c]}`, ox + c * cell + 45, oy + 312);
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText('SUMOKU GRID', 30, 38);
    ctx.fillStyle = '#fde047';
    ctx.fillText(this.msg, 30, 505);
  }
}

export default SumokuGrid;
