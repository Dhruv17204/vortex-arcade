import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class BladeParryArena extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Footwork • E / Shift: Timed Parry • Space: Riposte Strike • Defeat Duelist • P: Pause';
  }

  setupWorld() {
    this.px = 280;
    this.py = 360;
    this.hp = 100;
    this.parryTimer = 0;
    this.riposteWindow = 0;
    this.enemy = { x: 660, hp: 100, windup: 1.4, attacking: false, stunned: 0 };
    this.blossoms = Array.from({ length: 24 }, (_, i) => ({ x: (i * 41) % 960, y: (i * 29) % 540 }));
  }

  update(dt) {
    if (this.parryTimer > 0) this.parryTimer -= dt;
    if (this.riposteWindow > 0) this.riposteWindow -= dt;

    const move = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.px = Math.max(80, Math.min(this.enemy.x - 42, this.px + move * 220 * dt));

    if (this.input.consumePress('KeyE') || this.input.consumePress('ShiftLeft')) {
      this.parryTimer = 0.35;
      if (this.sound?.click) this.sound.click();
    }

    if (this.input.consumePress('Space') && Math.abs(this.enemy.x - this.px) < 95) {
      const dmg = this.enemy.stunned > 0 ? 34 : 12;
      this.enemy.hp = Math.max(0, this.enemy.hp - dmg);
      this.reportScore(this.score + dmg * 10);
      if (this.sound?.hit) this.sound.hit();
    }

    // Enemy AI duel cadence
    if (this.enemy.stunned > 0) {
      this.enemy.stunned -= dt;
    } else {
      const dist = this.enemy.x - this.px;
      if (dist > 72) {
        this.enemy.x -= 120 * dt;
      } else {
        this.enemy.windup -= dt;
        if (this.enemy.windup <= 0) {
          if (this.parryTimer > 0) {
            this.enemy.stunned = 1.8;
            this.riposteWindow = 1.8;
            this.reportScore(this.score + 200);
            if (this.sound?.score) this.sound.score();
          } else {
            this.hp = Math.max(0, this.hp - 22);
            if (this.sound?.hit) this.sound.hit();
          }
          this.enemy.windup = 1.5;
        }
      }
    }

    for (const b of this.blossoms) {
      b.y = (b.y + 45 * dt) % this.H;
      b.x = (b.x + 18 * dt) % this.W;
    }

    if (this.enemy.hp <= 0) {
      this.finishStage(this.hp >= 70 ? 3 : 2);
    } else if (this.hp <= 0) {
      this.failGame();
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#1e1b2e';
    ctx.fillRect(0, 0, this.W, this.H);

    for (const b of this.blossoms) {
      ctx.fillStyle = '#f9a8d4';
      ctx.fillRect(b.x, b.y, 5, 5);
    }

    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 390, this.W, 150);

    // Player
    ctx.fillStyle = this.parryTimer > 0 ? '#38bdf8' : '#f8fafc';
    ctx.fillRect(this.px - 16, this.py - 32, 32, 62);

    // Enemy Duelist
    ctx.fillStyle = this.enemy.stunned > 0 ? '#facc15' : (this.enemy.windup < 0.4 ? '#fb923c' : '#ef4444');
    ctx.fillRect(this.enemy.x - 16, this.py - 32, 32, 62);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 15px Inter, sans-serif';
    ctx.fillText(`PLAYER HP: ${Math.round(this.hp)}% • DUELIST HP: ${Math.round(this.enemy.hp)}%`, 20, 30);
    ctx.fillText(`${this.enemy.stunned > 0 ? 'STUNNED! PRESS SPACE TO RIPOSTE!' : (this.enemy.windup < 0.45 ? 'INCOMING STRIKE — PARRY (E/SHIFT)!' : 'A/D: Close Distance • Space: Strike')}`, 20, 56);
  }
}

export default BladeParryArena;
