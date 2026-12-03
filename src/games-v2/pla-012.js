import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawParallaxHills, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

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
      this.fx.burst(180, [240, 390][this.track], { count: 8, colors: ['#facc15', '#38bdf8'], speed: 90 });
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
    this.fx.trail(154, [240, 390][this.track] - this.jumpY - 4, { color: 'rgba(250, 204, 21, 0.35)', size: 4, life: 0.16 });
    for (const h of this.hazards) {
      h.x -= this.speed * dt;
      if (!h.hit && Math.abs(h.x - cartX) < 28 && h.track === this.track) {
        const cleared = h.type === 'beam' ? this.duck > 0 : this.jumpY > 36;
        if (!cleared) {
          h.hit = true;
          this.hp--;
          this.fx.burst(cartX, [240, 390][this.track] - 20, { count: 14, colors: ['#ef4444', '#f97316'], speed: 150 });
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
        this.fx.burst(g.x, [240, 390][g.track] - 28, { count: 12, colors: ['#facc15', '#ffffff'], speed: 130 });
        this.fx.floatText(g.x, [240, 390][g.track] - 40, '+120 GOLD!', '#facc15', 15);
        this.sound?.collect?.();
      }
    }
    this.reportScore(Math.round(this.dist * 0.1 + this.score));
    if (this.dist >= 3600) {
      this.finishStage(this.hp >= 3 ? 3 : 2);
    }
  }
  draw(ctx) {
    // Deep Subterranean Mine Cavern & Rock Strata
    const bg = ctx.createLinearGradient(0, 0, 0, this.H);
    bg.addColorStop(0, '#0c0a09'); bg.addColorStop(1, '#1c1917');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, this.W, this.H);
    drawParallaxHills(ctx, this.W, 460, this.dist * 0.35, [{ yBase: 410, amp: 35, freq: 0.008, speed: 0.4, color: '#292524' }]);

    // Dual Elevated Steel Mine Tracks & Timber Ties
    const ys = [240, 390];
    for (const y of ys) {
      ctx.fillStyle = '#451a03';
      for (let tx = -(this.dist % 42); tx < this.W; tx += 42) ctx.fillRect(tx, y - 2, 16, 8);
      drawBevelBlock(ctx, 0, y - 3, this.W, 6, '#cbd5e1', '#64748b', 0);
    }

    for (const g of this.gems) {
      if (g.got || g.x < -30 || g.x > this.W + 30) continue;
      drawOrb(ctx, g.x, ys[g.track] - 28, 12, '#fef9c3', '#facc15', '#b45309');
    }
    for (const h of this.hazards) {
      if (h.x < -40 || h.x > this.W + 40) continue;
      const y = ys[h.track];
      if (h.type === 'beam') {
        drawBevelBlock(ctx, h.x - 16, y - 80, 32, 44, '#d97706', '#78350f', 4, '#f59e0b');
      } else {
        drawBevelBlock(ctx, h.x - 15, y - 36, 30, 36, '#ef4444', '#7f1d1d', 4, '#fca5a5');
      }
    }

    // Steel Minecart + Glowing Headlamp + Wheels
    const cy = ys[this.track] - this.jumpY;
    const ch = this.duck > 0 ? 18 : 30;
    drawBevelBlock(ctx, 154, cy - ch - 4, 52, ch, '#38bdf8', '#0284c7', 5, '#bae6fd');
    drawOrb(ctx, 168, cy, 8, '#cbd5e1', '#64748b', '#0f172a');
    drawOrb(ctx, 192, cy, 8, '#cbd5e1', '#64748b', '#0f172a');

    drawGlassHud(ctx, this.W, 'MINECART MAYHEM', [
      { label: 'DIST', value: `${Math.round(this.dist)}/3600m`, color: '#38bdf8' },
      { label: 'HP', value: `${this.hp}/3`, color: '#4ade80' }
    ], `SCORE ${Math.round(this.dist * 0.1 + this.score)}`);
  }
}
export default MinecartMayhem2D;
