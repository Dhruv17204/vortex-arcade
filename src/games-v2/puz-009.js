import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class EchoChessSolo extends BaseCanvas2DGame {
  getControls() {
    return 'WASD / Arrows: Move Guardian 1 Square • Leave Shadow Clones Behind • Capture All 3 Gold Targets! • Z: Undo • P: Pause';
  }

  setupWorld() {
    this.pos = { r: 4, c: 1 };
    this.shadows = [];
    this.targets = [
      { r: 4, c: 3, taken: false },
      { r: 2, c: 3, taken: false },
      { r: 1, c: 1, taken: false }
    ];
    this.history = [];
    this.msg = 'Capture all 3 gold gems without stepping on a Shadow Clone!';
  }

  tryMove(dr, dc) {
    const nr = this.pos.r + dr;
    const nc = this.pos.c + dc;
    if (nr < 0 || nr > 5 || nc < 0 || nc > 5) {
      this.msg = 'Invalid move: Board edge!';
      return false;
    }
    if (this.shadows.some((s) => s.r === nr && s.c === nc)) {
      this.msg = 'Blocked by your Shadow Clone! Choose another square or Z to undo.';
      if (this.sound?.hit) this.sound.hit();
      return false;
    }
    this.history.push({ pos: { ...this.pos }, shadows: this.shadows.map((s) => ({ ...s })), taken: this.targets.map((t) => t.taken) });
    this.shadows.push({ r: this.pos.r, c: this.pos.c });
    this.pos = { r: nr, c: nc };

    for (const t of this.targets) {
      if (!t.taken && t.r === nr && t.c === nc) {
        t.taken = true;
        this.reportScore(this.score + 400);
        if (this.sound?.score) this.sound.score();
      }
    }

    if (this.targets.every((t) => t.taken)) {
      this.finishStage(3);
    }
    return true;
  }

  update(_dt) {
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.tryMove(0, 1);
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.tryMove(0, -1);
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) this.tryMove(1, 0);
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) this.tryMove(-1, 0);
    if (this.input.consumePress('KeyZ') && this.history.length > 0) {
      const prev = this.history.pop();
      this.pos = prev.pos;
      this.shadows = prev.shadows;
      this.targets.forEach((t, i) => { t.taken = prev.taken[i]; });
    }
    if (this.input.consumePress('KeyH')) {
      this.msg = 'HINT: Right x2 -> Up x2 -> Left x2 -> Up x1!';
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(0, 0, this.W, this.H);

    const ox = 270;
    const oy = 70;
    const cell = 68;
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#e2e8f0' : '#94a3b8';
        ctx.fillRect(ox + c * cell, oy + r * cell, cell - 2, cell - 2);
      }
    }

    for (const s of this.shadows) {
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(ox + s.c * cell + cell / 2, oy + s.r * cell + cell / 2, 18, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const t of this.targets) {
      if (t.taken) continue;
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(ox + t.c * cell + cell / 2, oy + t.r * cell + cell / 2, 14, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.arc(ox + this.pos.c * cell + cell / 2, oy + this.pos.r * cell + cell / 2, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 16px Inter, sans-serif';
    const rem = this.targets.filter((t) => !t.taken).length;
    ctx.fillText(`ECHO CHESS • TARGETS LEFT: ${rem} • SHADOWS: ${this.shadows.length}`, 30, 38);
    ctx.fillStyle = '#fde047';
    ctx.fillText(this.msg, 30, 505);
  }
}

export default EchoChessSolo;
