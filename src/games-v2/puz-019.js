import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class LaserBounceMini extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Move Cursor • Space: Rotate 45° Mirror (/ or \\) • Guide Beam to Exit Crystal • Z: Undo • P: Pause';
  }

  setupWorld() {
    // 5x5 grid: Emitter at (2,0) firing Right; Blocker at (2,2); Crystal at (0,4)
    // Solution: place '/' at (2,1) -> bounces Up to (0,1), and '/' at (0,1) -> bounces Right to (0,4)!
    this.mirrors = Array.from({ length: 5 }, () => Array(5).fill(0)); // 0=none, 1='/', 2='\'
    this.blocked = new Set(['2,0', '2,2', '0,4']);
    this.cursor = { r: 2, c: 1 };
    this.history = [];
    this.beamPath = [];
    this.msg = 'Rotate 45° mirrors to steer the laser around the block into the cyan crystal!';
    this.traceBeam();
  }

  traceBeam() {
    this.beamPath = [[2, 0]];
    let r = 2;
    let c = 0;
    let dr = 0;
    let dc = 1;
    let hitCrystal = false;
    for (let step = 0; step < 20; step++) {
      r += dr;
      c += dc;
      if (r < 0 || r >= 5 || c < 0 || c >= 5) break;
      this.beamPath.push([r, c]);
      if (r === 2 && c === 2) break; // Blocker
      if (r === 0 && c === 4) { hitCrystal = true; break; }
      const m = this.mirrors[r][c];
      if (m === 1) { // '/'
        const ndr = -dc;
        const ndc = -dr;
        dr = ndr; dc = ndc;
      } else if (m === 2) { // '\'
        const ndr = dc;
        const ndc = dr;
        dr = ndr; dc = ndc;
      }
    }
    return hitCrystal;
  }

  rotateCell() {
    const { r, c } = this.cursor;
    if (this.blocked.has(`${r},${c}`)) {
      this.msg = 'Invalid: Cannot place mirror on Emitter, Wall, or Crystal!';
      return;
    }
    this.history.push({ r, c, val: this.mirrors[r][c] });
    this.mirrors[r][c] = (this.mirrors[r][c] + 1) % 3;
    if (this.sound?.click) this.sound.click();

    if (this.traceBeam()) {
      this.reportScore(1200);
      this.finishStage(3);
    }
  }

  update(_dt) {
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
    ctx.fillStyle = '#050816';
    ctx.fillRect(0, 0, this.W, this.H);

    const ox = 290;
    const oy = 90;
    const cell = 74;
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const x = ox + c * cell;
        const y = oy + r * cell;
        ctx.fillStyle = (r === 2 && c === 2) ? '#475569' : ((r === 0 && c === 4) ? '#22d3ee' : ((r === 2 && c === 0) ? '#ef4444' : '#0f172a'));
        ctx.fillRect(x, y, cell - 4, cell - 4);
        const m = this.mirrors[r][c];
        if (m > 0) {
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 4;
          ctx.beginPath();
          if (m === 1) { ctx.moveTo(x + 12, y + cell - 16); ctx.lineTo(x + cell - 16, y + 12); }
          else { ctx.moveTo(x + 12, y + 12); ctx.lineTo(x + cell - 16, y + cell - 16); }
          ctx.stroke();
        }
        if (this.cursor.r === r && this.cursor.c === c) {
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 3;
          ctx.strokeRect(x, y, cell - 4, cell - 4);
        }
      }
    }

    // Beam
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    this.beamPath.forEach(([r, c], i) => {
      const bx = ox + c * cell + (cell - 4) / 2;
      const by = oy + r * cell + (cell - 4) / 2;
      if (i === 0) ctx.moveTo(bx, by);
      else ctx.lineTo(bx, by);
    });
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText('LASER BOUNCE MINI', 30, 38);
    ctx.fillStyle = '#fde047';
    ctx.fillText(this.msg, 30, 505);
  }
}

export default LaserBounceMini;
