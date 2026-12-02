import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class UmbrellaGlide extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Steer • Hold Space/W: Open Umbrella (Slow Fall + Ride Updrafts) • Release: Dive • P: Pause';
  }
  setupWorld() {
    this.px = 80; this.py = 140; this.vx = 130; this.vy = 0; this.open = true;
    this.rings = 0;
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

    for (const r of this.ringList) {
      if (!r.got && Math.hypot(r.x - this.px, r.y - this.py) < 28) {
        r.got = true; this.rings++; this.sound?.collect?.();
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
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, this.W, this.H);
    for (const u of this.updrafts) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.fillRect(u.x, 0, u.w, this.H);
    }
    ctx.fillStyle = '#22c55e'; ctx.fillRect(880, 80, 26, 380);
    for (const r of this.ringList) {
      if (r.got) continue;
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(r.x, r.y, 16, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = '#ef4444';
    for (const h of this.hazards) {
      ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.fill();
    }
    if (this.open) {
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath(); ctx.arc(this.px, this.py - 18, 22, Math.PI, 0); ctx.fill();
    }
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(this.px - 8, this.py - 12, 16, 26);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`UMBRELLA GLIDE • DIST: ${Math.round(this.px)}/880M • RINGS: ${this.rings}/3 • ${this.open ? 'GLIDING' : 'DIVING'}`, 20, 30);
  }
}
export default UmbrellaGlide;
