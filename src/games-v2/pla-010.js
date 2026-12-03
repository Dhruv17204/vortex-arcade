import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class SlimeBounceOdyssey extends BaseCanvas2DGame {
  setupWorld() {
    this.time = 0;
    this.px = 240;
    this.py = 420;
    this.vx = 0;
    this.vy = 0;
    this.stuck = true;
    this.aimAngle = -0.95;
    this.squash = 1;
    this.ledges = [
      { x: 180, y: 444, w: 140, col: '#22c55e' },
      { x: 350, y: 315, w: 150, col: '#38bdf8' },
      { x: 540, y: 205, w: 160, col: '#a855f7' },
      { x: 640, y: 112, w: 170, col: '#facc15' },
    ];
    this.gems = [
      { x: 380, y: 260, got: false },
      { x: 560, y: 155, got: false },
    ];
    this.reportScore(0);
  }

  update(dt) {
    this.time += dt;
    this.squash += (1 - this.squash) * Math.min(1, dt * 8);

    const aim = (this.input.isDown('KeyD') || this.input.isDown('ArrowRight') ? 1 : 0) -
                (this.input.isDown('KeyA') || this.input.isDown('ArrowLeft') ? 1 : 0);
    this.aimAngle = Math.max(-2.2, Math.min(-0.45, this.aimAngle + aim * dt * 1.4));

    if (this.input.consumePress('Space')) {
      this.stuck = false;
      this.vx = aim * 320 + 180;
      this.vy = -520;
      this.squash = 1.45;
      this.fx.burst(this.px, this.py + 12, { count: 14, colors: ['#4ade80', '#bbf7d0', '#38bdf8'], speed: 180, size: 5 });
      this.fx.ring(this.px, this.py, { color: '#4ade80', maxRadius: 42 });
      if (this.sound?.jump) this.sound.jump();
    }

    if (!this.stuck) {
      this.vy += 880 * dt;
      this.px += this.vx * dt;
      this.py += this.vy * dt;
      this.fx.trail(this.px, this.py, { color: '#4ade80', size: 6, life: 0.25 });

      if (this.px < 40 || this.px > this.W - 40) {
        this.vx *= -0.8;
        this.px = Math.max(40, Math.min(this.W - 40, this.px));
        this.fx.burst(this.px, this.py, { count: 8, colors: ['#4ade80'], speed: 90 });
      }

      for (const l of this.ledges) {
        if (this.vy > 0 && this.px >= l.x - 10 && this.px <= l.x + l.w + 10 && this.py >= l.y - 24 && this.py <= l.y + 8) {
          this.py = l.y - 20;
          this.vx = 0;
          this.vy = 0;
          this.stuck = true;
          this.squash = 0.65;
          this.fx.burst(this.px, l.y - 4, { count: 12, colors: [l.col, '#ffffff'], speed: 130 });
          this.fx.ring(this.px, l.y, { color: l.col, maxRadius: 36 });
          break;
        }
      }

      if (this.py > 438) {
        this.py = 420; this.vx = 0; this.vy = 0; this.stuck = true; this.squash = 0.65;
      }
    }

    for (const g of this.gems) {
      if (!g.got && Math.hypot(this.px - g.x, this.py - g.y) < 34) {
        g.got = true;
        this.fx.burst(g.x, g.y, { count: 14, colors: ['#facc15', '#fff'], speed: 160 });
        this.fx.floatText(g.x, g.y - 12, '+250', '#facc15', 16);
      }
    }

    const gemBonus = this.gems.filter((g) => g.got).length * 250;
    this.reportScore(Math.max(0, Math.round(400 - this.py) * 3 + gemBonus));
    if (this.py <= 110) {
      this.fx.burst(this.px, this.py, { count: 32, colors: ['#4ade80', '#facc15', '#ffffff'], speed: 240 });
      this.finishStage(3);
    }
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    drawSky(ctx, w, h, '#042f2e', '#0f172a', '#1e1b4b', { time: this.time, stars: 30 });

    // Glowing cavern crystals & stalactites
    for (let i = 0; i < 8; i++) {
      const cx = 65 + i * 125;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(56,189,248,0.22)' : 'rgba(168,85,247,0.22)';
      ctx.beginPath(); ctx.moveTo(cx - 18, 0); ctx.lineTo(cx, 52 + (i % 3) * 20); ctx.lineTo(cx + 18, 0); ctx.fill();
    }

    // Crystal ledges
    for (const l of this.ledges) {
      drawBevelBlock(ctx, l.x, l.y, l.w, 22, l.col, '#0f172a', 10, '#ffffff55');
    }

    // Collectible cave gems
    for (const g of this.gems) {
      if (!g.got) drawOrb(ctx, g.x, g.y + Math.sin(this.time * 4) * 5, 11, '#fef08a', '#facc15', '#b45309');
    }

    // Aim trajectory dots while stuck
    if (this.stuck) {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (let t = 0.08; t <= 0.48; t += 0.1) {
        const tx = this.px + 180 * t;
        const ty = this.py - 520 * t + 0.5 * 880 * t * t;
        ctx.beginPath(); ctx.arc(tx, ty, 3.5, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Elastic translucent glossy slime sprite
    ctx.save();
    ctx.translate(this.px, this.py);
    ctx.scale(1 / Math.sqrt(this.squash), Math.sqrt(this.squash));
    drawOrb(ctx, 0, 0, 22, '#bbf7d0', '#4ade80', '#15803d');
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(-6, -3, 3.2, 0, Math.PI * 2); ctx.arc(7, -3, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-7, -4.5, 1.3, 0, Math.PI * 2); ctx.arc(6, -4.5, 1.3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    drawGlassHud(ctx, w, 'Slime Bounce Odyssey', [
      { text: `Altitude: ${Math.max(0, Math.round(420 - this.py))}m`, color: '#4ade80' },
      { text: this.stuck ? 'READY TO SLING' : 'AIRBORNE', color: '#facc15' },
    ], '[A/D] Aim • [SPACE] Sling Launch to Gold Crown');
  }
}

export default SlimeBounceOdyssey;
