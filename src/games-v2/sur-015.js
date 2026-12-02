import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class DuckAndShootGallery extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Aim Crosshair • Space: Shoot Target • E: Precision Reload • Hit 6 Targets • P: Pause';
  }

  setupWorld() {
    this.ax = 480; this.ay = 240; this.ammo = 6; this.hits = 0;
    this.targets = [{ x: 180, y: 180, vx: 130, gold: false }, { x: 480, y: 240, vx: -150, gold: true }, { x: 760, y: 310, vx: 140, gold: false }];
  }

  update(dt) {
    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    this.ax = Math.max(40, Math.min(this.W - 40, this.ax + mx * 340 * dt));
    this.ay = Math.max(40, Math.min(this.H - 40, this.ay + my * 340 * dt));

    for (const t of this.targets) {
      t.x += t.vx * dt;
      if (t.x < 80 || t.x > this.W - 80) t.vx *= -1;
    }
    if (this.input.consumePress('KeyE')) { this.ammo = 6; if (this.sound?.click) this.sound.click(); }
    if (this.input.consumePress('Space') && this.ammo > 0) {
      this.ammo--;
      for (const t of this.targets) {
        if (Math.hypot(t.x - this.ax, t.y - this.ay) < 36) {
          this.hits++;
          this.reportScore(this.score + (t.gold ? 300 : 150));
          t.x = t.vx > 0 ? 90 : this.W - 90;
          if (this.sound?.score) this.sound.score();
        }
      }
    }
    if (this.hits >= 6) this.finishStage(3);
  }

  draw(ctx) {
    ctx.fillStyle = '#0c4a6e'; ctx.fillRect(0, 0, this.W, this.H);
    for (const t of this.targets) {
      ctx.fillStyle = t.gold ? '#facc15' : '#ef4444';
      ctx.beginPath(); ctx.arc(t.x, t.y, 24, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(this.ax, this.ay, 20, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`SHOOT GALLERY • HITS: ${this.hits}/6 • AMMO: ${this.ammo}/6 (E: RELOAD)`, 20, 30);
  }
}

export default DuckAndShootGallery;
