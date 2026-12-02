import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class NonogramReef extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Move Cursor • Space: Fill Cell • X: Mark Empty • Z: Undo • H: Hint • P: Pause';
  }

  setupWorld() {
    // 5x5 pixel sea star / reef pattern
    this.target = [
      [0, 0, 1, 0, 0],
      [0, 1, 1, 1, 0],
      [1, 1, 1, 1, 1],
      [0, 1, 0, 1, 0],
      [1, 0, 0, 0, 1]
    ];
    this.grid = Array.from({ length: 5 }, () => Array(5).fill(0)); // 0=blank, 1=fill, 2=cross
    this.cursor = { r: 0, c: 2 };
    this.history = [];
    this.msg = 'Fill cells matching Row & Column number clues!';
  }

  rowClue(r) {
    const res = [];
    let run = 0;
    for (let c = 0; c < 5; c++) {
      if (this.target[r][c]) run++;
      else if (run > 0) { res.push(run); run = 0; }
    }
    if (run > 0) res.push(run);
    return res.length ? res.join(' ') : '0';
  }

  colClue(c) {
    const res = [];
    let run = 0;
    for (let r = 0; r < 5; r++) {
      if (this.target[r][c]) run++;
      else if (run > 0) { res.push(run); run = 0; }
    }
    if (run > 0) res.push(run);
    return res.length ? res.join(' ') : '0';
  }

  toggleCell(val) {
    const { r, c } = this.cursor;
    this.history.push({ r, c, prev: this.grid[r][c] });
    this.grid[r][c] = this.grid[r][c] === val ? 0 : val;
    if (this.sound?.click) this.sound.click();

    const matches = this.target.every((row, rr) => row.every((t, cc) => (this.grid[rr][cc] === 1 ? 1 : 0) === t));
    if (matches) {
      this.reportScore(1200);
      this.finishStage(3);
    }
  }

  update(_dt) {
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
    ctx.fillStyle = '#082f49';
    ctx.fillRect(0, 0, this.W, this.H);

    const ox = 320;
    const oy = 120;
    const cell = 64;
    ctx.fillStyle = '#bae6fd';
    ctx.font = '700 14px Inter, sans-serif';
    for (let r = 0; r < 5; r++) {
      ctx.textAlign = 'right';
      ctx.fillText(this.rowClue(r), ox - 14, oy + r * cell + 38);
    }
    ctx.textAlign = 'center';
    for (let c = 0; c < 5; c++) {
      ctx.fillText(this.colClue(c), ox + c * cell + 30, oy - 14);
    }

    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const x = ox + c * cell;
        const y = oy + r * cell;
        const v = this.grid[r][c];
        ctx.fillStyle = v === 1 ? '#f43f5e' : (v === 2 ? '#1e293b' : '#0c4a6e');
        ctx.fillRect(x, y, cell - 4, cell - 4);
        if (v === 2) {
          ctx.fillStyle = '#94a3b8';
          ctx.fillText('X', x + 30, y + 38);
        }
        if (this.cursor.r === r && this.cursor.c === c) {
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 3;
          ctx.strokeRect(x, y, cell - 4, cell - 4);
        }
      }
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText('NONOGRAM REEF', 30, 38);
    ctx.fillStyle = '#fde047';
    ctx.fillText(this.msg, 30, 505);
  }
}

export default NonogramReef;
