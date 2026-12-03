import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class CinderAndSteel extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Move • W/Up: Jump • F: Grapple Swing • Space: Heavy Hammer • Shift: Parry • P: Pause';
  }

  setupWorld() {
    this.time = 0;
    this.px = 80;
    this.py = 380;
    this.vy = 0;
    this.grounded = true;
    this.parryTimer = 0;
    this.swingFx = 0;
    this.hp = 100;
    this.automata = [
      { x: 380, y: 380, hp: 3, maxHp: 3, alive: true },
      { x: 680, y: 380, hp: 3, maxHp: 3, alive: true }
    ];
    this.vats = [{ x: 250, w: 70 }, { x: 520, w: 70 }];
  }

  update(dt) {
    this.time += dt;
    if (this.parryTimer > 0) this.parryTimer -= dt;
    if (this.swingFx > 0) this.swingFx -= dt * 4;
    const move = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.px = Math.max(25, Math.min(this.W - 25, this.px + move * 220 * dt));

    if (this.input.consumePress('KeyW') && this.grounded) {
      this.vy = -440;
      this.grounded = false;
      this.fx.burst(this.px, 398, { count: 10, colors: ['#94a3b8', '#facc15'], speed: 120 });
    }
    if (this.input.consumePress('KeyF')) {
      this.px = Math.min(this.W - 40, this.px + 130);
      this.vy = -260;
      this.grounded = false;
      this.fx.trail(this.px - 45, this.py - 20, { color: '#facc15', size: 5, life: 0.28 });
      this.fx.ring(this.px, this.py - 20, { color: '#f97316', maxRadius: 42 });
      if (this.sound?.jump) this.sound.jump();
    }
    if (this.input.consumePress('ShiftLeft')) {
      this.parryTimer = 0.45;
      this.fx.ring(this.px, this.py - 12, { color: '#38bdf8', maxRadius: 48 });
    }
    if (this.input.consumePress('Space')) {
      this.swingFx = 1;
      for (const a of this.automata) {
        if (a.alive && Math.abs(a.x - this.px) < 64) {
          a.hp--;
          this.fx.burst(a.x, a.y - 22, { count: 18, colors: ['#f97316', '#facc15', '#fff'], speed: 210 });
          this.fx.shake(6, 0.16);
          if (a.hp <= 0) {
            a.alive = false;
            this.fx.floatText(a.x, a.y - 60, 'SHATTERED +400', '#4ade80', 17);
            this.reportScore(this.score + 400);
          } else {
            this.fx.floatText(a.x, a.y - 54, 'CLANG +100', '#facc15', 15);
            this.reportScore(this.score + 100);
          }
          if (this.sound?.hit) this.sound.hit();
        }
      }
    }

    if (Math.random() < 0.25) {
      const v = this.vats[Math.floor(Math.random() * this.vats.length)];
      this.fx.trail(v.x + Math.random() * v.w, 396, { color: '#f97316', size: 3.5, life: 0.4, vy: -45 });
    }

    this.vy += 980 * dt;
    this.py += this.vy * dt;
    if (this.py >= 380) {
      this.py = 380;
      this.vy = 0;
      this.grounded = true;
    }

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
    const w = this.W, h = this.H;
    // Industrial forge interior with warm molten glow
    drawSky(ctx, w, 405, '#090d16', '#27170d', '#7c2d12', { time: this.time, sun: { x: 480, y: 310, r: 90, disc: '#c2410c22', glow: 'rgba(234,88,12,0.35)' } });

    // Overhead iron girders & chains
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 6;
    for (let x = 140; x < w; x += 220) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 120); ctx.stroke();
      ctx.fillStyle = '#475569'; ctx.fillRect(x - 16, 118, 32, 10);
    }

    // Iron plate floor & bubbling molten bronze vats
    drawBevelBlock(ctx, 0, 400, w, h - 400, '#3f3f46', '#18181b', 0, '#71717a');
    for (const v of this.vats) {
      const vg = ctx.createLinearGradient(v.x, 398, v.x, 424);
      vg.addColorStop(0, '#fde047'); vg.addColorStop(0.45, '#f97316'); vg.addColorStop(1, '#991b1b');
      ctx.fillStyle = vg; ctx.fillRect(v.x, 398, v.w, 26);
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.strokeRect(v.x, 398, v.w, 26);
    }

    // Steampunk Iron Automata with glowing eye slit & HP gauge
    for (const a of this.automata) {
      if (!a.alive) continue;
      drawBevelBlock(ctx, a.x - 20, a.y - 42, 40, 62, '#dc2626', '#450a0a', 8, '#fca5a5');
      ctx.fillStyle = '#fde047'; ctx.fillRect(a.x - 10, a.y - 30, 20, 6);
      ctx.fillStyle = '#090d16'; ctx.fillRect(a.x - 18, a.y - 54, 36, 5);
      ctx.fillStyle = '#4ade80'; ctx.fillRect(a.x - 18, a.y - 54, 36 * (a.hp / a.maxHp), 5);
    }

    // Player Steel Warden Knight + Hammer Swing Arc & Parry Shield Aura
    if (this.parryTimer > 0) {
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(this.px, this.py - 12, 34, 0, Math.PI * 2); ctx.stroke();
    }
    if (this.swingFx > 0) {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(this.px, this.py - 14, 52, -1.2, 0.6); ctx.stroke();
    }
    drawCharacterSprite(ctx, this.px, this.py - 12, {
      scale: 1.25,
      bodyCol: this.parryTimer > 0 ? '#38bdf8' : '#facc15',
      trimCol: '#1e293b',
      hat: 'helmet',
    });

    drawGlassHud(ctx, w, 'Cinder & Steel Foundry', [
      { text: `Integrity ${Math.round(this.hp)}%`, color: this.hp > 40 ? '#4ade80' : '#ef4444' },
      { text: `Score ${this.score}`, color: '#facc15' },
    ], '[A/D] Move • [F] Grapple • [SPACE] Hammer • [SHIFT] Parry');
  }
}

export default CinderAndSteel;
