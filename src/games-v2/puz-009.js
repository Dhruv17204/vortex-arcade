import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawOrb, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class EchoChessSolo extends BaseCanvas2DGame {
  getControls() {
    return 'WASD / Arrows: Move Guardian 1 Square • Leave Shadow Clones Behind • Capture All 3 Gold Targets! • Z: Undo • P: Pause';
  }

  setupWorld() {
    this.time = 0;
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
      this.fx.shake(4, 0.12);
      return false;
    }
    if (this.shadows.some((s) => s.r === nr && s.c === nc)) {
      this.msg = 'Blocked by your Shadow Clone! Choose another square or Z to undo.';
      this.fx.shake(4, 0.12);
      if (this.sound?.hit) this.sound.hit();
      return false;
    }
    this.history.push({ pos: { ...this.pos }, shadows: this.shadows.map((s) => ({ ...s })), taken: this.targets.map((t) => t.taken) });
    this.shadows.push({ r: this.pos.r, c: this.pos.c });
    this.pos = { r: nr, c: nc };
    const cx = 270 + nc * 68 + 34;
    const cy = 72 + nr * 68 + 34;
    this.fx.burst(cx, cy, { count: 10, colors: ['#38bdf8', '#a855f7'], speed: 120 });

    for (const t of this.targets) {
      if (!t.taken && t.r === nr && t.c === nc) {
        t.taken = true;
        this.fx.burst(cx, cy, { count: 22, colors: ['#facc15', '#fef08a', '#fff'], speed: 190 });
        this.fx.floatText(cx, cy - 26, '+400 GEM!', '#facc15', 16);
        this.reportScore(this.score + 400);
        if (this.sound?.score) this.sound.score();
      }
    }

    if (this.targets.every((t) => t.taken)) {
      this.finishStage(3);
    }
    return true;
  }

  update(dt) {
    this.time += dt;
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
    const w = this.W, h = this.H;
    drawSky(ctx, w, h, '#090d24', '#1e1b4b', '#312e81', { time: this.time, stars: 38 });

    const ox = 270;
    const oy = 72;
    const cell = 68;
    drawBevelBlock(ctx, ox - 10, oy - 10, 428, 428, '#475569', '#0f172a', 12, '#64748b');
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        const x = ox + c * cell, y = oy + r * cell;
        const light = (r + c) % 2 === 0;
        drawBevelBlock(ctx, x + 2, y + 2, cell - 4, cell - 4, light ? '#f8fafc' : '#94a3b8', light ? '#cbd5e1' : '#64748b', 6);
      }
    }

    for (const s of this.shadows) {
      drawOrb(ctx, ox + s.c * cell + cell / 2, oy + s.r * cell + cell / 2, 18, '#a855f7', '#4c1d95', '#1e1b4b');
    }

    for (const t of this.targets) {
      if (t.taken) continue;
      drawOrb(ctx, ox + t.c * cell + cell / 2, oy + t.r * cell + cell / 2 + Math.sin(this.time * 4) * 3, 15, '#fef08a', '#facc15', '#b45309');
    }

    drawCharacterSprite(ctx, ox + this.pos.c * cell + cell / 2, oy + this.pos.r * cell + cell / 2 + 4, {
      scale: 0.9,
      bodyCol: '#2563eb',
      trimCol: '#0f172a',
      hat: 'crown',
      shadow: false,
    });

    ctx.fillStyle = '#fde047'; ctx.font = '700 15px Inter, sans-serif';
    ctx.fillText(this.msg, 30, 514);

    const rem = this.targets.filter((t) => !t.taken).length;
    drawGlassHud(ctx, w, 'Echo Chess Solo', [
      { text: `Gems Left: ${rem}`, color: '#facc15' },
      { text: `Shadows: ${this.shadows.length}`, color: '#c084fc' },
    ], '[WASD] Move • [Z] Undo • [H] Hint');
  }
}

export default EchoChessSolo;
