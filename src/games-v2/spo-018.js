import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawGlassHud } from '../shared/v2/visual-fx.js';

export class BowAndWindTarget extends BaseCanvas2DGame {
  getControls() {
    return 'W/S: Aim Elevation • Space: Draw & Fire Arrow • Compensate for Wind Flag! • P: Pause';
  }

  setupWorld() {
    this.aimY = 260;
    this.wind = -35;
    this.target = { x: 790, y: 260, vy: 80 };
    this.arrows = [];
    this.hits = 0;
    this.quiver = 8;
    this.animT = 0;
  }

  update(dt) {
    this.animT += dt;
    const move = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    this.aimY = Math.max(90, Math.min(450, this.aimY + move * 220 * dt));

    this.target.y += this.target.vy * dt;
    if (this.target.y < 100 || this.target.y > 440) this.target.vy *= -1;

    if (this.input.consumePress('Space') && this.quiver > 0) {
      this.quiver--;
      this.arrows.push({ x: 140, y: this.aimY, vx: 620, vy: (this.aimY - 270) * 0.25 + this.wind * 0.6, active: true });
      this.fx.burst(140, this.aimY, { count: 6, colors: ['#fde047', '#f8fafc'], speed: 70 });
      if (this.sound?.hit) this.sound.hit();
    }

    for (const a of this.arrows) {
      if (!a.active) continue;
      a.vy += 120 * dt;
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      this.fx.trail(a.x, a.y, { color: 'rgba(248, 250, 252, 0.4)', size: 4, life: 0.16 });
      if (Math.hypot(a.x - this.target.x, a.y - this.target.y) < 34) {
        a.active = false;
        this.hits++;
        this.reportScore(this.score + 300);
        this.fx.burst(this.target.x, this.target.y, { count: 18, colors: ['#ef4444', '#facc15', '#ffffff'], speed: 170 });
        this.fx.floatText(this.target.x, this.target.y - 34, 'TARGET +300!', '#4ade80', 16);
        if (this.sound?.score) this.sound.score();
      } else if (a.x > this.W) {
        a.active = false;
      }
    }

    if (this.hits >= 3) this.finishStage(this.quiver >= 3 ? 3 : 2);
    else if (this.quiver <= 0 && this.arrows.every((a) => !a.active)) this.failGame();
  }

  draw(ctx) {
    // Woodland Tournament Meadow Sky & Rolling Hills
    drawSky(ctx, this.W, 455, '#0c4a6e', '#0284c7', '#7dd3fc', {
      time: this.animT, clouds: true, sun: { x: 740, y: 110, r: 40, color: '#fef9c3' }
    });
    drawParallaxHills(ctx, this.W, 465, this.animT * 6, [
      { yBase: 365, amp: 28, freq: 0.005, speed: 0.2, color: '#065f46' },
      { yBase: 405, amp: 18, freq: 0.008, speed: 0.4, color: '#15803d' }
    ]);
    ctx.fillStyle = '#166534';
    ctx.fillRect(0, 455, this.W, 85);

    // Wind Pennant Flagpole reacting to wind vector
    ctx.fillStyle = '#78350f';
    ctx.fillRect(476, 360, 6, 100);
    ctx.fillStyle = '#f97316';
    const windLen = Math.min(-24, this.wind * 1.1) + Math.sin(this.animT * 8) * 5;
    ctx.beginPath();
    ctx.moveTo(476, 364);
    ctx.lineTo(476 + windLen, 372);
    ctx.lineTo(476, 384);
    ctx.closePath();
    ctx.fill();

    // Moving Straw Target Easel & Olympic Concentric Rings
    ctx.strokeStyle = '#78350f'; ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(this.target.x - 16, this.target.y + 42); ctx.lineTo(this.target.x, this.target.y);
    ctx.lineTo(this.target.x + 16, this.target.y + 42);
    ctx.stroke();
    for (const [r, c] of [[34, '#f8fafc'], [26, '#1e293b'], [19, '#0284c7'], [12, '#ef4444'], [5, '#facc15']]) {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.arc(this.target.x, this.target.y, r, 0, Math.PI * 2); ctx.fill();
    }

    // Recurve Bow + Bowstring + Aim Sight
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(112, this.aimY, 34, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(120, this.aimY - 32); ctx.lineTo(106, this.aimY); ctx.lineTo(120, this.aimY + 32);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)';
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(132, this.aimY); ctx.lineTo(220, this.aimY); ctx.stroke();
    ctx.setLineDash([]);

    // Feathered Flying Arrows
    for (const a of this.arrows) {
      if (!a.active) continue;
      const ang = Math.atan2(a.vy, a.vx);
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(ang);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-14, -1.5, 26, 3);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-15, -4, 6, 8);
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath(); ctx.moveTo(12, -3); ctx.lineTo(19, 0); ctx.lineTo(12, 3); ctx.fill();
      ctx.restore();
    }

    drawGlassHud(ctx, this.W, 'BOW & WIND TARGET', [
      { label: 'HITS', value: `${this.hits}/3`, color: '#4ade80' },
      { label: 'QUIVER', value: `${this.quiver}`, color: '#facc15' },
      { label: 'WIND', value: `${this.wind} mph`, color: '#38bdf8' }
    ], `SCORE ${this.score}`);
  }
}

export default BowAndWindTarget;
