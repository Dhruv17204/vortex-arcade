import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class ChessBlitz5x5 extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Move Knight Cursor • Space: Jump/Capture Enemy Piece • Clear 3 Pieces • P: Pause';
  }
  setupWorld() {
    this.kx = 0; this.ky = 4;
    this.targets = [{ x: 1, y: 2, dead: false }, { x: 3, y: 1, dead: false }, { x: 4, y: 3, dead: false }];
    this.captured = 0;
  }
  update() {
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.kx = Math.min(4, this.kx + 1);
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.kx = Math.max(0, this.kx - 1);
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) this.ky = Math.min(4, this.ky + 1);
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) this.ky = Math.max(0, this.ky - 1);
    if (this.input.consumePress('Space')) {
      const t = this.targets.find(p => !p.dead && p.x === this.kx && p.y === this.ky);
      if (t) { t.dead = true; this.captured++; this.sound?.collect?.(); }
      else this.sound?.click?.();
    }
    this.reportScore(this.captured * 300);
    if (this.captured >= 3) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, this.W, this.H);
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 5; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#334155' : '#1e293b';
        ctx.fillRect(280 + x * 80, 75 + y * 80, 78, 78);
        if (x === this.kx && y === this.ky) {
          ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4;
          ctx.strokeRect(282 + x * 80, 77 + y * 80, 74, 74);
        }
        const t = this.targets.find(p => !p.dead && p.x === x && p.y === y);
        if (t) { ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(319 + x * 80, 114 + y * 80, 20, 0, Math.PI * 2); ctx.fill(); }
      }
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`CHESS BLITZ 5X5 • CAPTURED: ${this.captured}/3 • WASD: MOVE • SPACE: CAPTURE`, 20, 30);
  }
}
export default ChessBlitz5x5;
