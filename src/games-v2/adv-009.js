import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class CinderAndSteel extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Move • W/Up: Jump • F: Grapple Swing • Space: Heavy Hammer • Shift: Parry • P: Pause';
  }

  setupWorld() {
    this.px = 80;
    this.py = 380;
    this.vy = 0;
    this.grounded = true;
    this.parryTimer = 0;
    this.hp = 100;
    this.automata = [
      { x: 380, y: 380, hp: 3, alive: true },
      { x: 680, y: 380, hp: 3, alive: true }
    ];
    this.vats = [{ x: 250, w: 70 }, { x: 520, w: 70 }];
  }

  update(dt) {
    if (this.parryTimer > 0) this.parryTimer -= dt;
    const move = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.px = Math.max(25, Math.min(this.W - 25, this.px + move * 220 * dt));

    if (this.input.consumePress('KeyW') && this.grounded) {
      this.vy = -440;
      this.grounded = false;
    }
    if (this.input.consumePress('KeyF')) {
      this.px = Math.min(this.W - 40, this.px + 130);
      this.vy = -260;
      this.grounded = false;
      if (this.sound?.jump) this.sound.jump();
    }
    if (this.input.consumePress('ShiftLeft')) {
      this.parryTimer = 0.45;
    }
    if (this.input.consumePress('Space')) {
      for (const a of this.automata) {
        if (a.alive && Math.abs(a.x - this.px) < 64) {
          a.hp--;
          if (a.hp <= 0) { a.alive = false; this.reportScore(this.score + 400); }
          else this.reportScore(this.score + 100);
          if (this.sound?.hit) this.sound.hit();
        }
      }
    }

    this.vy += 980 * dt;
    this.py += this.vy * dt;
    if (this.py >= 380) {
      this.py = 380;
      this.vy = 0;
      this.grounded = true;
    }

    // Molten vat check
    for (const v of this.vats) {
      if (this.py >= 376 && this.px > v.x && this.px < v.x + v.w) {
        this.hp = Math.max(0, this.hp - 40 * dt);
      }
    }

    for (const a of this.automata) {
      if (!a.alive) continue;
      if (Math.abs(a.x - this.px) < 28 && this.parryTimer <= 0) {
        this.hp = Math.max(0, this.hp - 16 * dt);
      }
    }

    if (this.automata.every((a) => !a.alive)) {
      this.finishStage(this.hp >= 60 ? 3 : 2);
    } else if (this.hp <= 0) {
      this.failGame();
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, this.W, this.H);

    // Foundry floor & molten vats
    ctx.fillStyle = '#3f3f46';
    ctx.fillRect(0, 400, this.W, 140);
    for (const v of this.vats) {
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(v.x, 398, v.w, 24);
    }

    for (const a of this.automata) {
      if (!a.alive) continue;
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(a.x - 18, a.y - 38, 36, 56);
    }

    ctx.fillStyle = this.parryTimer > 0 ? '#38bdf8' : '#facc15';
    ctx.fillRect(this.px - 14, this.py - 32, 28, 48);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 15px Inter, sans-serif';
    ctx.fillText(`FORGE HP: ${Math.round(this.hp)}% • F: Grapple • Space: Hammer • Shift: Parry`, 20, 30);
  }
}

export default CinderAndSteel;
