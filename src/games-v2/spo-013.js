import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class PenaltyAce extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Aim Shot / Dive • Q/E: Swerve Curve • Space: Kick / Dive • Best of 5 • P: Pause';
  }

  setupWorld() {
    this.aimX = 480;
    this.curve = 0;
    this.keeperX = 480;
    this.myGoals = 0;
    this.kicksLeft = 5;
    this.msg = 'Aim (A/D) + Curve (Q/E) and press Space to shoot!';
  }

  update(dt) {
    const move = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.aimX = Math.max(260, Math.min(700, this.aimX + move * 260 * dt));
    if (this.input.consumePress('KeyQ')) this.curve = -45;
    if (this.input.consumePress('KeyE')) this.curve = 45;

    if (this.input.consumePress('Space') && this.kicksLeft > 0) {
      this.kicksLeft--;
      const finalX = Math.max(250, Math.min(710, this.aimX + this.curve));
      this.keeperX = 280 + Math.random() * 400;
      if (Math.abs(finalX - this.keeperX) > 58) {
        this.myGoals++;
        this.msg = 'GOAL! Top corner!';
        this.reportScore(this.myGoals * 300);
        if (this.sound?.score) this.sound.score();
      } else {
        this.msg = 'SAVED by the keeper!';
        if (this.sound?.hit) this.sound.hit();
      }
      this.curve = 0;

      if (this.myGoals >= 3) this.finishStage(3);
      else if (this.kicksLeft <= 0) this.failGame();
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#14532d';
    ctx.fillRect(0, 0, this.W, this.H);

    // Goal frame
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 8;
    ctx.strokeRect(240, 110, 480, 190);

    // Keeper
    ctx.fillStyle = '#facc15';
    ctx.fillRect(this.keeperX - 24, 190, 48, 100);

    // Aim target
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(this.aimX + this.curve, 200, 18, 0, Math.PI * 2);
    ctx.stroke();

    // Ball
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(480, 440, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 16px Inter, sans-serif';
    ctx.fillText(`PENALTY ACE • GOALS: ${this.myGoals}/3 • KICKS LEFT: ${this.kicksLeft}`, 24, 34);
    ctx.fillStyle = '#fde047';
    ctx.fillText(this.msg, 24, 505);
  }
}

export default PenaltyAce;
