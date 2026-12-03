import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawCharacterSprite, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class BramblewoodHollow extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Explore Forest • E: Lantern Spirit Reveal • Space: Boomerang Leaf Blade • P: Pause';
  }

  setupWorld() {
    this.time = 0;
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
    this.trees = [
      { x: 85, y: 95 }, { x: 875, y: 105 }, { x: 110, y: 470 }, { x: 860, y: 460 }, { x: 480, y: 95 }, { x: 480, y: 465 }
    ];
  }

  update(dt) {
    this.time += dt;
    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    if (mx !== 0 || my !== 0) {
      this.facing = Math.atan2(my, mx);
      this.px = Math.max(30, Math.min(this.W - 30, this.px + mx * 210 * dt));
      this.py = Math.max(30, Math.min(this.H - 30, this.py + my * 210 * dt));
      if (Math.random() < 0.3) this.fx.trail(this.px, this.py + 14, { color: '#4ade80', size: 3.5, life: 0.25 });
    }

    if (this.input.consumePress('KeyE')) {
      this.lanternTimer = 2.2;
      this.fx.ring(this.px, this.py, { color: '#fde047', maxRadius: 140, life: 0.45 });
      this.fx.burst(this.px, this.py, { count: 16, colors: ['#fde047', '#fef08a'], speed: 140 });
      if (this.sound?.click) this.sound.click();
    }
    if (this.lanternTimer > 0) this.lanternTimer -= dt;

    if (this.input.consumePress('Space') && !this.blade) {
      this.blade = { x: this.px, y: this.py, vx: Math.cos(this.facing) * 440, vy: Math.sin(this.facing) * 440, t: 0 };
      if (this.sound?.jump) this.sound.jump();
    }

    if (this.blade) {
      this.blade.t += dt;
      this.fx.trail(this.blade.x, this.blade.y, { color: '#4ade80', size: 4, life: 0.2 });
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
            this.fx.burst(w.x, w.y, { count: 14, colors: ['#a855f7', '#4ade80'], speed: 160 });
            if (w.hp <= 0) {
              w.alive = false;
              this.fx.floatText(w.x, w.y - 24, 'BANISHED +250', '#c084fc', 15);
              this.reportScore(this.score + 250);
            }
            if (this.sound?.hit) this.sound.hit();
          }
        }
      }
    }

    for (const s of this.spirits) {
      if (s.saved) continue;
      if (this.lanternTimer > 0 && Math.hypot(s.x - this.px, s.y - this.py) < 160) {
        if (!s.revealed) this.fx.ring(s.x, s.y, { color: '#38bdf8', maxRadius: 36 });
        s.revealed = true;
      }
      if (s.revealed && Math.hypot(s.x - this.px, s.y - this.py) < 32) {
        s.saved = true;
        this.spiritsSaved++;
        this.fx.burst(s.x, s.y, { count: 20, colors: ['#38bdf8', '#fde047', '#fff'], speed: 180 });
        this.fx.floatText(s.x, s.y - 20, 'SAVED +300!', '#38bdf8', 16);
        this.reportScore(this.score + 300);
        if (this.sound?.score) this.sound.score();
      }
    }

    if (this.spiritsSaved >= this.spirits.length) {
      this.finishStage(3);
    }
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    // Mystical twilight moss glade with textured radial canopy floor
    const bg = ctx.createRadialGradient(this.px, this.py, 24, w * 0.5, h * 0.5, 560);
    bg.addColorStop(0, '#14332a'); bg.addColorStop(1, '#07110d');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

    // Ancient bramblewood tree canopies
    for (const t of this.trees) {
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.arc(t.x + 6, t.y + 8, 36, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#14532d'; ctx.beginPath(); ctx.arc(t.x, t.y, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#166534'; ctx.beginPath(); ctx.arc(t.x - 6, t.y - 6, 22, 0, Math.PI * 2); ctx.fill();
    }

    // Golden Lantern Halo
    if (this.lanternTimer > 0) {
      const halo = ctx.createRadialGradient(this.px, this.py, 10, this.px, this.py, 165);
      halo.addColorStop(0, 'rgba(250, 204, 21, 0.34)');
      halo.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(this.px, this.py, 165, 0, Math.PI * 2); ctx.fill();
    }

    // Luminous Forest Spirits
    for (const s of this.spirits) {
      if (s.saved) continue;
      if (s.revealed) {
        drawOrb(ctx, s.x, s.y + Math.sin(this.time * 4 + s.x) * 4, 13, '#e0f2fe', '#38bdf8', '#0284c7');
      } else {
        ctx.fillStyle = 'rgba(148,163,184,0.22)'; ctx.beginPath(); ctx.arc(s.x, s.y, 11, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Shadow Wraiths
    for (const wr of this.wraiths) {
      if (!wr.alive) continue;
      drawBevelBlock(ctx, wr.x - 16, wr.y - 18, 32, 36, '#a855f7', '#3b0764', 10, '#e9d5ff');
      ctx.fillStyle = '#facc15'; ctx.fillRect(wr.x - 8, wr.y - 8, 5, 4); ctx.fillRect(wr.x + 3, wr.y - 8, 5, 4);
    }

    // Spinning Emerald Leaf Boomerang
    if (this.blade) {
      ctx.save(); ctx.translate(this.blade.x, this.blade.y); ctx.rotate(this.time * 16);
      ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.ellipse(0, 0, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    }

    // Woodland Scout Hero Sprite
    drawCharacterSprite(ctx, this.px, this.py, {
      scale: 1.05,
      bodyCol: '#22c55e',
      trimCol: '#0f172a',
      facing: Math.cos(this.facing) >= 0 ? 1 : -1,
      walkPhase: this.time * 8,
      hat: 'bandana',
    });

    drawGlassHud(ctx, w, 'Bramblewood Hollow', [
      { text: `Spirits: ${this.spiritsSaved}/${this.spirits.length}`, color: '#38bdf8' },
      { text: this.lanternTimer > 0 ? 'LANTERN LIT' : 'Lantern Ready [E]', color: '#fde047' },
    ], '[WASD] Move • [E] Lantern Reveal • [SPACE] Leaf Blade');
  }
}

export default BramblewoodHollow;
