import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class FourInARowPro extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • A/D: Select Column • Space: Drop Disc • Connect 4 to Win • P: Pause';
  }
  setupWorld() {
    this.board = Array.from({ length: 6 }, () => Array(7).fill(0));
    this.col = 3; this.discs = 0; this.t = 0;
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
  update(dt = 0.016) {
    this.t += dt;
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.col = Math.max(0, this.col - 1);
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.col = Math.min(6, this.col + 1);
    if (this.input.consumePress('Space')) {
      const r = this.drop(this.col, 1);
      if (r !== -1) {
        this.discs++; this.sound?.score?.();
        this.fx.burst(300 + this.col * 60, 130 + r * 60, { count: 12, colors: ['#facc15', '#ffffff'], speed: 120 });
        if (this.checkWin(1)) { this.reportScore(1000); this.finishStage(3); return; }
        const botCol = (this.col + 2) % 7;
        this.drop(botCol, 2);
      }
    }
    this.reportScore(this.discs * 120);
  }
  draw(ctx) {
    const bg = ctx.createRadialGradient(480, 270, 50, 480, 270, 540);
    bg.addColorStop(0, '#1e293b'); bg.addColorStop(1, '#090d16');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, this.W, this.H);
    // Arcade Connect-4 frame & stands
    drawBevelBlock(ctx, 250, 464, 34, 42, '#1e3a8a', '#0f172a', 6);
    drawBevelBlock(ctx, 676, 464, 34, 42, '#1e3a8a', '#0f172a', 6);
    drawBevelBlock(ctx, 260, 96, 440, 376, '#2563eb', '#1e40af', 16, '#60a5fa');
    for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) {
      const v = this.board[r][c];
      const cx = 300 + c * 60, cy = 130 + r * 60;
      if (v === 1) drawOrb(ctx, cx, cy, 22, '#fef08a', '#eab308', '#a16207');
      else if (v === 2) drawOrb(ctx, cx, cy, 22, '#fecaca', '#dc2626', '#7f1d1d');
      else drawOrb(ctx, cx, cy, 22, '#1e293b', '#0f172a', '#020617');
    }
    // Floating selector token
    drawOrb(ctx, 300 + this.col * 60, 72 + Math.sin(this.t * 6) * 3, 15, '#fef08a', '#facc15', '#ca8a04');
    drawGlassHud(ctx, this.W, 'FOUR-IN-A-ROW PRO (2P/AI)', [
      { label: 'DISCS', value: `${this.discs}`, color: '#facc15' },
      { label: 'COLUMN', value: `${this.col + 1}`, color: '#38bdf8' }
    ], 'A/D: COLUMN • SPACE: DROP');
  }
}
export default FourInARowPro;
