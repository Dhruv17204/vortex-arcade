import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class LaserBounceMini extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Move Cursor • Space: Rotate 45° Mirror (/ or \\) • Guide Beam to Exit Crystal • Z: Undo • P: Pause';
  }

  setupWorld() {
    this.time = 0;
    this.mirrors = Array.from({ length: 5 }, () => Array(5).fill(0));
    this.blocked = new Set(['2,0', '2,2', '0,4']);
    this.cursor = { r: 2, c: 1 };
    this.history = [];
    this.beamPath = [];
    this.msg = 'Rotate 45° mirrors to steer the laser around the block into the cyan crystal!';
    this.traceBeam();
  }

  traceBeam() {
    this.beamPath = [[2, 0]];
    let r = 2, c = 0, dr = 0, dc = 1, hitCrystal = false;
    for (let step = 0; step < 20; step++) {
      r += dr; c += dc;
      if (r < 0 || r >= 5 || c < 0 || c >= 5) break;
      this.beamPath.push([r, c]);
      if (r === 2 && c === 2) break;
      if (r === 0 && c === 4) { hitCrystal = true; break; }
      const m = this.mirrors[r][c];
      if (m === 1) { const ndr = -dc, ndc = -dr; dr = ndr; dc = ndc; }
      else if (m === 2) { const ndr = dc, ndc = dr; dr = ndr; dc = ndc; }
    }
    return hitCrystal;
  }

  rotateCell() {
    const { r, c } = this.cursor;
    if (this.blocked.has(`${r},${c}`)) {
      this.msg = 'Invalid: Cannot place mirror on Emitter, Wall, or Crystal!';
      this.fx.shake(4, 0.12);
      return;
    }
    this.history.push({ r, c, val: this.mirrors[r][c] });
    this.mirrors[r][c] = (this.mirrors[r][c] + 1) % 3;
    this.fx.burst(290 + c * 74 + 35, 92 + r * 74 + 35, { count: 10, colors: ['#facc15', '#38bdf8'], speed: 120 });
    if (this.sound?.click) this.sound.click();

    if (this.traceBeam()) {
      this.fx.burst(290 + 4 * 74 + 35, 92 + 35, { count: 28, colors: ['#22d3ee', '#f43f5e', '#fff'], speed: 220 });
      this.reportScore(1200);
      this.finishStage(3);
    }
  }

  update(dt) {
    this.time += dt;
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.cursor.c = Math.min(4, this.cursor.c + 1);
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.cursor.c = Math.max(0, this.cursor.c - 1);
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) this.cursor.r = Math.min(4, this.cursor.r + 1);
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) this.cursor.r = Math.max(0, this.cursor.r - 1);
    if (this.input.consumePress('Space')) this.rotateCell();
    if (this.input.consumePress('KeyZ') && this.history.length > 0) {
      const h = this.history.pop();
      this.mirrors[h.r][h.c] = h.val;
      this.traceBeam();
    }
    if (this.input.consumePress('KeyH')) this.msg = 'HINT: Set / mirrors at (2,1) and (0,1)!';
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    ctx.fillStyle = '#050816'; ctx.fillRect(0, 0, w, h);
    drawNeonGrid(ctx, w, h, 80, 'rgba(34, 211, 238, 0.14)', this.time * 0.25);

    const ox = 290, oy = 92, cell = 74;
    drawBevelBlock(ctx, ox - 14, oy - 14, 5 * cell + 24, 5 * cell + 24, '#0f172a', '#020617', 14, '#22d3ee');

    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const x = ox + c * cell, y = oy + r * cell;
        if (r === 2 && c === 2) {
          drawBevelBlock(ctx, x, y, cell - 4, cell - 4, '#64748b', '#334155', 8, '#94a3b8');
        } else if (r === 0 && c === 4) {
          drawBevelBlock(ctx, x, y, cell - 4, cell - 4, '#0891b2', '#0e7490', 8, '#a5f3fc');
          drawOrb(ctx, x + (cell - 4) / 2, y + (cell - 4) / 2, 16, '#e0f2fe', '#22d3ee', '#0369a1');
        } else if (r === 2 && c === 0) {
          drawBevelBlock(ctx, x, y, cell - 4, cell - 4, '#dc2626', '#7f1d1d', 8, '#fca5a5');
        } else {
          drawBevelBlock(ctx, x, y, cell - 4, cell - 4, '#1e293b', '#0f172a', 8);
        }

        const m = this.mirrors[r][c];
        if (m > 0) {
          ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
          ctx.beginPath();
          if (m === 1) { ctx.moveTo(x + 14, y + cell - 18); ctx.lineTo(x + cell - 18, y + 14); }
          else { ctx.moveTo(x + 14, y + 14); ctx.lineTo(x + cell - 18, y + cell - 18); }
          ctx.stroke();
        }
        if (this.cursor.r === r && this.cursor.c === c) {
          ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.roundRect(x - 1, y - 1, cell - 2, cell - 2, 8); ctx.stroke();
        }
      }
    }

    // Glowing Dual-Layer Laser Beam
    const trace = () => {
      ctx.beginPath();
      this.beamPath.forEach(([r, c], i) => {
        const bx = ox + c * cell + (cell - 4) / 2, by = oy + r * cell + (cell - 4) / 2;
        if (i === 0) ctx.moveTo(bx, by); else ctx.lineTo(bx, by);
      });
    };
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.45)'; ctx.lineWidth = 10; trace(); ctx.stroke();
    ctx.strokeStyle = '#ffe4e6'; ctx.lineWidth = 3.5; trace(); ctx.stroke();

    ctx.fillStyle = '#fde047'; ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText(this.msg, 30, 505);

    drawGlassHud(ctx, w, 'Laser Bounce Mini', [
      { text: '5×5 Optics Lab', color: '#22d3ee' },
    ], '[WASD] Move • [SPACE] Rotate Mirror • [Z] Undo');
  }
}

export default LaserBounceMini;
