import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class FroggyLilyLeap extends BaseCanvas2DGame {
  getControls() {
    return 'Hold Space/W: Charge Hop Power & Release to Leap • E/Enter: Tongue-Snatch Flies • Reach Far Bank • P: Pause';
  }
  setupWorld() {
    this.fx = 80; this.fy = 360; this.vx = 0; this.vy = 0;
    this.charge = 0; this.onPad = true; this.tongue = 0;
    this.flies = 0; this.animT = 0;
    this.pads = [
      { x: 40, y: 360, w: 90 },
      { x: 210, y: 360, w: 85 },
      { x: 370, y: 340, w: 85 },
      { x: 540, y: 360, w: 85 },
      { x: 700, y: 340, w: 85 },
      { x: 850, y: 360, w: 95 }
    ];
    this.flyList = [
      { x: 290, y: 270, got: false },
      { x: 460, y: 250, got: false },
      { x: 620, y: 265, got: false },
      { x: 780, y: 250, got: false }
    ];
  }
  update(dt) {
    this.animT += dt;
    if (this.tongue > 0) this.tongue -= dt;
    if (this.input.consumePress('KeyE') || this.input.consumePress('Enter')) {
      this.tongue = 0.22;
      this.sound?.click?.();
    }
    if (this.tongue > 0) {
      for (const fl of this.flyList) {
        if (!fl.got && Math.hypot(fl.x - this.fx, fl.y - this.fy) < 120) {
          fl.got = true; this.flies++; this.sound?.collect?.();
          this.vfx?.burst(fl.x, fl.y, { count: 12, colors: ['#fde047', '#fb7185'], speed: 120 });
        }
      }
    }
    if (this.onPad) {
      if (this.input.anyDown(['Space', 'KeyW', 'ArrowUp'])) {
        this.charge = Math.min(1, this.charge + dt * 1.4);
      } else if (this.charge > 0) {
        const power = 260 + this.charge * 340;
        this.vx = power * 0.72;
        this.vy = -power * 0.95;
        this.onPad = false;
        this.charge = 0;
        this.vfx?.burst(this.fx, this.fy, { count: 8, colors: ['#4ade80', '#7dd3fc'], speed: 95 });
        this.sound?.jump?.();
      }
    } else {
      const prevY = this.fy;
      this.fx += this.vx * dt;
      this.vy += 900 * dt;
      this.fy += this.vy * dt;
      for (const p of this.pads) {
        if (this.fx > p.x && this.fx < p.x + p.w && prevY <= p.y && this.fy >= p.y && this.vy >= 0) {
          this.fy = p.y; this.vx = 0; this.vy = 0; this.onPad = true;
          this.vfx?.burst(this.fx, p.y, { count: 7, colors: ['#7dd3fc', '#22c55e'], speed: 70 });
          this.sound?.score?.();
          break;
        }
      }
      if (this.fy > 470) {
        this.sound?.hit?.();
        this.fx = 80; this.fy = 360; this.vx = 0; this.vy = 0; this.onPad = true;
      }
    }
    this.reportScore(Math.round(this.fx) + this.flies * 150);
    if (this.fx >= 860 && this.onPad) this.finishStage(this.flies >= 2 ? 3 : 2);
  }
  draw(ctx) {
    // Bayou Sunset Pond Sky & Misty Reed Hills
    drawSky(ctx, this.W, 380, '#022c22', '#065f46', '#0d9488', { time: this.animT, clouds: true });
    drawParallaxHills(ctx, this.W, 390, this.fx * 0.15, [{ yBase: 345, amp: 22, freq: 0.008, speed: 0.3, color: '#064e3b' }]);

    // Shimmering Pond Water
    const water = ctx.createLinearGradient(0, 380, 0, this.H);
    water.addColorStop(0, '#0e7490'); water.addColorStop(1, '#082f49');
    ctx.fillStyle = water; ctx.fillRect(0, 380, this.W, 160);

    for (const p of this.pads) {
      drawBevelBlock(ctx, p.x, p.y, p.w, 16, '#4ade80', '#15803d', 8, '#bbf7d0');
    }
    for (const fl of this.flyList) {
      if (fl.got) continue;
      drawOrb(ctx, fl.x, fl.y + Math.sin(this.animT * 6 + fl.x) * 4, 8, '#ffffff', '#fde047', '#ca8a04');
    }
    if (this.tongue > 0) {
      ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(this.fx, this.fy - 14); ctx.lineTo(this.fx + 75, this.fy - 55); ctx.stroke();
    }

    // Articulated Bullfrog with Pop Eyes
    drawOrb(ctx, this.fx, this.fy - 14, 16, '#bbf7d0', '#4ade80', '#15803d');
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(this.fx - 6, this.fy - 26, 5, 0, Math.PI * 2); ctx.arc(this.fx + 6, this.fy - 26, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(this.fx - 5, this.fy - 26, 2.5, 0, Math.PI * 2); ctx.arc(this.fx + 7, this.fy - 26, 2.5, 0, Math.PI * 2); ctx.fill();

    if (this.charge > 0) {
      drawBevelBlock(ctx, this.fx - 26, this.fy - 48, 52, 9, '#1e293b', '#0f172a', 4);
      drawBevelBlock(ctx, this.fx - 25, this.fy - 47, 50 * this.charge, 7, '#facc15', '#ea580c', 3);
    }

    drawGlassHud(ctx, this.W, 'FROGGY LILY LEAP', [
      { label: 'FLIES', value: `${this.flies}/4`, color: '#fde047' },
      { label: 'BANK', value: `${Math.round(this.fx)}/860`, color: '#4ade80' }
    ], 'HOLD SPACE TO HOP • E: TONGUE');
  }
}
export default FroggyLilyLeap;
