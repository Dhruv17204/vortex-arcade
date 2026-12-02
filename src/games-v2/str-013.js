import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class MiniHexSkirmish extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Move Commander • Space: Capture Node / Strike • Claim 4 Strategic Hexes • P: Pause';
  }
  setupWorld() {
    this.px = 0; this.py = 1; this.captured = 0;
    this.targets = [{ x: 2, y: 0, done: false }, { x: 2, y: 2, done: false }, { x: 4, y: 1, done: false }, { x: 5, y: 1, done: false }];
  }
  update() {
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.px = Math.min(5, this.px + 1);
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.px = Math.max(0, this.px - 1);
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) this.py = Math.min(2, this.py + 1);
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) this.py = Math.max(0, this.py - 1);
    if (this.input.consumePress('Space')) {
      const t = this.targets.find(x => !x.done && x.x === this.px && x.y === this.py);
      if (t) { t.done = true; this.captured++; this.sound?.collect?.(); }
      else this.sound?.click?.();
    }
    this.reportScore(this.captured * 250);
    if (this.captured >= 4) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, this.W, this.H);
    for (let y = 0; y < 3; y++) {
      for (let x = 0; x < 6; x++) {
        const cx = 150 + x * 120; const cy = 150 + y * 110;
        ctx.strokeStyle = (x === this.px && y === this.py) ? '#38bdf8' : '#334155';
        ctx.lineWidth = (x === this.px && y === this.py) ? 4 : 2;
        ctx.beginPath(); ctx.arc(cx, cy, 40, 0, Math.PI * 2); ctx.stroke();
        const t = this.targets.find(k => k.x === x && k.y === y);
        if (t) {
          ctx.fillStyle = t.done ? '#22c55e' : '#f59e0b';
          ctx.beginPath(); ctx.arc(cx, cy, 16, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`MINI HEX SKIRMISH • CAPTURED: ${this.captured}/4 • WASD: MOVE • SPACE: CAPTURE`, 20, 30);
  }
}
export default MiniHexSkirmish;
