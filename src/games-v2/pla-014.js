import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class CloudHopper extends BaseCanvas2DGame {
  getControls() {
    return 'A/D or Left/Right: Steer Air Drift • Auto-Bounce on Clouds (White=Safe, Cyan=Moving, Amber=Crumble) • P: Pause';
  }
  setupWorld() {
    this.px = 480; this.py = 440; this.vx = 0; this.vy = -520;
    this.camY = 0; this.maxAlt = 0;
    this.clouds = [{ x: 420, y: 480, w: 120, type: 'solid', dx: 0, dead: false }];
    for (let i = 1; i <= 26; i++) {
      const y = 480 - i * 85;
      const type = i % 4 === 0 ? 'crumble' : (i % 3 === 0 ? 'move' : 'solid');
      this.clouds.push({
        x: 160 + ((i * 197) % 600),
        y,
        w: 110,
        type,
        dx: type === 'move' ? (i % 2 === 0 ? 110 : -110) : 0,
        dead: false
      });
    }
  }
  update(dt) {
    const dir = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.vx = dir * 320;
    this.px += this.vx * dt;
    if (this.px < 0) this.px = this.W;
    if (this.px > this.W) this.px = 0;

    for (const c of this.clouds) {
      if (c.dx) {
        c.x += c.dx * dt;
        if (c.x < 60 || c.x + c.w > this.W - 60) c.dx *= -1;
      }
    }

    const prevY = this.py;
    this.vy += 1050 * dt;
    this.py += this.vy * dt;

    if (this.vy > 0) {
      for (const c of this.clouds) {
        if (c.dead) continue;
        if (this.px + 14 > c.x && this.px - 14 < c.x + c.w && prevY <= c.y && this.py >= c.y) {
          this.py = c.y;
          this.vy = -560;
          this.fx.burst(this.px, c.y - this.camY, { count: 10, colors: ['#ffffff', c.type === 'crumble' ? '#f59e0b' : '#bae6fd'], speed: 100 });
          this.sound?.jump?.();
          if (c.type === 'crumble') c.dead = true;
          break;
        }
      }
    }

    if (this.py < this.camY + 220) this.camY = this.py - 220;
    this.maxAlt = Math.max(this.maxAlt, Math.round(480 - this.py));
    this.reportScore(this.maxAlt);

    if (this.maxAlt >= 1800) { this.finishStage(3); return; }
    if (this.py - this.camY > this.H + 50) { this.failGame('Fell below the clouds!'); }
  }
  draw(ctx) {
    // Stratosphere Sunlit Sky & High-Altitude Stars at High Altitudes
    drawSky(ctx, this.W, this.H, '#075985', '#0284c7', '#7dd3fc', {
      stars: this.maxAlt > 700, clouds: true, sun: { x: 780, y: 110, r: 44, color: '#fef9c3' }
    });

    for (const c of this.clouds) {
      if (c.dead) continue;
      const sy = c.y - this.camY;
      if (sy < -30 || sy > this.H + 30) continue;
      const topC = c.type === 'crumble' ? '#fbbf24' : (c.type === 'move' ? '#7dd3fc' : '#ffffff');
      const botC = c.type === 'crumble' ? '#b45309' : (c.type === 'move' ? '#0284c7' : '#cbd5e1');
      drawBevelBlock(ctx, c.x, sy, c.w, 18, topC, botC, 9, '#f8fafc');
    }

    drawOrb(ctx, this.px, this.py - this.camY - 14, 15, '#fef9c3', '#fde047', '#ca8a04');

    drawGlassHud(ctx, this.W, 'CLOUD HOPPER', [
      { label: 'ALTITUDE', value: `${this.maxAlt}/1800m`, color: '#fde047' }
    ], `SCORE ${this.score}`);
  }
}
export default CloudHopper;
