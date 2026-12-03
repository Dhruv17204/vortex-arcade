import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class PairBloom extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Move Cursor • Space: Select Matching Tile Pair (<= 2 Turns) • Z: Undo • H: Hint • P: Pause';
  }

  setupWorld() {
    this.time = 0;
    this.board = [
      [0, 0, 0, 0, 0, 0],
      [0, 1, 2, 2, 1, 0],
      [0, 3, 4, 4, 3, 0],
      [0, 1, 1, 2, 2, 0],
      [0, 3, 3, 4, 4, 0],
      [0, 0, 0, 0, 0, 0]
    ];
    this.cursor = { r: 1, c: 1 };
    this.selected = null;
    this.history = [];
    this.msg = 'Connect matching botanical tiles with <= 2 ninety-degree turns!';
  }

  canConnect(r1, c1, r2, c2) {
    if (r1 === r2 && c1 === c2) return false;
    if (this.board[r1][c1] === 0 || this.board[r1][c1] !== this.board[r2][c2]) return false;
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    const q = [];
    const seen = new Map();
    for (let d = 0; d < 4; d++) {
      q.push([r1, c1, d, 0]);
      seen.set(`${r1},${c1},${d}`, 0);
    }
    while (q.length > 0) {
      const [r, c, dir, turns] = q.shift();
      for (let nd = 0; nd < 4; nd++) {
        const nt = turns + (nd === dir ? 0 : 1);
        if (nt > 2) continue;
        const nr = r + dirs[nd][0];
        const nc = c + dirs[nd][1];
        if (nr < 0 || nr > 5 || nc < 0 || nc > 5) continue;
        if (nr === r2 && nc === c2) return true;
        if (this.board[nr][nc] !== 0) continue;
        const key = `${nr},${nc},${nd}`;
        if (!seen.has(key) || seen.get(key) > nt) {
          seen.set(key, nt);
          q.push([nr, nc, nd, nt]);
        }
      }
    }
    return false;
  }

  pickTile() {
    const { r, c } = this.cursor;
    if (this.board[r][c] === 0) return;
    if (!this.selected) {
      this.selected = { r, c };
      return;
    }
    if (this.selected.r === r && this.selected.c === c) {
      this.selected = null;
      return;
    }
    if (this.canConnect(this.selected.r, this.selected.c, r, c)) {
      this.history.push(this.board.map((row) => [...row]));
      this.fx.burst(280 + (c - 1) * 88 + 40, 96 + (r - 1) * 88 + 40, { count: 16, colors: ['#4ade80', '#f472b6', '#facc15'], speed: 170 });
      this.fx.burst(280 + (this.selected.c - 1) * 88 + 40, 96 + (this.selected.r - 1) * 88 + 40, { count: 16, colors: ['#4ade80', '#f472b6', '#facc15'], speed: 170 });
      this.board[this.selected.r][this.selected.c] = 0;
      this.board[r][c] = 0;
      this.selected = null;
      this.reportScore(this.score + 250);
      if (this.sound?.score) this.sound.score();
      const empty = this.board.every((row) => row.every((v) => v === 0));
      if (empty) this.finishStage(3);
    } else {
      this.msg = 'Invalid pair: Mismatch or blocked (>2 turns)!';
      this.selected = null;
      this.fx.shake(4, 0.12);
      if (this.sound?.hit) this.sound.hit();
    }
  }

  update(dt) {
    this.time += dt;
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.cursor.c = Math.min(4, this.cursor.c + 1);
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.cursor.c = Math.max(1, this.cursor.c - 1);
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) this.cursor.r = Math.min(4, this.cursor.r + 1);
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) this.cursor.r = Math.max(1, this.cursor.r - 1);
    if (this.input.consumePress('Space')) this.pickTile();
    if (this.input.consumePress('KeyZ') && this.history.length > 0) {
      this.board = this.history.pop();
      this.selected = null;
    }
    if (this.input.consumePress('KeyH')) {
      for (let r1 = 1; r1 <= 4; r1++) {
        for (let c1 = 1; c1 <= 4; c1++) {
          for (let r2 = 1; r2 <= 4; r2++) {
            for (let c2 = 1; c2 <= 4; c2++) {
              if (this.canConnect(r1, c1, r2, c2)) {
                this.msg = `HINT: Pair (${r1},${c1}) with (${r2},${c2})`;
                return;
              }
            }
          }
        }
      }
    }
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    drawSky(ctx, w, h, '#042f2e', '#064e3b', '#0f2922', { time: this.time, stars: 16 });

    const cols = ['', '#f472b6', '#4ade80', '#a855f7', '#facc15'];
    const bots = ['', '#9d174d', '#15803d', '#6b21a8', '#a16207'];
    const names = ['', 'LOTUS', 'BAMBOO', 'ORCHID', 'FERN'];
    const ox = 280;
    const oy = 96;
    const cell = 88;
    drawBevelBlock(ctx, ox - 16, oy - 16, 4 * cell + 24, 4 * cell + 24, '#0f2922cc', '#041410cc', 16, '#34d399');

    for (let r = 1; r <= 4; r++) {
      for (let c = 1; c <= 4; c++) {
        const x = ox + (c - 1) * cell;
        const y = oy + (r - 1) * cell;
        const v = this.board[r][c];
        if (v > 0) {
          drawBevelBlock(ctx, x, y, cell - 8, cell - 8, cols[v], bots[v], 10, '#fff');
          ctx.fillStyle = '#090d16'; ctx.font = '800 13px Inter, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(names[v], x + (cell - 8) / 2, y + 46);
        }
        if (this.selected && this.selected.r === r && this.selected.c === c) {
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.roundRect(x - 2, y - 2, cell - 4, cell - 4, 12); ctx.stroke();
        } else if (this.cursor.r === r && this.cursor.c === c) {
          ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.roundRect(x - 2, y - 2, cell - 4, cell - 4, 12); ctx.stroke();
        }
      }
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#fde047'; ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText(this.msg, 30, 505);

    drawGlassHud(ctx, w, 'Pair Bloom', [
      { text: `Score ${this.score}`, color: '#4ade80' },
    ], '[WASD] Cursor • [SPACE] Pair Botanical Tiles • [Z] Undo');
  }
}

export default PairBloom;
