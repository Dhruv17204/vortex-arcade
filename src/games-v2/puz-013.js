import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawGlassHud } from '../shared/v2/visual-fx.js';

export class HexaSnap extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Move Hex Cursor • Space: Snap 3-Hex Cluster • Complete 3 Lines to Win • Z: Undo • H: Hint • P: Pause';
  }

  setupWorld() {
    this.time = 0;
    this.grid = Array.from({ length: 5 }, () => Array(5).fill(0));
    this.grid[0] = [1, 1, 0, 0, 0];
    this.grid[1] = [1, 1, 0, 0, 0];
    this.grid[2] = [1, 1, 0, 0, 0];
    this.cursor = { r: 0, c: 2 };
    this.linesCleared = 0;
    this.targetLines = 3;
    this.history = [];
    this.msg = 'Snap 3-hex horizontal clusters to complete 3 radiating lines!';
  }

  snapCluster() {
    const { r, c } = this.cursor;
    if (c + 2 >= 5 || this.grid[r][c] || this.grid[r][c + 1] || this.grid[r][c + 2]) {
      this.msg = 'Invalid placement: Out of bounds or hex occupied!';
      this.fx.shake(4, 0.12);
      if (this.sound?.hit) this.sound.hit();
      return false;
    }
    this.history.push({ grid: this.grid.map((row) => [...row]), linesCleared: this.linesCleared });
    this.grid[r][c] = 1;
    this.grid[r][c + 1] = 1;
    this.grid[r][c + 2] = 1;
    const ox = 260 + c * 74 + (r % 2) * 26;
    const oy = 115 + r * 64;
    this.fx.burst(ox + 74, oy, { count: 16, colors: ['#f472b6', '#38bdf8', '#facc15'], speed: 170 });
    if (this.sound?.click) this.sound.click();

    for (let rr = 0; rr < 5; rr++) {
      if (this.grid[rr].every((v) => v === 1)) {
        this.grid[rr].fill(0);
        this.linesCleared++;
        this.fx.ring(410, 115 + rr * 64, { color: '#4ade80', maxRadius: 120 });
        this.fx.floatText(410, 115 + rr * 64, 'HEX LINE CLEAR +400!', '#4ade80', 18);
        this.reportScore(this.score + 400);
        if (this.sound?.score) this.sound.score();
      }
    }

    if (this.linesCleared >= this.targetLines) {
      this.finishStage(3);
    }
    return true;
  }

  update(dt) {
    this.time += dt;
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.cursor.c = Math.min(4, this.cursor.c + 1);
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.cursor.c = Math.max(0, this.cursor.c - 1);
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) this.cursor.r = Math.min(4, this.cursor.r + 1);
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) this.cursor.r = Math.max(0, this.cursor.r - 1);
    if (this.input.consumePress('Space')) this.snapCluster();
    if (this.input.consumePress('KeyZ') && this.history.length > 0) {
      const prev = this.history.pop();
      this.grid = prev.grid;
      this.linesCleared = prev.linesCleared;
    }
    if (this.input.consumePress('KeyH')) this.msg = 'HINT: Snap clusters at Col 2 on Rows 0, 1, and 2!';
  }

  _drawHex(ctx, cx, cy, r, fill, stroke, lw = 2) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 6;
      const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    drawSky(ctx, w, h, '#090d24', '#1e1b4b', '#312e81', { time: this.time, stars: 36 });

    const ox = 275;
    const oy = 118;
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const x = ox + c * 74 + (r % 2) * 26;
        const y = oy + r * 64;
        const active = this.grid[r][c];
        const sel = this.cursor.r === r && c >= this.cursor.c && c <= this.cursor.c + 2;
        this._drawHex(ctx, x, y, 32, active ? '#ec4899' : '#1e1b4b', sel ? '#facc15' : (active ? '#fbcfe8' : '#4338ca'), sel ? 4 : 2);
      }
    }

    ctx.fillStyle = '#fde047'; ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText(this.msg, 30, 505);

    drawGlassHud(ctx, w, 'Hexa Snap', [
      { text: `Lines ${this.linesCleared}/${this.targetLines}`, color: '#f472b6' },
    ], '[WASD] Move • [SPACE] Snap 3-Hex Cluster • [Z] Undo');
  }
}

export default HexaSnap;
