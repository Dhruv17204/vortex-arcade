import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawBevelBlock, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class PolarisJetpack extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Ice Slide • W/Space: Jetpack Hover • Recharge Fuel on Orange Thermal Pads • P: Pause';
  }
  setupWorld() {
    this.px = 80; this.py = 380; this.vx = 0; this.vy = 0; this.fuel = 100; this.animT = 0;
  }
  update(dt) {
    this.animT += dt;
    const move = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.vx = (this.vx + move * 320 * dt) * Math.pow(0.7, dt);
    this.px = Math.max(30, Math.min(this.W - 30, this.px + this.vx * dt));
    if (this.input.anyDown(['KeyW', 'Space', 'ArrowUp']) && this.fuel > 0) {
      this.vy = Math.max(-280, this.vy - 920 * dt); this.fuel = Math.max(0, this.fuel - 30 * dt);
      this.fx.trail(this.px, this.py + 22, { color: 'rgba(249, 115, 22, 0.65)', size: 7, life: 0.22, vy: 80 });
    } else {
      this.vy += 650 * dt;
    }
    this.py = Math.max(40, Math.min(380, this.py + this.vy * dt));
    if (this.py === 380) this.vy = 0;
    if (Math.abs(this.px - 440) < 48 && this.py >= 370) this.fuel = Math.min(100, this.fuel + 60 * dt);
    this.reportScore(Math.round(this.px));
    if (this.px >= 870) this.finishStage(3);
  }
  draw(ctx) {
    // Polar Aurora Night Sky & Arctic Glacier Ridge
    drawSky(ctx, this.W, 400, '#020617', '#082f49', '#0369a1', { time: this.animT, stars: true });
    ctx.fillStyle = 'rgba(74, 222, 128, 0.14)';
    ctx.beginPath(); ctx.ellipse(480, 120, 360, 45, 0.08, 0, Math.PI * 2); ctx.fill();
    drawParallaxHills(ctx, this.W, 410, this.px * 0.25, [{ yBase: 365, amp: 28, freq: 0.008, speed: 0.3, color: '#0c4a6e' }]);

    // Icy Glacier Floor, Thermal Fuel Pad & Airlock Exit
    drawBevelBlock(ctx, 0, 400, this.W, 140, '#e0f2fe', '#7dd3fc', 0, '#ffffff');
    drawBevelBlock(ctx, 398, 390, 84, 14, '#f97316', '#9a3412', 4, '#facc15');
    drawBevelBlock(ctx, 868, 316, 36, 84, '#4ade80', '#15803d', 6, '#bbf7d0');

    drawCharacterSprite(ctx, this.px, this.py + 20, {
      scale: 1.25, bodyCol: '#facc15', trimCol: '#0284c7', facing: 1, hat: 'helmet', shadow: true
    });

    drawGlassHud(ctx, this.W, 'POLARIS JETPACK', [
      { label: 'FUEL', value: `${Math.round(this.fuel)}%`, color: this.fuel > 25 ? '#f97316' : '#ef4444' },
      { label: 'GOAL', value: `${Math.round(this.px)}/870m`, color: '#38bdf8' }
    ], `SCORE ${this.score}`);
  }
}
export default PolarisJetpack;
