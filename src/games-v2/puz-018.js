import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class SumokuGrid extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Move Cell • 1-9: Place Unique Digit • Backspace/0: Clear • Hit Row & Col Target Sums! • H: Hint • P: Pause';
  }

  setupWorld() {
    this.time = 0;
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
      this.fx.shake(4, 0.12);
      return;
    }
    if (d !== 0 && this.grid.some((row, rr) => row.some((v, cc) => v === d && (rr !== r || cc !== c)))) {
      this.msg = `Invalid: Digit ${d} is already used on the board!`;
      this.fx.shake(4, 0.12);
      if (this.sound?.hit) this.sound.hit();
      return;
    }
    this.grid[r][c] = d;
    this.fx.burst(320 + c * 96 + 45, 110 + r * 96 + 45, { count: 10, colors: ['#facc15', '#38bdf8'], speed: 120 });
    if (this.sound?.click) this.sound.click();

    const rowsOk = this.grid.every((row, rr) => row.reduce((a, b) => a + b, 0) === this.rowTargets[rr] && row.every((v) => v > 0));
    const colsOk = [0, 1, 2].every((cc) => this.grid[0][cc] + this.grid[1][cc] + this.grid[2][cc] === this.colTargets[cc]);
    if (rowsOk && colsOk) {
      this.fx.burst(460, 250, { count: 32, colors: ['#4ade80', '#facc15', '#fff'], speed: 230 });
      this.reportScore(1200);
      this.finishStage(3);
    }
  }

  update(dt) {
    this.time += dt;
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
    const w = this.W, h = this.H;
    drawSky(ctx, w, h, '#062c20', '#0f291e', '#051a12', { time: this.time });

    const ox = 320;
    const oy = 110;
    const cell = 96;
    drawBevelBlock(ctx, ox - 24, oy - 24, 385, 375, '#78350f', '#451a03', 14, '#d97706');

    for (let r = 0; r < 3; r++) {
      const rSum = this.grid[r].reduce((a, b) => a + b, 0);
      for (let c = 0; c < 3; c++) {
        const x = ox + c * cell, y = oy + r * cell;
        const isFixed = this.fixed[r][c] !== 0;
        drawBevelBlock(ctx, x, y, cell - 6, cell - 6, isFixed ? '#1e3a2f' : '#166534', isFixed ? '#0f172a' : '#14532d', 10, '#4ade8044');
        if (this.grid[r][c] > 0) {
          ctx.fillStyle = isFixed ? '#e2e8f0' : '#facc15';
          ctx.font = '800 34px Inter, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(String(this.grid[r][c]), x + 45, y + 58);
        }
        if (this.cursor.r === r && this.cursor.c === c) {
          ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.roundRect(x - 1, y - 1, cell - 4, cell - 4, 10); ctx.stroke();
        }
      }
      ctx.fillStyle = rSum === this.rowTargets[r] ? '#4ade80' : '#fde047';
      ctx.font = '800 18px Inter, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(`=${this.rowTargets[r]}`, ox + 296, oy + r * cell + 52);
    }

    ctx.textAlign = 'center';
    for (let c = 0; c < 3; c++) {
      const cSum = this.grid[0][c] + this.grid[1][c] + this.grid[2][c];
      ctx.fillStyle = cSum === this.colTargets[c] ? '#4ade80' : '#fde047';
      ctx.fillText(`=${this.colTargets[c]}`, ox + c * cell + 45, oy + 314);
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#fde047'; ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText(this.msg, 30, 510);

    drawGlassHud(ctx, w, 'Sumoku Grid', [
      { text: 'Magic Sum = 15', color: '#4ade80' },
    ], '[WASD] Move • [1-9] Unique Digit • [H] Hint');
  }
}

export default SumokuGrid;
