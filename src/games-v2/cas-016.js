import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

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
    this.moves = 0; this.pts = 0; this.t = 0;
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
    this.fx.burst(480, 275, { count: 10, colors: ['#38bdf8', '#facc15'], speed: 110 });
  }
  update(dt = 0.016) {
    this.t += dt;
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.moveDir('L');
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.moveDir('R');
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) this.moveDir('U');
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) this.moveDir('D');
    const maxTile = Math.max(...this.grid.flat());
    this.reportScore(this.pts + maxTile * 10);
    if (maxTile >= 32) this.finishStage(3);
  }
  draw(ctx) {
    drawNeonGrid(ctx, this.W, this.H, 92, 'rgba(56,189,248,0.16)', this.t * 14);
    drawBevelBlock(ctx, 282, 80, 396, 396, '#1e293b', '#0f172a', 18, '#38bdf8');
    const palette = {
      2: ['#e0f2fe', '#7dd3fc', '#0f172a'],
      4: ['#bae6fd', '#38bdf8', '#0f172a'],
      8: ['#fde68a', '#f59e0b', '#0f172a'],
      16: ['#fed7aa', '#ea580c', '#ffffff'],
      32: ['#fecaca', '#dc2626', '#ffffff']
    };
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const v = this.grid[r][c];
      const px = 300 + c * 92, py = 95 + r * 92;
      if (v) {
        const [hi, lo, fg] = palette[v] || ['#e9d5ff', '#9333ea', '#ffffff'];
        ctx.save();
        ctx.shadowColor = hi;
        ctx.shadowBlur = 14;
        drawBevelBlock(ctx, px, py, 84, 84, hi, lo, 12);
        ctx.restore();
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(px + 10, py + 6, 64, 10);
        ctx.fillStyle = fg; ctx.font = '900 28px Inter, sans-serif';
        ctx.fillText(String(v), px + (v >= 10 ? 24 : 33), py + 52);
      } else {
        drawBevelBlock(ctx, px, py, 84, 84, '#334155', '#1e293b', 12);
      }
    }
    drawGlassHud(ctx, this.W, '2048 MERGE GRID', [
      { label: 'SCORE', value: `${this.pts}`, color: '#38bdf8' },
      { label: 'GOAL', value: '32 TILE', color: '#facc15' }
    ], 'WASD / ARROWS: SLIDE');
  }
}
export default Merge2048Grid;
