import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class MossAndStone extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Push Statue & Walk • Space/W: Jump • Push Statue Onto Weight Switch to Open Exit • P: Pause';
  }
  setupWorld() {
    this.px = 100; this.py = 380; this.vy = 0; this.statueX = 240; this.switchX = 460; this.gateOpen = false;
  }
  update(dt) {
    const move = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    let nx = Math.max(30, Math.min(this.W - 30, this.px + move * 200 * dt));
    if (Math.abs(nx - this.statueX) < 32 && this.py > 340) {
      this.statueX = Math.max(80, Math.min(620, this.statueX + move * 140 * dt));
      nx = this.statueX - Math.sign(move || 1) * 32;
    }
    if (!this.gateOpen && nx > 670) nx = 670;
    this.px = nx;
    if ((this.input.consumePress('Space') || this.input.consumePress('KeyW')) && this.py >= 379) { this.vy = -420; if (this.sound?.jump) this.sound.jump(); }
    this.vy += 900 * dt; this.py = Math.min(380, this.py + this.vy * dt); if (this.py === 380) this.vy = 0;
    if (!this.gateOpen && Math.abs(this.statueX - this.switchX) < 28) { this.gateOpen = true; this.reportScore(400); if (this.sound?.score) this.sound.score(); }
    if (this.gateOpen && this.px >= 840) { this.reportScore(1000); this.finishStage(3); }
  }
  draw(ctx) {
    ctx.fillStyle = '#064e3b'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#14532d'; ctx.fillRect(0, 400, this.W, 140);
    ctx.fillStyle = this.gateOpen ? '#4ade80' : '#facc15'; ctx.fillRect(this.switchX - 20, 394, 40, 8);
    if (!this.gateOpen) { ctx.fillStyle = '#78716c'; ctx.fillRect(680, 260, 20, 140); }
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(this.statueX - 18, 355, 36, 45);
    ctx.fillStyle = '#22c55e'; ctx.fillRect(840, 320, 30, 80);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(this.px - 14, this.py - 20, 28, 40);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`MOSS & STONE • GATE: ${this.gateOpen ? 'OPEN' : 'LOCKED'} • PUSH STATUE TO SWITCH`, 20, 30);
  }
}
export default MossAndStone;
