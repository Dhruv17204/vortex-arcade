import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class PolarisJetpack extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Ice Slide • W/Space: Jetpack Hover • Recharge Fuel on Orange Thermal Pads • P: Pause';
  }
  setupWorld() {
    this.px = 80; this.py = 380; this.vx = 0; this.vy = 0; this.fuel = 100;
  }
  update(dt) {
    const move = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.vx = (this.vx + move * 320 * dt) * Math.pow(0.7, dt);
    this.px = Math.max(30, Math.min(this.W - 30, this.px + this.vx * dt));
    if (this.input.anyDown(['KeyW', 'Space', 'ArrowUp']) && this.fuel > 0) {
      this.vy = Math.max(-280, this.vy - 920 * dt); this.fuel = Math.max(0, this.fuel - 30 * dt);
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
    ctx.fillStyle = '#082f49'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#bae6fd'; ctx.fillRect(0, 400, this.W, 140);
    ctx.fillStyle = '#f97316'; ctx.fillRect(400, 392, 80, 10);
    ctx.fillStyle = '#22c55e'; ctx.fillRect(870, 320, 30, 80);
    ctx.fillStyle = '#facc15'; ctx.fillRect(this.px - 12, this.py - 20, 24, 40);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`POLARIS JETPACK • FUEL: ${Math.round(this.fuel)}% • DIST: ${Math.round(this.px)}/870`, 20, 30);
  }
}
export default PolarisJetpack;
