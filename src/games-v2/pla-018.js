import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class LavaFloorEscape extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Move • W/Space: Climb Leap • Outclimb Rising Magma Across Crumbling Ledges • P: Pause';
  }
  setupWorld() {
    this.px = 480; this.py = 450; this.vx = 0; this.vy = 0; this.onGround = false;
    this.lavaY = 540; this.camY = 0; this.bestAlt = 0;
    this.ledges = [{ x: 380, y: 470, w: 200, crumble: 0, dead: false }];
    for (let i = 1; i <= 22; i++) {
      this.ledges.push({
        x: 160 + ((i * 211) % 560),
        y: 470 - i * 82,
        w: 130,
        crumble: 0,
        dead: false
      });
    }
  }
  update(dt) {
    const dir = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.vx = dir * 270;
    if ((this.input.consumePress('Space') || this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) && this.onGround) {
      this.vy = -510; this.onGround = false; this.sound?.jump?.();
    }
    const prevY = this.py;
    this.px = Math.max(20, Math.min(this.W - 20, this.px + this.vx * dt));
    this.vy += 1100 * dt;
    this.py += this.vy * dt;
    this.onGround = false;

    for (const l of this.ledges) {
      if (l.dead) continue;
      if (l.crumble > 0) {
        l.crumble -= dt;
        if (l.crumble <= 0) l.dead = true;
      }
      if (!l.dead && this.px + 12 > l.x && this.px - 12 < l.x + l.w && prevY <= l.y && this.py >= l.y && this.vy >= 0) {
        this.py = l.y; this.vy = 0; this.onGround = true;
        if (l.crumble === 0 && l.y < 460) l.crumble = 1.1;
      }
    }

    this.lavaY -= 42 * dt;
    if (this.py < this.camY + 230) this.camY = this.py - 230;
    this.bestAlt = Math.max(this.bestAlt, Math.round(470 - this.py));
    this.reportScore(this.bestAlt);

    if (this.py >= this.lavaY) { this.failGame('Engulfed by rising lava!'); return; }
    if (this.bestAlt >= 1500) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#180909'; ctx.fillRect(0, 0, this.W, this.H);
    for (const l of this.ledges) {
      if (l.dead) continue;
      const sy = l.y - this.camY;
      if (sy < -30 || sy > this.H + 30) continue;
      ctx.fillStyle = l.crumble > 0 ? '#f59e0b' : '#78716c';
      ctx.fillRect(l.x, sy, l.w, 16);
    }
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(this.px - 12, this.py - this.camY - 30, 24, 30);

    const ly = this.lavaY - this.camY;
    ctx.fillStyle = 'rgba(239, 68, 68, 0.85)';
    ctx.fillRect(0, ly, this.W, this.H - ly + 100);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`LAVA FLOOR ESCAPE • CLIMB: ${this.bestAlt}/1500M`, 20, 30);
  }
}
export default LavaFloorEscape;
