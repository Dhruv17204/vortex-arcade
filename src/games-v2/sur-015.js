import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class DuckAndShootGallery extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Aim Crosshair • Space: Shoot Target • E: Precision Reload • Hit 6 Targets • P: Pause';
  }

  setupWorld() {
    this.ax = 480; this.ay = 240; this.ammo = 6; this.hits = 0;
    this.targets = [{ x: 180, y: 180, vx: 130, gold: false }, { x: 480, y: 240, vx: -150, gold: true }, { x: 760, y: 310, vx: 140, gold: false }];
    this.animT = 0;
  }

  update(dt) {
    this.animT += dt;
    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    this.ax = Math.max(40, Math.min(this.W - 40, this.ax + mx * 340 * dt));
    this.ay = Math.max(40, Math.min(this.H - 40, this.ay + my * 340 * dt));

    for (const t of this.targets) {
      t.x += t.vx * dt;
      if (t.x < 80 || t.x > this.W - 80) t.vx *= -1;
    }
    if (this.input.consumePress('KeyE')) {
      this.ammo = 6;
      this.fx.floatText(this.ax, this.ay - 28, 'RELOADED!', '#38bdf8', 15);
      if (this.sound?.click) this.sound.click();
    }
    if (this.input.consumePress('Space') && this.ammo > 0) {
      this.ammo--;
      this.fx.burst(this.ax, this.ay, { count: 7, colors: ['#facc15', '#ffffff'], speed: 90 });
      for (const t of this.targets) {
        if (Math.hypot(t.x - this.ax, t.y - this.ay) < 36) {
          this.hits++;
          this.reportScore(this.score + (t.gold ? 300 : 150));
          this.fx.burst(t.x, t.y, { count: 16, colors: [t.gold ? '#facc15' : '#ef4444', '#ffffff'], speed: 160 });
          this.fx.floatText(t.x, t.y - 26, t.gold ? '+300 GOLD!' : '+150!', '#facc15', 16);
          t.x = t.vx > 0 ? 90 : this.W - 90;
          if (this.sound?.score) this.sound.score();
        }
      }
    }
    if (this.hits >= 6) this.finishStage(3);
  }

  draw(ctx) {
    // Carnival Harbor Dusk Gallery Backdrop
    drawSky(ctx, this.W, this.H, '#0c4a6e', '#0369a1', '#38bdf8', { time: this.animT, clouds: true });

    // Wooden Track Rails for Shooting Gallery Targets
    for (const ry of [205, 265, 335]) {
      drawBevelBlock(ctx, 50, ry, this.W - 100, 14, '#1e3a8a', '#0f172a', 4);
    }
    drawBevelBlock(ctx, 0, 445, this.W, 95, '#92400e', '#451a03', 0, '#f59e0b');

    // Gold/Crimson Concentric Bullseye Ducks
    for (const t of this.targets) {
      drawOrb(ctx, t.x, t.y, 26, '#ffffff', t.gold ? '#facc15' : '#ef4444', t.gold ? '#a16207' : '#991b1b');
      drawOrb(ctx, t.x, t.y, 12, '#ffffff', '#f8fafc', '#475569');
      ctx.fillStyle = t.gold ? '#f59e0b' : '#ef4444';
      ctx.beginPath(); ctx.arc(t.x, t.y, 5, 0, Math.PI * 2); ctx.fill();
    }

    // Telescopic Optical Crosshair Reticle
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(this.ax, this.ay, 22, 0, Math.PI * 2);
    ctx.moveTo(this.ax - 28, this.ay); ctx.lineTo(this.ax + 28, this.ay);
    ctx.moveTo(this.ax, this.ay - 28); ctx.lineTo(this.ax, this.ay + 28);
    ctx.stroke();

    drawGlassHud(ctx, this.W, 'SHOOT GALLERY', [
      { label: 'HITS', value: `${this.hits}/6`, color: '#4ade80' },
      { label: 'AMMO', value: `${this.ammo}/6 (E)`, color: '#facc15' }
    ], `SCORE ${this.score}`);
  }
}

export default DuckAndShootGallery;
