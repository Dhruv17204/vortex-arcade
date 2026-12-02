import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class TicTacToeUltimate extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • WASD: Move Cursor • Space: Place X • Beat AI Bot O • P: Pause';
  }
  setupWorld() {
    this.board = Array(9).fill(0);
    this.cx = 0; this.cy = 0; this.moves = 0;
  }
  winFor(who) {
    const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    return lines.some(([a, b, c]) => this.board[a] === who && this.board[b] === who && this.board[c] === who);
  }
  update() {
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.cx = Math.min(2, this.cx + 1);
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.cx = Math.max(0, this.cx - 1);
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) this.cy = Math.min(2, this.cy + 1);
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) this.cy = Math.max(0, this.cy - 1);
    const idx = this.cy * 3 + this.cx;
    if (this.input.consumePress('Space') && this.board[idx] === 0) {
      this.board[idx] = 1; this.moves++; this.sound?.score?.();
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
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, this.W, this.H);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      ctx.fillStyle = '#1e293b'; ctx.fillRect(320 + c * 110, 110 + r * 110, 100, 100);
      if (c === this.cx && r === this.cy) {
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4; ctx.strokeRect(322 + c * 110, 112 + r * 110, 96, 96);
      }
      const v = this.board[r * 3 + c];
      if (v > 0) {
        ctx.fillStyle = v === 1 ? '#38bdf8' : '#f43f5e';
        ctx.font = '900 44px Inter, sans-serif';
        ctx.fillText(v === 1 ? 'X' : 'O', 354 + c * 110, 176 + r * 110);
      }
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`TIC-TAC-TOE ULTIMATE (LOCAL 2P/AI) • WASD + SPACE: PLACE X`, 20, 30);
  }
}
export default TicTacToeUltimate;
