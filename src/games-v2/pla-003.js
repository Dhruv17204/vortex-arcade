import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class TidecallerCoralKingdom extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Move/Swim • E: Raise/Lower Tide Level • Space: Bubble-Shield Dash • Collect 3 Pearls • P: Pause';
  }
  setupWorld() {
    this.px = 100; this.py = 400; this.vy = 0; this.tideHigh = false; this.pearls = 0;
    this.pearlList = [{ x: 340, y: 180, taken: false }, { x: 600, y: 380, taken: false }, { x: 820, y: 160, taken: false }];
  }
  update(dt) {
    if (this.input.consumePress('KeyE')) { this.tideHigh = !this.tideHigh; if (this.sound?.click) this.sound.click(); }
    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    this.px = Math.max(30, Math.min(this.W - 30, this.px + mx * 220 * dt));
    if (this.input.consumePress('Space')) { this.px = Math.min(this.W - 30, this.px + (mx >= 0 ? 90 : -90)); if (this.sound?.jump) this.sound.jump(); }
    if (this.tideHigh) {
      this.py = Math.max(80, Math.min(420, this.py + my * 200 * dt));
    } else {
      this.vy += 800 * dt; this.py = Math.min(420, this.py + this.vy * dt);
      if (this.py === 420) this.vy = 0;
      if (this.input.isDown('KeyW') && this.py >= 419) this.vy = -420;
    }
    for (const p of this.pearlList) {
      if (!p.taken && Math.hypot(p.x - this.px, p.y - this.py) < 32) { p.taken = true; this.pearls++; this.reportScore(this.score + 400); if (this.sound?.score) this.sound.score(); }
    }
    if (this.pearls >= 3) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#082f49'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = this.tideHigh ? 'rgba(14, 165, 233, 0.45)' : 'rgba(14, 165, 233, 0.15)';
    ctx.fillRect(0, this.tideHigh ? 80 : 380, this.W, this.H);
    for (const p of this.pearlList) if (!p.taken) { ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(p.x, p.y, 12, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#22d3ee'; ctx.beginPath(); ctx.arc(this.px, this.py, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`TIDECALLER • PEARLS: ${this.pearls}/3 • TIDE: ${this.tideHigh ? 'HIGH (SWIM)' : 'LOW'} (E)`, 20, 30);
  }
}
export default TidecallerCoralKingdom;
