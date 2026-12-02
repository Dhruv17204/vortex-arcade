import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class NeonParkourOverdrive extends BaseCanvas2DGame {
  getControls() {
    return 'D: Sprint • Space/W: Vault/Wall-Kick • S: Momentum Slide • Reach Finish Gate • P: Pause';
  }
  setupWorld() {
    this.px = 80; this.py = 380; this.vx = 180; this.vy = 0; this.slide = 0;
    this.blocks = [{ x: 320, y: 340, w: 40, h: 60 }, { x: 580, y: 280, w: 120, h: 20 }];
  }
  update(dt) {
    if (this.slide > 0) this.slide -= dt;
    const sprint = this.input.anyDown(['KeyD', 'ArrowRight']) ? 260 : 180;
    if (this.input.consumePress('KeyS')) { this.slide = 0.45; this.vx = 340; }
    if ((this.input.consumePress('Space') || this.input.consumePress('KeyW')) && this.py >= 379) { this.vy = -440; if (this.sound?.jump) this.sound.jump(); }
    this.vx = Math.max(sprint, this.vx * Math.pow(0.5, dt));
    this.px += this.vx * dt;
    this.vy += 980 * dt; this.py = Math.min(380, this.py + this.vy * dt); if (this.py === 380) this.vy = 0;
    this.reportScore(Math.round(this.px));
    if (this.px >= 900) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 400, this.W, 140);
    ctx.fillStyle = '#a855f7'; for (const b of this.blocks) ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = '#22c55e'; ctx.fillRect(885, 320, 24, 80);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(this.px - 12, this.py - (this.slide > 0 ? 10 : 30), 24, this.slide > 0 ? 30 : 50);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`NEON PARKOUR • DIST: ${Math.round(this.px)}/900M • S: SLIDE • SPACE: VAULT`, 20, 30);
  }
}
export default NeonParkourOverdrive;
