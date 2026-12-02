import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class DojoClashKumite extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Footsies • Space: High Kick • F: Low Sweep • E: Throw Counter • First to 3 Points Wins • P: Pause';
  }

  setupWorld() {
    this.px = 320;
    this.ax = 640;
    this.myPts = 0;
    this.aiPts = 0;
    this.cd = 0;
    this.aiTimer = 1.1;
    this.lastCall = 'HAJIME!';
  }

  update(dt) {
    if (this.cd > 0) this.cd -= dt;
    const move = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.px = Math.max(120, Math.min(this.ax - 44, this.px + move * 230 * dt));

    const dist = this.ax - this.px;
    if (this.cd <= 0 && dist < 96) {
      if (this.input.consumePress('Space') || this.input.consumePress('KeyF') || this.input.consumePress('KeyE')) {
        this.cd = 0.45;
        this.myPts++;
        this.lastCall = 'IPPON! POINT!';
        this.reportScore(this.myPts * 400);
        this.px = 320; this.ax = 640;
        if (this.sound?.score) this.sound.score();
      }
    }

    this.aiTimer -= dt;
    if (this.aiTimer <= 0) {
      this.aiTimer = 1.2;
      if (dist < 80) {
        this.aiPts++;
        this.lastCall = 'CPU POINT!';
        this.px = 320; this.ax = 640;
        if (this.sound?.hit) this.sound.hit();
      }
    }
    this.ax = Math.min(840, Math.max(this.px + 52, this.ax - 90 * dt));

    if (this.myPts >= 3) this.finishStage(this.aiPts === 0 ? 3 : 2);
    else if (this.aiPts >= 3) this.failGame();
  }

  draw(ctx) {
    ctx.fillStyle = '#292018';
    ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(100, 390, 760, 22);

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(this.px - 16, 320, 32, 70);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(this.ax - 16, 320, 32, 70);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 18px Inter, sans-serif';
    ctx.fillText(`DOJO CLASH: KUMITE • YOU ${this.myPts} - ${this.aiPts} CPU • ${this.lastCall}`, 24, 34);
  }
}

export default DojoClashKumite;
