import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class TicTacToeUltimate extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • WASD: Move Cursor • Space: Place X • Beat AI Bot O • P: Pause';
  }
  setupWorld() {
    this.board = Array(9).fill(0);
    this.cx = 0; this.cy = 0; this.moves = 0; this.t = 0;
  }
  winFor(who) {
    const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    return lines.some(([a, b, c]) => this.board[a] === who && this.board[b] === who && this.board[c] === who);
  }
  update(dt = 0.016) {
    this.t += dt;
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.cx = Math.min(2, this.cx + 1);
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.cx = Math.max(0, this.cx - 1);
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) this.cy = Math.min(2, this.cy + 1);
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) this.cy = Math.max(0, this.cy - 1);
    const idx = this.cy * 3 + this.cx;
    if (this.input.consumePress('Space') && this.board[idx] === 0) {
      this.board[idx] = 1; this.moves++; this.sound?.score?.();
      this.fx.burst(370 + this.cx * 110, 160 + this.cy * 110, { count: 14, colors: ['#38bdf8', '#facc15'], speed: 120 });
      if (this.winFor(1)) { this.reportScore(1000); this.finishStage(3); return; }
      const empty = this.board.findIndex(v => v === 0);
      if (empty !== -1) {
        this.board[empty] = 2;
        if (this.winFor(2)) { this.failGame('AI Bot O won!'); return; }
      } else {
        this.board = Array(9).fill(0);
      }
    }
    this.reportScore(this.moves * 150);
  }
  draw(ctx) {
    drawNeonGrid(ctx, this.W, this.H, 92, 'rgba(56,189,248,0.18)', this.t * 16);
    drawBevelBlock(ctx, 298, 92, 364, 364, '#1e293b', '#0f172a', 18, '#38bdf8');
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const px = 320 + c * 110, py = 110 + r * 110;
      const sel = c === this.cx && r === this.cy;
      drawBevelBlock(ctx, px, py, 100, 100, '#334155', '#1e293b', 12, sel ? '#facc15' : '#475569');
      if (sel) {
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4; ctx.strokeRect(px - 2, py - 2, 104, 104);
      }
      const v = this.board[r * 3 + c];
      if (v === 1) {
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(px + 25, py + 25); ctx.lineTo(px + 75, py + 75); ctx.moveTo(px + 75, py + 25); ctx.lineTo(px + 25, py + 75); ctx.stroke();
      } else if (v === 2) {
        ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.arc(px + 50, py + 50, 26, 0, Math.PI * 2); ctx.stroke();
      }
    }
    drawGlassHud(ctx, this.W, 'TIC-TAC-TOE ULTIMATE (2P/AI)', [
      { label: 'MOVES', value: `${this.moves}`, color: '#38bdf8' }
    ], 'WASD: CURSOR • SPACE: PLACE X');
  }
}
export default TicTacToeUltimate;
