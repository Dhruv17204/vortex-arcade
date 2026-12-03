import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class NonogramReef extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Move Cursor • Space: Fill Cell • X: Mark Empty • Z: Undo • H: Hint • P: Pause';
  }

  setupWorld() {
    this.time = 0;
    this.target = [
      [0, 0, 1, 0, 0],
      [0, 1, 1, 1, 0],
      [1, 1, 1, 1, 1],
      [0, 1, 0, 1, 0],
      [1, 0, 0, 0, 1]
    ];
    this.grid = Array.from({ length: 5 }, () => Array(5).fill(0));
    this.cursor = { r: 0, c: 2 };
    this.history = [];
    this.msg = 'Fill cells matching Row & Column number clues!';
  }

  rowClue(r) {
    const res = []; let run = 0;
    for (let c = 0; c < 5; c++) { if (this.target[r][c]) run++; else if (run > 0) { res.push(run); run = 0; } }
    if (run > 0) res.push(run);
    return res.length ? res.join(' ') : '0';
  }

  colClue(c) {
    const res = []; let run = 0;
    for (let r = 0; r < 5; r++) { if (this.target[r][c]) run++; else if (run > 0) { res.push(run); run = 0; } }
    if (run > 0) res.push(run);
    return res.length ? res.join(' ') : '0';
  }

  toggleCell(val) {
    const { r, c } = this.cursor;
    this.history.push({ r, c, prev: this.grid[r][c] });
    this.grid[r][c] = this.grid[r][c] === val ? 0 : val;
    this.fx.burst(320 + c * 64 + 30, 125 + r * 64 + 30, { count: 10, colors: ['#f43f5e', '#38bdf8', '#fff'], speed: 120 });
    if (this.sound?.click) this.sound.click();

    const matches = this.target.every((row, rr) => row.every((t, cc) => (this.grid[rr][cc] === 1 ? 1 : 0) === t));
    if (matches) {
      this.fx.burst(480, 270, { count: 32, colors: ['#f43f5e', '#facc15', '#38bdf8'], speed: 230 });
      this.reportScore(1200);
      this.finishStage(3);
    }
  }

  update(dt) {
    this.time += dt;
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.cursor.c = Math.min(4, this.cursor.c + 1);
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.cursor.c = Math.max(0, this.cursor.c - 1);
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) this.cursor.r = Math.min(4, this.cursor.r + 1);
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) this.cursor.r = Math.max(0, this.cursor.r - 1);
    if (this.input.consumePress('Space')) this.toggleCell(1);
    if (this.input.consumePress('KeyX')) this.toggleCell(2);
    if (this.input.consumePress('KeyZ') && this.history.length > 0) {
      const h = this.history.pop();
      this.grid[h.r][h.c] = h.prev;
    }
    if (this.input.consumePress('KeyH')) {
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 5; c++) {
          if (this.target[r][c] === 1 && this.grid[r][c] !== 1) {
            this.msg = `HINT: Fill Row ${r + 1}, Col ${c + 1}`;
            return;
          }
        }
      }
    }
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    drawSky(ctx, w, h, '#082f49', '#0369a1', '#0f172a', { time: this.time, stars: 18 });

    const ox = 320;
    const oy = 125;
    const cell = 64;
    drawBevelBlock(ctx, ox - 72, oy - 48, 412, 386, 'rgba(15,23,42,0.75)', 'rgba(8,47,73,0.9)', 16, '#38bdf8');

    ctx.fillStyle = '#bae6fd'; ctx.font = '800 15px Inter, sans-serif';
    for (let r = 0; r < 5; r++) {
      ctx.textAlign = 'right';
      ctx.fillText(this.rowClue(r), ox - 16, oy + r * cell + 38);
    }
    ctx.textAlign = 'center';
    for (let c = 0; c < 5; c++) {
      ctx.fillText(this.colClue(c), ox + c * cell + 30, oy - 14);
    }

    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const x = ox + c * cell, y = oy + r * cell;
        const v = this.grid[r][c];
        drawBevelBlock(ctx, x + 2, y + 2, cell - 6, cell - 6, v === 1 ? '#fb7185' : (v === 2 ? '#1e293b' : '#0284c744'), v === 1 ? '#be123c' : '#0f172a', 8);
        if (v === 2) { ctx.fillStyle = '#94a3b8'; ctx.fillText('×', x + 30, y + 38); }
        if (this.cursor.r === r && this.cursor.c === c) {
          ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.roundRect(x, y, cell - 2, cell - 2, 8); ctx.stroke();
        }
      }
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#fde047'; ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText(this.msg, 30, 505);

    drawGlassHud(ctx, w, 'Nonogram Reef', [
      { text: '5×5 Sea Star Mosaic', color: '#fb7185' },
    ], '[WASD] Move • [SPACE] Paint Coral • [X] Cross • [Z] Undo');
  }
}

export default NonogramReef;
