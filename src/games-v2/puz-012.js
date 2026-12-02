import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class DominoCascadeLab extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Move Cursor • Space: Place/Remove Domino or Ramp • F: Topple Chain • Z: Undo • H: Hint • P: Pause';
  }

  setupWorld() {
    // 6x4 bench: Start (1,0), Splitter (1,2), ChimeA (0,5), ChimeB (2,5), Gap at (1,1) and (2,4)
    this.rows = 4;
    this.cols = 6;
    this.grid = Array.from({ length: 4 }, () => Array(6).fill(0));
    this.grid[1][0] = 2; // Start Domino
    this.grid[1][2] = 3; // Splitter
    this.grid[0][2] = 1; this.grid[0][3] = 1; this.grid[0][4] = 1;
    this.grid[2][2] = 1; this.grid[2][3] = 1;
    this.grid[0][5] = 4; // Bell A
    this.grid[2][5] = 4; // Bell B
    this.cursor = { r: 1, c: 1 };
    this.history = [];
    this.attempts = 5;
    this.msg = 'Bridge missing dominoes at (1,1) & (2,4) to ring BOTH bells in one chain!';
  }

  triggerCascade() {
    // Propagate from (1,0)
    const lit = new Set(['1,0']);
    const q = [[1, 0]];
    while (q.length > 0) {
      const [r, c] = q.shift();
      const cell = this.grid[r][c];
      const nexts = cell === 3 ? [[r - 1, c], [r + 1, c], [r, c + 1]] : [[r, c + 1]];
      for (const [nr, nc] of nexts) {
        if (nr >= 0 && nr < this.rows && nc >= 0 && nc < this.cols && this.grid[nr][nc] > 0 && !lit.has(`${nr},${nc}`)) {
          lit.add(`${nr},${nc}`);
          q.push([nr, nc]);
        }
      }
    }
    const bellA = lit.has('0,5');
    const bellB = lit.has('2,5');
    if (bellA && bellB) {
      this.reportScore(1200 + this.attempts * 100);
      this.finishStage(3);
    } else {
      this.attempts--;
      this.msg = `Incomplete cascade (Bell A:${bellA ? 'OK' : 'NO'}, Bell B:${bellB ? 'OK' : 'NO'})! Attempts: ${this.attempts}`;
      if (this.sound?.hit) this.sound.hit();
      if (this.attempts <= 0) this.failGame();
    }
  }

  update(_dt) {
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.cursor.c = Math.min(5, this.cursor.c + 1);
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.cursor.c = Math.max(0, this.cursor.c - 1);
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) this.cursor.r = Math.min(3, this.cursor.r + 1);
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) this.cursor.r = Math.max(0, this.cursor.r - 1);

    if (this.input.consumePress('Space')) {
      const { r, c } = this.cursor;
      if (this.grid[r][c] >= 2) {
        this.msg = 'Invalid: Cannot overwrite fixed Start, Splitter, or Bell!';
      } else {
        this.history.push({ r, c, val: this.grid[r][c] });
        this.grid[r][c] = this.grid[r][c] === 0 ? 1 : 0;
        if (this.sound?.click) this.sound.click();
      }
    }
    if (this.input.consumePress('KeyZ') && this.history.length > 0) {
      const prev = this.history.pop();
      this.grid[prev.r][prev.c] = prev.val;
    }
    if (this.input.consumePress('KeyF') || this.input.consumePress('Enter')) this.triggerCascade();
    if (this.input.consumePress('KeyH')) this.msg = 'HINT: Place dominoes at Row 1 Col 1 and Row 2 Col 4, then press F!';
  }

  draw(ctx) {
    ctx.fillStyle = '#292018';
    ctx.fillRect(0, 0, this.W, this.H);

    const ox = 160;
    const oy = 110;
    const cell = 96;
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const x = ox + c * cell;
        const y = oy + r * cell;
        const v = this.grid[r][c];
        ctx.fillStyle = v === 4 ? '#facc15' : (v === 3 ? '#a855f7' : (v === 2 ? '#22c55e' : (v === 1 ? '#38bdf8' : '#3f3227')));
        ctx.fillRect(x, y, cell - 8, cell - 8);
        if (this.cursor.r === r && this.cursor.c === c) {
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 4;
          ctx.strokeRect(x, y, cell - 8, cell - 8);
        }
      }
    }

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText(`DOMINO CASCADE LAB • ATTEMPTS: ${this.attempts} • F: TOPPLE`, 30, 38);
    ctx.fillStyle = '#fde047';
    ctx.fillText(this.msg, 30, 505);
  }
}

export default DominoCascadeLab;
