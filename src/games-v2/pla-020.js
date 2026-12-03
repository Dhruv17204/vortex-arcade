import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class PixelNinjaWall extends BaseCanvas2DGame {
  getControls() {
    return 'Space/A/D: Zip Across Shaft Between Left & Right Walls • Dodge Wall Spikes & Climb • P: Pause';
  }
  setupWorld() {
    this.wall = 0; // 0 = left (x=280), 1 = right (x=680)
    this.nx = 296; this.targetX = 296;
    this.climb = 0; this.hp = 3;
    this.spikes = [];
    for (let i = 1; i <= 16; i++) {
      this.spikes.push({ y: 420 - i * 150, wall: i % 2, hit: false });
    }
  }
  update(dt) {
    if (this.input.consumePress('Space') || this.input.consumePress('KeyA') || this.input.consumePress('KeyD') || this.input.consumePress('ArrowLeft') || this.input.consumePress('ArrowRight')) {
      this.wall = 1 - this.wall;
      this.targetX = this.wall === 0 ? 296 : 664;
      this.fx.burst(this.nx, 380, { count: 9, colors: ['#a855f7', '#38bdf8'], speed: 120 });
      this.sound?.jump?.();
    }
    this.nx += (this.targetX - this.nx) * Math.min(1, dt * 16);
    this.climb += 165 * dt;
    this.fx.trail(this.nx, 380, { color: 'rgba(168, 85, 247, 0.45)', size: 6, life: 0.16 });

    for (const s of this.spikes) {
      const sy = s.y + this.climb;
      if (!s.hit && Math.abs(sy - 380) < 22 && Math.abs(this.nx - (s.wall === 0 ? 296 : 664)) < 26) {
        s.hit = true;
        this.hp--;
        this.fx.burst(this.nx, 380, { count: 14, colors: ['#ef4444', '#facc15'], speed: 160 });
        this.sound?.hit?.();
        if (this.hp <= 0) { this.failGame('Struck by wall spikes!'); return; }
      }
    }
    this.reportScore(Math.round(this.climb));
    if (this.climb >= 2500) this.finishStage(this.hp >= 3 ? 3 : 2);
  }
  draw(ctx) {
    drawSky(ctx, this.W, this.H, '#020617', '#090d16', '#1e1b4b', { stars: true });
    drawBevelBlock(ctx, 236, 0, 44, this.H, '#334155', '#0f172a', 0, '#475569');
    drawBevelBlock(ctx, 680, 0, 44, this.H, '#334155', '#0f172a', 0, '#475569');

    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = '#fca5a5'; ctx.lineWidth = 1.5;
    for (const s of this.spikes) {
      const sy = s.y + this.climb;
      if (sy < -30 || sy > this.H + 30) continue;
      if (s.wall === 0) {
        ctx.beginPath(); ctx.moveTo(280, sy - 15); ctx.lineTo(314, sy); ctx.lineTo(280, sy + 15); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.moveTo(680, sy - 15); ctx.lineTo(646, sy); ctx.lineTo(680, sy + 15); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    }

    drawCharacterSprite(ctx, this.nx, 396, {
      scale: 1.05, bodyCol: '#a855f7', trimCol: '#facc15', facing: this.wall === 0 ? 1 : -1, hat: 'band', shadow: false
    });

    drawGlassHud(ctx, this.W, 'PIXEL NINJA WALL', [
      { label: 'CLIMB', value: `${Math.round(this.climb)}/2500m`, color: '#a855f7' },
      { label: 'HP', value: `${this.hp}/3`, color: '#4ade80' }
    ], 'SPACE: WALL ZIP');
  }
}
export default PixelNinjaWall;
