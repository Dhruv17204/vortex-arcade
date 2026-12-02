import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class BramblewoodHollow extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Explore Forest • E: Lantern Spirit Reveal • Space: Boomerang Leaf Blade • P: Pause';
  }

  setupWorld() {
    this.px = 480;
    this.py = 270;
    this.facing = 0;
    this.lanternTimer = 0;
    this.blade = null;
    this.spiritsSaved = 0;
    this.spirits = [
      { x: 160, y: 120, revealed: false, saved: false },
      { x: 780, y: 140, revealed: false, saved: false },
      { x: 200, y: 420, revealed: false, saved: false },
      { x: 760, y: 410, revealed: false, saved: false }
    ];
    this.wraiths = [
      { x: 320, y: 200, hp: 2, alive: true },
      { x: 640, y: 340, hp: 2, alive: true }
    ];
  }

  update(dt) {
    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    if (mx !== 0 || my !== 0) {
      this.facing = Math.atan2(my, mx);
      this.px = Math.max(30, Math.min(this.W - 30, this.px + mx * 210 * dt));
      this.py = Math.max(30, Math.min(this.H - 30, this.py + my * 210 * dt));
    }

    if (this.input.consumePress('KeyE')) {
      this.lanternTimer = 2.2;
      if (this.sound?.click) this.sound.click();
    }
    if (this.lanternTimer > 0) this.lanternTimer -= dt;

    if (this.input.consumePress('Space') && !this.blade) {
      this.blade = { x: this.px, y: this.py, vx: Math.cos(this.facing) * 440, vy: Math.sin(this.facing) * 440, t: 0 };
      if (this.sound?.jump) this.sound.jump();
    }

    if (this.blade) {
      this.blade.t += dt;
      if (this.blade.t < 0.35) {
        this.blade.x += this.blade.vx * dt;
        this.blade.y += this.blade.vy * dt;
      } else {
        const dx = this.px - this.blade.x;
        const dy = this.py - this.blade.y;
        const d = Math.hypot(dx, dy);
        if (d < 20 || this.blade.t > 1.2) {
          this.blade = null;
        } else {
          this.blade.x += (dx / d) * 460 * dt;
          this.blade.y += (dy / d) * 460 * dt;
        }
      }
      if (this.blade) {
        for (const w of this.wraiths) {
          if (w.alive && Math.hypot(w.x - this.blade.x, w.y - this.blade.y) < 24) {
            w.hp--;
            if (w.hp <= 0) { w.alive = false; this.reportScore(this.score + 250); }
            if (this.sound?.hit) this.sound.hit();
          }
        }
      }
    }

    for (const s of this.spirits) {
      if (s.saved) continue;
      if (this.lanternTimer > 0 && Math.hypot(s.x - this.px, s.y - this.py) < 160) {
        s.revealed = true;
      }
      if (s.revealed && Math.hypot(s.x - this.px, s.y - this.py) < 32) {
        s.saved = true;
        this.spiritsSaved++;
        this.reportScore(this.score + 300);
        if (this.sound?.score) this.sound.score();
      }
    }

    if (this.spiritsSaved >= this.spirits.length) {
      this.finishStage(3);
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#0f1f1a';
    ctx.fillRect(0, 0, this.W, this.H);

    // Lantern glow
    if (this.lanternTimer > 0) {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
      ctx.beginPath();
      ctx.arc(this.px, this.py, 150, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const s of this.spirits) {
      if (s.saved) continue;
      ctx.fillStyle = s.revealed ? '#38bdf8' : 'rgba(148,163,184,0.22)';
      ctx.beginPath();
      ctx.arc(s.x, s.y, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const w of this.wraiths) {
      if (!w.alive) continue;
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(w.x - 14, w.y - 14, 28, 28);
    }

    if (this.blade) {
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(this.blade.x, this.blade.y, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(this.px, this.py, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 15px Inter, sans-serif';
    ctx.fillText(`SPIRITS RESCUED: ${this.spiritsSaved}/${this.spirits.length} • E: Lantern • Space: Leaf Blade`, 20, 30);
  }
}

export default BramblewoodHollow;
