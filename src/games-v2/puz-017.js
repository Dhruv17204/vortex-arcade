import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class PairBloom extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Move Cursor • Space: Select Matching Tile Pair (<= 2 Turns) • Z: Undo • H: Hint • P: Pause';
  }

  setupWorld() {
    // 4x4 padded to 6x6 for 2-turn border routing
    // 4 pairs (Lotus=1, Bamboo=2, Orchid=3, Fern=4) placed cleanly so outer/inner paths exist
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
    // BFS with (r, c, dir, turns)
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
      if (this.sound?.hit) this.sound.hit();
    }
  }

  update(_dt) {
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
    ctx.fillStyle = '#0f2922';
    ctx.fillRect(0, 0, this.W, this.H);

    const cols = ['', '#f472b6', '#4ade80', '#a855f7', '#facc15'];
    const names = ['', 'LOTUS', 'BAMBOO', 'ORCHID', 'FERN'];
    const ox = 280;
    const oy = 90;
    const cell = 88;
    for (let r = 1; r <= 4; r++) {
      for (let c = 1; c <= 4; c++) {
        const x = ox + (c - 1) * cell;
        const y = oy + (r - 1) * cell;
        const v = this.board[r][c];
        if (v > 0) {
          ctx.fillStyle = cols[v];
          ctx.fillRect(x, y, cell - 8, cell - 8);
          ctx.fillStyle = '#0f172a';
          ctx.font = '800 13px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(names[v], x + (cell - 8) / 2, y + 44);
        }
        if (this.selected && this.selected.r === r && this.selected.c === c) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 4;
          ctx.strokeRect(x, y, cell - 8, cell - 8);
        } else if (this.cursor.r === r && this.cursor.c === c) {
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 3;
          ctx.strokeRect(x, y, cell - 8, cell - 8);
        }
      }
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText('PAIR BLOOM', 30, 38);
    ctx.fillStyle = '#fde047';
    ctx.fillText(this.msg, 30, 505);
  }
}

export default PairBloom;
