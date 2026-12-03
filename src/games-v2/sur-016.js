import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawNeonGrid, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class NeonSpaceInvaderX extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Move Laser Cannon • Space: Fire Laser • Clear Invaders • P: Pause';
  }

  setupWorld() {
    this.px = 480; this.shots = []; this.dir = 1;
    this.shields = [220, 480, 740].map((x) => ({ x, hp: 3 }));
    this.invaders = [];
    for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) this.invaders.push({ x: 220 + c * 95, y: 100 + r * 55, alive: true });
  }

  update(dt) {
    const move = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.px = Math.max(40, Math.min(this.W - 40, this.px + move * 320 * dt));
    if (this.input.consumePress('Space')) {
      this.shots.push({ x: this.px, y: 455, vy: -480, life: 1.5 });
      this.fx.burst(this.px, 452, { count: 5, colors: ['#22d3ee', '#ffffff'], speed: 70 });
      if (this.sound?.hit) this.sound.hit();
    }
    let edge = false;
    for (const inv of this.invaders) {
      if (!inv.alive) continue;
      inv.x += this.dir * 55 * dt;
      if (inv.x < 60 || inv.x > this.W - 60) edge = true;
    }
    if (edge) { this.dir *= -1; for (const inv of this.invaders) inv.y += 18; }

    for (const s of this.shots) {
      s.life -= dt; s.y += s.vy * dt;
      this.fx.trail(s.x, s.y, { color: 'rgba(34, 211, 238, 0.55)', size: 4, life: 0.14 });
      for (const inv of this.invaders) {
        if (inv.alive && Math.hypot(inv.x - s.x, inv.y - s.y) < 24) {
          inv.alive = false; s.life = 0; this.reportScore(this.score + 150);
          this.fx.burst(inv.x, inv.y, { count: 16, colors: ['#a855f7', '#22d3ee', '#facc15'], speed: 170 });
          if (this.sound?.score) this.sound.score();
        }
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
    if (this.invaders.every((i) => !i.alive)) this.finishStage(3);
  }

  draw(ctx) {
    drawSky(ctx, this.W, this.H, '#020617', '#090d16', '#1e1b4b', { stars: true });
    drawNeonGrid(ctx, this.W, this.H, 340, 'rgba(168, 85, 247, 0.25)', 0);

    // Shield Bunkers
    for (const sh of this.shields) {
      if (sh.hp > 0) drawBevelBlock(ctx, sh.x - 34, 390, 68, 18, '#4ade80', '#15803d', 5, '#bbf7d0');
    }

    // Neon Cyber-Alien Invader Craft
    for (const inv of this.invaders) {
      if (!inv.alive) continue;
      drawBevelBlock(ctx, inv.x - 18, inv.y - 12, 36, 24, '#c084fc', '#7e22ce', 6, '#e9d5ff');
      ctx.fillStyle = '#facc15';
      ctx.fillRect(inv.x - 9, inv.y - 4, 5, 5);
      ctx.fillRect(inv.x + 4, inv.y - 4, 5, 5);
    }

    for (const s of this.shots) drawOrb(ctx, s.x, s.y, 4.5, '#ffffff', '#22d3ee', '#0284c7');

    // Twin-Wing Plasma Defense Cannon
    drawBevelBlock(ctx, this.px - 24, 462, 48, 18, '#38bdf8', '#0284c7', 5, '#bae6fd');
    ctx.fillStyle = '#22d3ee'; ctx.fillRect(this.px - 4, 450, 8, 14);

    drawGlassHud(ctx, this.W, 'NEON SPACE INVADER X', [
      { label: 'HOSTILES', value: `${this.invaders.filter((i) => i.alive).length}`, color: '#c084fc' }
    ], `SCORE ${this.score}`);
  }
}

export default NeonSpaceInvaderX;
