import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class DominoCascadeLab extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Move Cursor • Space: Place/Remove Domino or Ramp • F: Topple Chain • Z: Undo • H: Hint • P: Pause';
  }

  setupWorld() {
    this.time = 0;
    this.rows = 4;
    this.cols = 6;
    this.grid = Array.from({ length: 4 }, () => Array(6).fill(0));
    this.grid[1][0] = 2;
    this.grid[1][2] = 3;
    this.grid[0][2] = 1; this.grid[0][3] = 1; this.grid[0][4] = 1;
    this.grid[2][2] = 1; this.grid[2][3] = 1;
    this.grid[0][5] = 4;
    this.grid[2][5] = 4;
    this.cursor = { r: 1, c: 1 };
    this.history = [];
    this.attempts = 5;
    this.msg = 'Bridge missing dominoes at (1,1) & (2,4) to ring BOTH bells in one chain!';
  }

  triggerCascade() {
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
      this.fx.burst(680, 155, { count: 24, colors: ['#facc15', '#38bdf8', '#fff'], speed: 200 });
      this.fx.burst(680, 345, { count: 24, colors: ['#facc15', '#4ade80', '#fff'], speed: 200 });
      this.reportScore(1200 + this.attempts * 100);
      this.finishStage(3);
    } else {
      this.attempts--;
      this.msg = `Incomplete cascade (Bell A:${bellA ? 'OK' : 'NO'}, Bell B:${bellB ? 'OK' : 'NO'})! Attempts: ${this.attempts}`;
      this.fx.shake(5, 0.16);
      if (this.sound?.hit) this.sound.hit();
      if (this.attempts <= 0) this.failGame();
    }
  }

  update(dt) {
    this.time += dt;
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.cursor.c = Math.min(5, this.cursor.c + 1);
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.cursor.c = Math.max(0, this.cursor.c - 1);
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) this.cursor.r = Math.min(3, this.cursor.r + 1);
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) this.cursor.r = Math.max(0, this.cursor.r - 1);

    if (this.input.consumePress('Space')) {
      const { r, c } = this.cursor;
      if (this.grid[r][c] >= 2) {
        this.msg = 'Invalid: Cannot overwrite fixed Start, Splitter, or Bell!';
        this.fx.shake(4, 0.12);
      } else {
        this.history.push({ r, c, val: this.grid[r][c] });
        this.grid[r][c] = this.grid[r][c] === 0 ? 1 : 0;
        this.fx.burst(160 + c * 96 + 44, 100 + r * 96 + 44, { count: 10, colors: ['#38bdf8', '#fde68a'], speed: 120 });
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
    const w = this.W, h = this.H;
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#292018'); bg.addColorStop(1, '#140f0b');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

    const ox = 160;
    const oy = 96;
    const cell = 96;
    drawBevelBlock(ctx, ox - 16, oy - 16, 6 * cell + 24, 4 * cell + 24, '#451a03', '#292524', 16, '#92400e');

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const x = ox + c * cell;
        const y = oy + r * cell;
        const v = this.grid[r][c];
        drawBevelBlock(ctx, x + 2, y + 2, cell - 10, cell - 10, '#3f3227', '#1f1812', 8);
        if (v === 1) {
          drawBevelBlock(ctx, x + 26, y + 14, 34, 62, '#e0f2fe', '#38bdf8', 6, '#fff');
        } else if (v === 2) {
          drawBevelBlock(ctx, x + 16, y + 16, 56, 56, '#4ade80', '#15803d', 10, '#bbf7d0');
          ctx.fillStyle = '#090d16'; ctx.font = '800 12px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('START', x + 44, y + 48);
        } else if (v === 3) {
          drawBevelBlock(ctx, x + 14, y + 14, 60, 60, '#c084fc', '#6b21a8', 12, '#f3e8ff');
          ctx.fillStyle = '#fff'; ctx.font = '800 11px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('SPLIT', x + 44, y + 48);
        } else if (v === 4) {
          drawOrb(ctx, x + 44, y + 44, 24, '#fef08a', '#facc15', '#b45309');
          ctx.fillStyle = '#0f172a'; ctx.font = '800 11px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('BELL', x + 44, y + 48);
        }

        if (this.cursor.r === r && this.cursor.c === c) {
          ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.roundRect(x, y, cell - 6, cell - 6, 10); ctx.stroke();
        }
      }
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#fde047'; ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText(this.msg, 30, 505);

    drawGlassHud(ctx, w, 'Domino Cascade Lab', [
      { text: `Attempts: ${this.attempts}`, color: '#facc15' },
    ], '[WASD] Move • [SPACE] Place Domino • [F] Topple Chain');
  }
}

export default DominoCascadeLab;
