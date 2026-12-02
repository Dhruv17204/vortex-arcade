import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class Merge2048Grid extends BaseCanvas2DGame {
  getControls() {
    return 'WASD or Arrows: Slide & Merge Matching Number Tiles • Reach a 32 Tile • P: Pause';
  }
  setupWorld() {
    this.grid = [
      [2, 2, 0, 0],
      [4, 0, 0, 0],
      [0, 4, 0, 0],
      [0, 0, 8, 8]
    ];
    this.moves = 0; this.pts = 0;
  }
  slideRow(row) {
    const arr = row.filter(v => v > 0);
    for (let i = 0; i < arr.length - 1; i++) {
      if (arr[i] === arr[i + 1]) { arr[i] *= 2; this.pts += arr[i]; arr.splice(i + 1, 1); }
    }
    while (arr.length < 4) arr.push(0);
    return arr;
  }
  moveDir(dir) {
    if (dir === 'L') this.grid = this.grid.map(r => this.slideRow(r));
    if (dir === 'R') this.grid = this.grid.map(r => this.slideRow([...r].reverse()).reverse());
    if (dir === 'U' || dir === 'D') {
      for (let c = 0; c < 4; c++) {
        let col = [0, 1, 2, 3].map(r => this.grid[r][c]);
        if (dir === 'D') col.reverse();
        col = this.slideRow(col);
        if (dir === 'D') col.reverse();
        for (let r = 0; r < 4; r++) this.grid[r][c] = col[r];
      }
    }
    for (let r = 0; r < 4; r++) {
      const c = this.grid[r].indexOf(0);
      if (c !== -1) { this.grid[r][c] = 2; break; }
    }
    this.moves++; this.sound?.score?.();
  }
  update() {
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.moveDir('L');
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.moveDir('R');
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) this.moveDir('U');
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) this.moveDir('D');
    const maxTile = Math.max(...this.grid.flat());
    this.reportScore(this.pts + maxTile * 10);
    if (maxTile >= 32) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, this.W, this.H);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const v = this.grid[r][c];
      ctx.fillStyle = v ? '#38bdf8' : '#1e293b';
      ctx.fillRect(300 + c * 92, 95 + r * 92, 84, 84);
      if (v) { ctx.fillStyle = '#090d16'; ctx.font = '900 24px Inter, sans-serif'; ctx.fillText(String(v), 332 + c * 92, 146 + r * 92); }
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`2048 MERGE GRID • SCORE: ${this.pts} • GOAL: 32 TILE • WASD: SLIDE`, 20, 30);
  }
}
export default Merge2048Grid;
