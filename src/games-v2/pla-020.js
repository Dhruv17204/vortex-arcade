import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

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
      this.sound?.jump?.();
    }
    this.nx += (this.targetX - this.nx) * Math.min(1, dt * 16);
    this.climb += 165 * dt;

    for (const s of this.spikes) {
      const sy = s.y + this.climb;
      if (!s.hit && Math.abs(sy - 380) < 22 && Math.abs(this.nx - (s.wall === 0 ? 296 : 664)) < 26) {
        s.hit = true;
        this.hp--;
        this.sound?.hit?.();
        if (this.hp <= 0) { this.failGame('Struck by wall spikes!'); return; }
      }
    }
    this.reportScore(Math.round(this.climb));
    if (this.climb >= 2500) this.finishStage(this.hp >= 3 ? 3 : 2);
  }
  draw(ctx) {
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#1e293b'; ctx.fillRect(240, 0, 40, this.H); ctx.fillRect(680, 0, 40, this.H);
    ctx.fillStyle = '#ef4444';
    for (const s of this.spikes) {
      const sy = s.y + this.climb;
      if (sy < -30 || sy > this.H + 30) continue;
      if (s.wall === 0) {
        ctx.beginPath(); ctx.moveTo(280, sy - 14); ctx.lineTo(312, sy); ctx.lineTo(280, sy + 14); ctx.closePath(); ctx.fill();
      } else {
        ctx.beginPath(); ctx.moveTo(680, sy - 14); ctx.lineTo(648, sy); ctx.lineTo(680, sy + 14); ctx.closePath(); ctx.fill();
      }
    }
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(this.nx - 14, 366, 28, 28);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`PIXEL NINJA WALL • CLIMB: ${Math.round(this.climb)}/2500M • HP: ${this.hp} • SPACE: WALL ZIP`, 20, 30);
  }
}
export default PixelNinjaWall;
