import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class ReversiFlipParty extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • WASD: Move Cursor • Space: Place & Flip Rival Discs • Reach 12 Discs • P: Pause';
  }
  setupWorld() {
    this.grid = Array.from({ length: 6 }, () => Array(6).fill(0));
    this.grid[2][2] = 1; this.grid[3][3] = 1; this.grid[2][3] = 2; this.grid[3][2] = 2;
    this.cx = 4; this.cy = 2;
  }
  place(x, y, who) {
    if (this.grid[y][x] !== 0) return false;
    this.grid[y][x] = who;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < 6 && ny >= 0 && ny < 6 && this.grid[ny][nx] === (3 - who)) this.grid[ny][nx] = who;
    }
    return true;
  }
  update() {
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.cx = Math.min(5, this.cx + 1);
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.cx = Math.max(0, this.cx - 1);
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) this.cy = Math.min(5, this.cy + 1);
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) this.cy = Math.max(0, this.cy - 1);
    if (this.input.consumePress('Space') && this.place(this.cx, this.cy, 1)) {
      this.sound?.collect?.();
      for (let y = 0; y < 6; y++) {
        const x = this.grid[y].indexOf(0);
        if (x !== -1) { this.grid[y][x] = 2; break; }
      }
    }
    const p1 = this.grid.flat().filter(v => v === 1).length;
    this.reportScore(p1 * 100);
    if (p1 >= 12) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#064e3b'; ctx.fillRect(0, 0, this.W, this.H);
    for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
      ctx.strokeStyle = (x === this.cx && y === this.cy) ? '#facc15' : '#065f46';
      ctx.lineWidth = (x === this.cx && y === this.cy) ? 4 : 2;
      ctx.strokeRect(270 + x * 70, 65 + y * 70, 66, 66);
      const v = this.grid[y][x];
      if (v > 0) {
        ctx.fillStyle = v === 1 ? '#38bdf8' : '#f43f5e';
        ctx.beginPath(); ctx.arc(303 + x * 70, 98 + y * 70, 22, 0, Math.PI * 2); ctx.fill();
      }
    }
    const p1 = this.grid.flat().filter(v => v === 1).length;
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`REVERSI FLIP PARTY (LOCAL 2P/AI) • P1 DISCS: ${p1}/12 • WASD + SPACE`, 20, 30);
  }
}
export default ReversiFlipParty;
