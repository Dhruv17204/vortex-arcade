import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class BladeParryArena extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Footwork • E / Shift: Timed Parry • Space: Riposte Strike • Defeat Duelist • P: Pause';
  }

  setupWorld() {
    this.time = 0;
    this.px = 280;
    this.py = 360;
    this.hp = 100;
    this.parryTimer = 0;
    this.riposteWindow = 0;
    this.slashFx = 0;
    this.enemy = { x: 660, hp: 100, windup: 1.4, attacking: false, stunned: 0 };
    this.blossoms = Array.from({ length: 24 }, (_, i) => ({ x: (i * 41) % 960, y: (i * 29) % 540 }));
  }

  update(dt) {
    this.time += dt;
    if (this.parryTimer > 0) this.parryTimer -= dt;
    if (this.riposteWindow > 0) this.riposteWindow -= dt;
    if (this.slashFx > 0) this.slashFx -= dt * 4;

    const move = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.px = Math.max(80, Math.min(this.enemy.x - 42, this.px + move * 220 * dt));

    if (this.input.consumePress('KeyE') || this.input.consumePress('ShiftLeft')) {
      this.parryTimer = 0.35;
      this.fx.ring(this.px + 14, this.py, { color: '#38bdf8', maxRadius: 48 });
      if (this.sound?.click) this.sound.click();
    }

    if (this.input.consumePress('Space') && Math.abs(this.enemy.x - this.px) < 95) {
      this.slashFx = 1;
      const dmg = this.enemy.stunned > 0 ? 34 : 12;
      this.enemy.hp = Math.max(0, this.enemy.hp - dmg);
      this.fx.burst(this.enemy.x, this.py - 10, { count: 16, colors: this.enemy.stunned > 0 ? ['#facc15', '#38bdf8', '#fff'] : ['#f9a8d4', '#fff'], speed: 190 });
      this.fx.floatText(this.enemy.x, this.py - 48, `-${dmg} HIT!`, this.enemy.stunned > 0 ? '#facc15' : '#fff', 17);
      this.fx.shake(5, 0.14);
      this.reportScore(this.score + dmg * 10);
      if (this.sound?.hit) this.sound.hit();
    }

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
            this.fx.burst(this.px + 28, this.py - 10, { count: 22, colors: ['#38bdf8', '#facc15', '#fff'], speed: 220 });
            this.fx.ring(this.px + 28, this.py - 10, { color: '#facc15', maxRadius: 68 });
            this.fx.floatText(this.px + 28, this.py - 56, 'PARRY! +200', '#38bdf8', 20);
            this.reportScore(this.score + 200);
            if (this.sound?.score) this.sound.score();
          } else {
            this.hp = Math.max(0, this.hp - 22);
            this.fx.burst(this.px, this.py, { count: 14, colors: ['#ef4444', '#fb923c'], speed: 160 });
            this.fx.shake(6, 0.16);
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
    const w = this.W, h = this.H;
    drawSky(ctx, w, 395, '#1e1b4b', '#4c1d95', '#be185d', { time: this.time, sun: { x: 480, y: 205, r: 62, disc: '#fb7185' } });

    // Courtyard stone floor & drifting sakura petals
    drawBevelBlock(ctx, 0, 390, w, h - 390, '#475569', '#1e293b', 0, '#94a3b8');
    ctx.fillStyle = '#f9a8d4';
    for (const b of this.blossoms) {
      ctx.beginPath(); ctx.ellipse(b.x, b.y, 4.5, 2.5, b.x * 0.05, 0, Math.PI * 2); ctx.fill();
    }

    // Samurai Duelists with sword glint & parry ring
    if (this.parryTimer > 0) {
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(this.px, this.py, 42, -1.2, 1.2); ctx.stroke();
    }
    if (this.slashFx > 0) {
      ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(this.px + 18, this.py, 58, -0.9, 0.8); ctx.stroke();
    }
    drawCharacterSprite(ctx, this.px, this.py + 8, { scale: 1.35, bodyCol: this.parryTimer > 0 ? '#38bdf8' : '#f8fafc', trimCol: '#0f172a', facing: 1, hat: 'bandana' });

    const eCol = this.enemy.stunned > 0 ? '#facc15' : (this.enemy.windup < 0.45 ? '#fb923c' : '#ef4444');
    if (this.enemy.windup < 0.45 && this.enemy.stunned <= 0) {
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(this.enemy.x, this.py, 44, 0, Math.PI * 2); ctx.stroke();
    }
    drawCharacterSprite(ctx, this.enemy.x, this.py + 8, { scale: 1.38, bodyCol: eCol, trimCol: '#450a0a', facing: -1, hat: 'helmet' });

    const status = this.enemy.stunned > 0 ? 'STUNNED! PRESS SPACE!' : (this.enemy.windup < 0.45 ? 'PARRY NOW! [E/SHIFT]' : 'A/D Move • Space Strike');
    drawGlassHud(ctx, w, 'Blade Parry Arena', [
      { text: `You ${Math.round(this.hp)}%`, color: '#4ade80' },
      { text: `Rival ${Math.round(this.enemy.hp)}%`, color: '#ef4444' },
    ], status);
  }
}

export default BladeParryArena;
