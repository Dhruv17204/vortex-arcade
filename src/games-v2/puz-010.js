import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class AqueductArchitect extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Move Cursor • Space: Place/Toggle Stone Channel • F: Open Sluice Flow • H: Hint • P: Pause';
  }

  setupWorld() {
    this.time = 0;
    this.rows = 4;
    this.cols = 5;
    this.grid = Array.from({ length: 4 }, () => Array(5).fill(false));
    this.grid[0][0] = true;
    this.grid[1][4] = true;
    this.grid[3][4] = true;
    this.cursor = { r: 0, c: 1 };
    this.attempts = 5;
    this.msg = 'Build stone channels from Spring (0,0) to BOTH dry villages!';
  }

  testWaterFlow() {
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
      this.fx.burst(660, 290, { count: 32, colors: ['#38bdf8', '#4ade80', '#fff'], speed: 220 });
      this.reportScore(1200 + this.attempts * 100);
      this.finishStage(this.attempts >= 3 ? 3 : 2);
    } else {
      this.attempts--;
      this.msg = `Water did not reach both villages! Attempts left: ${this.attempts}`;
      this.fx.shake(5, 0.16);
      if (this.sound?.hit) this.sound.hit();
      if (this.attempts <= 0) this.failGame();
    }
  }

  update(dt) {
    this.time += dt;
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
        this.fx.burst(230 + c * 96 + 45, 95 + r * 96 + 45, { count: 10, colors: ['#38bdf8', '#cbd5e1'], speed: 120 });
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
    const w = this.W, h = this.H;
    drawSky(ctx, w, h, '#0284c7', '#7dd3fc', '#dcfce7', { time: this.time, sun: { x: 110, y: 110, r: 38 }, clouds: 4 });
    drawParallaxHills(ctx, w, h, 0, [
      { color: '#16653444', speed: 0, baseY: 390, amp: 28, freq: 0.006 },
    ]);

    const ox = 230;
    const oy = 95;
    const cell = 96;
    drawBevelBlock(ctx, ox - 14, oy - 14, 498, 402, '#475569cc', '#1e293bcc', 14, '#cbd5e1');

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const x = ox + c * cell;
        const y = oy + r * cell;
        const isSpring = r === 0 && c === 0;
        const isVillage = (r === 1 && c === 4) || (r === 3 && c === 4);
        const top = isSpring ? '#0ea5e9' : (isVillage ? '#22c55e' : (this.grid[r][c] ? '#38bdf8' : '#334155'));
        const bot = isSpring ? '#0369a1' : (isVillage ? '#15803d' : (this.grid[r][c] ? '#0284c7' : '#1e293b'));
        drawBevelBlock(ctx, x + 3, y + 3, cell - 10, cell - 10, top, bot, 10, isSpring || this.grid[r][c] ? '#bae6fd' : '#475569');
        if (isSpring) { ctx.fillStyle = '#fff'; ctx.font = '800 12px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('SPRING', x + 46, y + 50); }
        if (isVillage) { ctx.fillStyle = '#fff'; ctx.font = '800 12px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('VILLAGE', x + 46, y + 50); }

        if (this.cursor.r === r && this.cursor.c === c) {
          ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.roundRect(x + 2, y + 2, cell - 8, cell - 8, 10); ctx.stroke();
        }
      }
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#0f172a'; ctx.font = '800 16px Inter, sans-serif';
    ctx.fillText(this.msg, 225, 512);

    drawGlassHud(ctx, w, 'Aqueduct Architect', [
      { text: `Sluice Tests: ${this.attempts}`, color: '#38bdf8' },
    ], '[WASD] Cursor • [SPACE] Place Stone • [F] Test Flow');
  }
}

export default AqueductArchitect;
