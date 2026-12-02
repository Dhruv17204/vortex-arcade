import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class HexaSnap extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Move Hex Cursor • Space: Snap 3-Hex Cluster • Complete 3 Lines to Win • Z: Undo • H: Hint • P: Pause';
  }

  setupWorld() {
    // 5x5 hex-offset grid; pre-fill rows partially so 3 clusters complete 3 lines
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
      if (this.sound?.hit) this.sound.hit();
      return false;
    }
    this.history.push({ grid: this.grid.map((row) => [...row]), linesCleared: this.linesCleared });
    this.grid[r][c] = 1;
    this.grid[r][c + 1] = 1;
    this.grid[r][c + 2] = 1;
    if (this.sound?.click) this.sound.click();

    for (let rr = 0; rr < 5; rr++) {
      if (this.grid[rr].every((v) => v === 1)) {
        this.grid[rr].fill(0);
        this.linesCleared++;
        this.reportScore(this.score + 400);
        if (this.sound?.score) this.sound.score();
      }
    }

    if (this.linesCleared >= this.targetLines) {
      this.finishStage(3);
    }
    return true;
  }

  update(_dt) {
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

  draw(ctx) {
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(0, 0, this.W, this.H);

    const ox = 260;
    const oy = 110;
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const x = ox + c * 74 + (r % 2) * 26;
        const y = oy + r * 64;
        ctx.fillStyle = this.grid[r][c] ? '#f472b6' : '#312e81';
        ctx.beginPath();
        ctx.arc(x, y, 28, 0, Math.PI * 2);
        ctx.fill();
        if (this.cursor.r === r && c >= this.cursor.c && c <= this.cursor.c + 2) {
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      }
    }

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText(`HEXA SNAP • LINES: ${this.linesCleared}/${this.targetLines}`, 30, 38);
    ctx.fillStyle = '#fde047';
    ctx.fillText(this.msg, 30, 505);
  }
}

export default HexaSnap;
