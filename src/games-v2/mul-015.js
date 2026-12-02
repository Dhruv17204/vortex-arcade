import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class FourInARowPro extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • A/D: Select Column • Space: Drop Disc • Connect 4 to Win • P: Pause';
  }
  setupWorld() {
    this.board = Array.from({ length: 6 }, () => Array(7).fill(0));
    this.col = 3; this.discs = 0;
  }
  drop(c, who) {
    for (let r = 5; r >= 0; r--) {
      if (this.board[r][c] === 0) { this.board[r][c] = who; return r; }
    }
    return -1;
  }
  checkWin(who) {
    for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) {
      const dirs = [[1, 0], [0, 1], [1, 1], [1, -1]];
      for (const [dc, dr] of dirs) {
        let ok = true;
        for (let k = 0; k < 4; k++) {
          const rr = r + dr * k, cc = c + dc * k;
          if (rr < 0 || rr >= 6 || cc < 0 || cc >= 7 || this.board[rr][cc] !== who) { ok = false; break; }
        }
        if (ok) return true;
      }
    }
    return false;
  }
  update() {
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.col = Math.max(0, this.col - 1);
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.col = Math.min(6, this.col + 1);
    if (this.input.consumePress('Space')) {
      if (this.drop(this.col, 1) !== -1) {
        this.discs++; this.sound?.score?.();
        if (this.checkWin(1)) { this.reportScore(1000); this.finishStage(3); return; }
        const botCol = (this.col + 2) % 7;
        this.drop(botCol, 2);
      }
    }
    this.reportScore(this.discs * 120);
  }
  draw(ctx) {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#1d4ed8'; ctx.fillRect(265, 95, 430, 370);
    for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) {
      const v = this.board[r][c];
      ctx.fillStyle = v === 1 ? '#facc15' : (v === 2 ? '#ef4444' : '#090d16');
      ctx.beginPath(); ctx.arc(300 + c * 60, 130 + r * 60, 22, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(300 + this.col * 60, 70, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`FOUR-IN-A-ROW PRO (LOCAL 2P/AI) • DISCS: ${this.discs} • A/D + SPACE: DROP`, 20, 30);
  }
}
export default FourInARowPro;
