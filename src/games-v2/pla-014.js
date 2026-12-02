import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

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
    ctx.fillStyle = '#0c4a6e'; ctx.fillRect(0, 0, this.W, this.H);
    for (const c of this.clouds) {
      if (c.dead) continue;
      const sy = c.y - this.camY;
      if (sy < -30 || sy > this.H + 30) continue;
      ctx.fillStyle = c.type === 'crumble' ? '#f59e0b' : (c.type === 'move' ? '#38bdf8' : '#f8fafc');
      ctx.fillRect(c.x, sy, c.w, 16);
    }
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(this.px, this.py - this.camY - 14, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`CLOUD HOPPER • ALTITUDE: ${this.maxAlt}/1800M`, 20, 30);
  }
}
export default CloudHopper;
