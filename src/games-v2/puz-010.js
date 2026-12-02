import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class AqueductArchitect extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Move Cursor • Space: Place/Toggle Stone Channel • F: Open Sluice Flow • H: Hint • P: Pause';
  }

  setupWorld() {
    // 5 cols x 4 rows; source at (0,0), villages at (1,4) and (3,4)
    this.rows = 4;
    this.cols = 5;
    this.grid = Array.from({ length: 4 }, () => Array(5).fill(false));
    this.grid[0][0] = true; // Spring
    this.grid[1][4] = true; // Village A
    this.grid[3][4] = true; // Village B
    this.cursor = { r: 0, c: 1 };
    this.attempts = 5;
    this.msg = 'Build stone channels from Spring (0,0) to BOTH dry villages!';
  }

  testWaterFlow() {
    // BFS from (0,0)
    const visited = new Set(['0,0']);
    const q = [[0, 0]];
    while (q.length > 0) {
      const [r, c] = q.shift();
      for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const nr = r + dr;
        const nc = c + dc;
        const key = `${nr},${nc}`;
        if (nr >= 0 && nr < this.rows && nc >= 0 && nc < this.cols && this.grid[nr][nc] && !visited.has(key)) {
          visited.add(key);
          q.push([nr, nc]);
        }
      }
    }
    const v1 = visited.has('1,4');
    const v2 = visited.has('3,4');
    if (v1 && v2) {
      this.reportScore(1200 + this.attempts * 100);
      this.finishStage(this.attempts >= 3 ? 3 : 2);
    } else {
      this.attempts--;
      this.msg = `Water did not reach both villages! Attempts left: ${this.attempts}`;
      if (this.sound?.hit) this.sound.hit();
      if (this.attempts <= 0) this.failGame();
    }
  }

  update(_dt) {
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.cursor.c = Math.min(4, this.cursor.c + 1);
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.cursor.c = Math.max(0, this.cursor.c - 1);
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) this.cursor.r = Math.min(3, this.cursor.r + 1);
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) this.cursor.r = Math.max(0, this.cursor.r - 1);

    if (this.input.consumePress('Space') || this.input.consumePress('KeyE')) {
      const { r, c } = this.cursor;
      if ((r === 0 && c === 0) || (r === 1 && c === 4) || (r === 3 && c === 4)) {
        this.msg = 'Cannot remove Spring or Village tiles!';
      } else {
        this.grid[r][c] = !this.grid[r][c];
        if (this.sound?.click) this.sound.click();
      }
    }

    if (this.input.consumePress('KeyF') || this.input.consumePress('Enter')) {
      this.testWaterFlow();
    }

    if (this.input.consumePress('KeyH')) {
      this.msg = 'HINT: Connect across Row 1 to Village (1,4), then down Col 4 to (3,4)!';
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, this.W, this.H);

    const ox = 230;
    const oy = 95;
    const cell = 96;
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const x = ox + c * cell;
        const y = oy + r * cell;
        const isSpring = r === 0 && c === 0;
        const isVillage = (r === 1 && c === 4) || (r === 3 && c === 4);
        ctx.fillStyle = isSpring ? '#0284c7' : (isVillage ? '#22c55e' : (this.grid[r][c] ? '#38bdf8' : '#334155'));
        ctx.fillRect(x, y, cell - 6, cell - 6);
        if (this.cursor.r === r && this.cursor.c === c) {
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 4;
          ctx.strokeRect(x, y, cell - 6, cell - 6);
        }
      }
    }

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText(`AQUEDUCT ARCHITECT • SLUICE TESTS LEFT: ${this.attempts} • F: TEST FLOW`, 30, 38);
    ctx.fillStyle = '#fde047';
    ctx.fillText(this.msg, 30, 505);
  }
}

export default AqueductArchitect;
