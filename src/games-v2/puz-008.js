import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class GravityBoxPolarity extends BaseCanvas2DGame {
  getControls() {
    return 'WASD / Arrows: Rotate Room Gravity • L: Lock/Unlock Crate • Guide Crate to Green Goal • Z: Undo • P: Pause';
  }

  setupWorld() {
    this.time = 0;
    this.walls = [
      [1, 1, 1, 1, 1, 1],
      [1, 0, 0, 0, 0, 1],
      [1, 0, 1, 0, 0, 1],
      [1, 0, 0, 0, 1, 1],
      [1, 0, 0, 0, 0, 1],
      [1, 1, 1, 1, 1, 1]
    ];
    this.crate = { r: 1, c: 1 };
    this.goal = { r: 4, c: 4 };
    this.locked = false;
    this.shiftsLeft = 10;
    this.history = [];
    this.msg = 'Rotate gravity (WASD) to slide magnetic crate to the green pad!';
  }

  shiftGravity(dr, dc) {
    if (this.locked) {
      this.msg = 'Crate is magnetically LOCKED! Press L to unlock.';
      this.fx.shake(4, 0.12);
      return false;
    }
    this.history.push({ r: this.crate.r, c: this.crate.c, shifts: this.shiftsLeft });
    while (this.walls[this.crate.r + dr]?.[this.crate.c + dc] === 0) {
      this.crate.r += dr;
      this.crate.c += dc;
    }
    this.shiftsLeft--;
    const cx = 270 + this.crate.c * 68 + 34;
    const cy = 74 + this.crate.r * 68 + 34;
    this.fx.burst(cx, cy, { count: 14, colors: ['#38bdf8', '#22d3ee', '#fff'], speed: 150 });
    this.fx.ring(cx, cy, { color: '#38bdf8', maxRadius: 48 });
    this.reportScore((this.crate.r + this.crate.c) * 100);
    if (this.sound?.click) this.sound.click();

    if (this.crate.r === this.goal.r && this.crate.c === this.goal.c) {
      this.fx.burst(cx, cy, { count: 28, colors: ['#4ade80', '#facc15', '#fff'], speed: 220 });
      this.reportScore(1200 + this.shiftsLeft * 80);
      this.finishStage(this.shiftsLeft >= 5 ? 3 : 2);
    } else if (this.shiftsLeft <= 0) {
      this.failGame();
    }
    return true;
  }

  update(dt) {
    this.time += dt;
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.shiftGravity(0, 1);
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.shiftGravity(0, -1);
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) this.shiftGravity(1, 0);
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) this.shiftGravity(-1, 0);
    if (this.input.consumePress('KeyL')) {
      this.locked = !this.locked;
      this.msg = this.locked ? 'Magnetic Crate LOCKED.' : 'Magnetic Crate UNLOCKED.';
    }
    if (this.input.consumePress('KeyZ') && this.history.length > 0) {
      const prev = this.history.pop();
      this.crate = { r: prev.r, c: prev.c };
      this.shiftsLeft = prev.shifts;
    }
    if (this.input.consumePress('KeyH')) {
      this.msg = 'HINT: Shift Right (D), Down (S), Right (D)!';
    }
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    ctx.fillStyle = '#060a14'; ctx.fillRect(0, 0, w, h);
    drawNeonGrid(ctx, w, h, 70, 'rgba(56, 189, 248, 0.12)', this.time * 0.2);

    const ox = 270;
    const oy = 74;
    const cell = 68;
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        const x = ox + c * cell;
        const y = oy + r * cell;
        if (this.walls[r][c]) {
          drawBevelBlock(ctx, x + 2, y + 2, cell - 4, cell - 4, '#64748b', '#334155', 6, '#94a3b8');
        } else {
          ctx.fillStyle = '#0f172a'; ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
        }
      }
    }

    // Green Magnetic Exit Goal
    drawBevelBlock(ctx, ox + this.goal.c * cell + 8, oy + this.goal.r * cell + 8, cell - 16, cell - 16, '#4ade80', '#15803d', 8, '#bbf7d0');

    // Magnetic Crate
    const crTop = this.locked ? '#fb7185' : '#38bdf8';
    const crBot = this.locked ? '#9f1239' : '#0369a1';
    drawBevelBlock(ctx, ox + this.crate.c * cell + 10, oy + this.crate.r * cell + 10, cell - 20, cell - 20, crTop, crBot, 8, '#e0f2fe');

    ctx.fillStyle = '#fde047'; ctx.font = '700 15px Inter, sans-serif';
    ctx.fillText(this.msg, 30, 512);

    drawGlassHud(ctx, w, 'Gravity Box Polarity', [
      { text: `Shifts: ${this.shiftsLeft}`, color: '#facc15' },
      { text: this.locked ? 'LOCKED [L]' : 'FREE [L]', color: this.locked ? '#f43f5e' : '#38bdf8' },
    ], '[WASD] Gravity Shift • [L] Lock • [Z] Undo');
  }
}

export default GravityBoxPolarity;
