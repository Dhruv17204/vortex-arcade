import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawBevelBlock, drawOrb, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class UmbrellaGlide extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Steer • Hold Space/W: Open Umbrella (Slow Fall + Ride Updrafts) • Release: Dive • P: Pause';
  }
  setupWorld() {
    this.px = 80; this.py = 140; this.vx = 130; this.vy = 0; this.open = true;
    this.rings = 0; this.animT = 0;
    this.updrafts = [
      { x: 240, w: 90 },
      { x: 480, w: 95 },
      { x: 700, w: 90 }
    ];
    this.ringList = [
      { x: 285, y: 200, got: false },
      { x: 525, y: 170, got: false },
      { x: 745, y: 220, got: false }
    ];
    this.hazards = [
      { x: 380, y: 310, r: 18 },
      { x: 610, y: 260, r: 18 }
    ];
  }
  update(dt) {
    this.animT += dt;
    this.open = this.input.anyDown(['Space', 'KeyW', 'ArrowUp']);
    const dir = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.vx = 140 + dir * 130;
    this.px += this.vx * dt;

    let inUpdraft = false;
    for (const u of this.updrafts) {
      if (this.px > u.x && this.px < u.x + u.w) { inUpdraft = true; break; }
    }
    if (this.open && inUpdraft) {
      this.vy = Math.max(-170, this.vy - 520 * dt);
    } else if (this.open) {
      this.vy = Math.min(85, this.vy + 220 * dt);
    } else {
      this.vy = Math.min(360, this.vy + 680 * dt);
    }
    this.py += this.vy * dt;
    this.fx.trail(this.px, this.py, { color: this.open ? 'rgba(56, 189, 248, 0.45)' : 'rgba(250, 204, 21, 0.4)', size: 5, life: 0.2 });

    for (const r of this.ringList) {
      if (!r.got && Math.hypot(r.x - this.px, r.y - this.py) < 28) {
        r.got = true; this.rings++; this.sound?.collect?.();
        this.fx.burst(r.x, r.y, { count: 16, colors: ['#facc15', '#ffffff'], speed: 150 });
        this.fx.floatText(r.x, r.y - 22, 'RING +200!', '#facc15', 16);
      }
    }
    for (const h of this.hazards) {
      if (Math.hypot(h.x - this.px, h.y - this.py) < h.r + 14) {
        this.failGame('Struck storm static!'); return;
      }
    }
    if (this.py > this.H - 20 || this.py < 20) {
      this.failGame('Lost altitude control!'); return;
    }
    this.reportScore(Math.round(this.px) + this.rings * 200);
    if (this.px >= 880) this.finishStage(this.rings >= 2 ? 3 : 2);
  }
  draw(ctx) {
    drawSky(ctx, this.W, this.H, '#0f172a', '#1e293b', '#334155', { time: this.animT, clouds: true });
    drawParallaxHills(ctx, this.W, this.H, this.px * 0.2, [{ yBase: 465, amp: 28, freq: 0.008, speed: 0.2, color: '#020617' }]);

    for (const u of this.updrafts) {
      const ug = ctx.createLinearGradient(0, this.H, 0, 0);
      ug.addColorStop(0, 'rgba(56, 189, 248, 0.25)'); ug.addColorStop(1, 'rgba(56, 189, 248, 0.04)');
      ctx.fillStyle = ug; ctx.fillRect(u.x, 0, u.w, this.H);
    }
    drawBevelBlock(ctx, 880, 80, 28, 380, '#4ade80', '#15803d', 6, '#bbf7d0');
    for (const r of this.ringList) {
      if (r.got) continue;
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.arc(r.x, r.y, 17, 0, Math.PI * 2); ctx.stroke();
    }
    for (const h of this.hazards) drawOrb(ctx, h.x, h.y, h.r, '#fca5a5', '#ef4444', '#7f1d1d');

    if (this.open) {
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath(); ctx.arc(this.px, this.py - 18, 25, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(this.px, this.py - 18); ctx.lineTo(this.px, this.py); ctx.stroke();
    }
    drawCharacterSprite(ctx, this.px, this.py + 16, { scale: 1.0, bodyCol: '#38bdf8', trimCol: '#facc15', facing: 1, shadow: false });

    drawGlassHud(ctx, this.W, 'UMBRELLA GLIDE', [
      { label: 'DIST', value: `${Math.round(this.px)}/880m`, color: '#38bdf8' },
      { label: 'RINGS', value: `${this.rings}/3`, color: '#facc15' },
      { label: 'STATE', value: this.open ? 'GLIDING' : 'DIVING', color: '#4ade80' }
    ], `SCORE ${this.score}`);
  }
}
export default UmbrellaGlide;
