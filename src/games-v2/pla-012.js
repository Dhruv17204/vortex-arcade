import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class MinecartMayhem2D extends BaseCanvas2DGame {
  getControls() {
    return 'W/Up: Switch Upper Track • S/Down: Switch Lower Track or Duck • Space: Cart Jump • Collect Gold • P: Pause';
  }
  setupWorld() {
    this.track = 1; // 0 = top, 1 = bottom
    this.jumpY = 0; this.vy = 0; this.duck = 0;
    this.dist = 0; this.score = 0; this.hp = 3; this.speed = 320;
    this.hazards = [];
    this.gems = [];
    for (let i = 1; i <= 14; i++) {
      const x = 420 + i * 240;
      const t = i % 2;
      if (i % 3 === 0) this.hazards.push({ x, track: t, type: 'beam', hit: false });
      else this.hazards.push({ x, track: t, type: 'barrier', hit: false });
      this.gems.push({ x: x + 110, track: 1 - t, got: false });
    }
  }
  update(dt) {
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) {
      this.track = 0; this.sound?.click?.();
    }
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) {
      if (this.track === 0) this.track = 1;
      else this.duck = 0.55;
      this.sound?.click?.();
    }
    if (this.input.consumePress('Space') && this.jumpY === 0) {
      this.vy = 470; this.sound?.jump?.();
    }
    if (this.duck > 0) this.duck -= dt;
    if (this.jumpY > 0 || this.vy > 0) {
      this.jumpY += this.vy * dt;
      this.vy -= 1200 * dt;
      if (this.jumpY <= 0) { this.jumpY = 0; this.vy = 0; }
    }
    this.dist += this.speed * dt;
    this.speed = Math.min(480, 320 + this.dist * 0.02);

    const cartX = 180;
    for (const h of this.hazards) {
      h.x -= this.speed * dt;
      if (!h.hit && Math.abs(h.x - cartX) < 28 && h.track === this.track) {
        const cleared = h.type === 'beam' ? this.duck > 0 : this.jumpY > 36;
        if (!cleared) {
          h.hit = true;
          this.hp--;
          this.sound?.hit?.();
          if (this.hp <= 0) { this.failGame('Cart derailed!'); return; }
        }
      }
    }
    for (const g of this.gems) {
      g.x -= this.speed * dt;
      if (!g.got && Math.abs(g.x - cartX) < 32 && g.track === this.track) {
        g.got = true;
        this.score += 120;
        this.sound?.collect?.();
      }
    }
    this.reportScore(Math.round(this.dist * 0.1 + this.score));
    if (this.dist >= 3600) {
      this.finishStage(this.hp >= 3 ? 3 : 2);
    }
  }
  draw(ctx) {
    ctx.fillStyle = '#120d16'; ctx.fillRect(0, 0, this.W, this.H);
    const ys = [240, 390];
    ctx.strokeStyle = '#78716c'; ctx.lineWidth = 5;
    for (const y of ys) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(this.W, y); ctx.stroke();
    }
    for (const g of this.gems) {
      if (g.got || g.x < -30 || g.x > this.W + 30) continue;
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(g.x, ys[g.track] - 28, 10, 0, Math.PI * 2); ctx.fill();
    }
    for (const h of this.hazards) {
      if (h.x < -40 || h.x > this.W + 40) continue;
      const y = ys[h.track];
      if (h.type === 'beam') {
        ctx.fillStyle = '#b45309'; ctx.fillRect(h.x - 16, y - 78, 32, 42);
      } else {
        ctx.fillStyle = '#ef4444'; ctx.fillRect(h.x - 14, y - 34, 28, 34);
      }
    }
    const cy = ys[this.track] - this.jumpY;
    const ch = this.duck > 0 ? 18 : 30;
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(156, cy - ch, 48, ch);
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath(); ctx.arc(168, cy, 8, 0, Math.PI * 2); ctx.arc(192, cy, 8, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`MINECART MAYHEM • DIST: ${Math.round(this.dist)}/3600M • HP: ${this.hp} • SCORE: ${Math.round(this.dist * 0.1 + this.score)}`, 20, 30);
  }
}
export default MinecartMayhem2D;
