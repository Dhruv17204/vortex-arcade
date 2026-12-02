import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class GravityBoxPolarity extends BaseCanvas2DGame {
  getControls() {
    return 'WASD / Arrows: Rotate Room Gravity • L: Lock/Unlock Crate • Guide Crate to Green Goal • Z: Undo • P: Pause';
  }

  setupWorld() {
    // 6x6 chamber: 1 = wall, 0 = empty, G = goal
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
      return false;
    }
    this.history.push({ r: this.crate.r, c: this.crate.c, shifts: this.shiftsLeft });
    while (this.walls[this.crate.r + dr]?.[this.crate.c + dc] === 0) {
      this.crate.r += dr;
      this.crate.c += dc;
    }
    this.shiftsLeft--;
    this.reportScore((this.crate.r + this.crate.c) * 100);
    if (this.sound?.click) this.sound.click();

    if (this.crate.r === this.goal.r && this.crate.c === this.goal.c) {
      this.reportScore(1200 + this.shiftsLeft * 80);
      this.finishStage(this.shiftsLeft >= 5 ? 3 : 2);
    } else if (this.shiftsLeft <= 0) {
      this.failGame();
    }
    return true;
  }

  update(_dt) {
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
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, this.W, this.H);

    const ox = 270;
    const oy = 70;
    const cell = 68;
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        const x = ox + c * cell;
        const y = oy + r * cell;
        ctx.fillStyle = this.walls[r][c] ? '#475569' : '#1e293b';
        ctx.fillRect(x, y, cell - 2, cell - 2);
      }
    }

    // Goal
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(ox + this.goal.c * cell + 8, oy + this.goal.r * cell + 8, cell - 18, cell - 18);

    // Crate
    ctx.fillStyle = this.locked ? '#f43f5e' : '#38bdf8';
    ctx.fillRect(ox + this.crate.c * cell + 10, oy + this.crate.r * cell + 10, cell - 22, cell - 22);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText(`GRAVITY BOX • SHIFTS LEFT: ${this.shiftsLeft} • L: ${this.locked ? 'LOCKED' : 'FREE'}`, 30, 38);
    ctx.fillStyle = '#fde047';
    ctx.fillText(this.msg, 30, 505);
  }
}

export default GravityBoxPolarity;
