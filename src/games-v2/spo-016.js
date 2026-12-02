import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class HoopSwishArcade extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Adjust Shot Arc Power • Space: Shoot Basketball • Build Swish Streaks • P: Pause';
  }

  setupWorld() {
    this.power = 540;
    this.ball = null;
    this.hoop = { x: 740, y: 190 };
    this.streak = 0;
    this.swishes = 0;
    this.timeLeft = 50;
  }

  update(dt) {
    const adj = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.power = Math.max(380, Math.min(720, this.power + adj * 220 * dt));

    if (this.input.consumePress('Space') && !this.ball) {
      this.ball = { x: 180, y: 380, vx: this.power * 0.72, vy: -this.power * 0.85, scored: false };
      if (this.sound?.jump) this.sound.jump();
    }

    if (this.ball) {
      this.ball.vy += 680 * dt;
      this.ball.x += this.ball.vx * dt;
      this.ball.y += this.ball.vy * dt;
      if (!this.ball.scored && Math.hypot(this.ball.x - this.hoop.x, this.ball.y - this.hoop.y) < 34 && this.ball.vy > 0) {
        this.ball.scored = true;
        this.swishes++;
        this.streak++;
        this.reportScore(this.score + 200 * this.streak);
        if (this.sound?.score) this.sound.score();
      }
      if (this.ball.y > this.H + 30 || this.ball.x > this.W + 30) {
        if (!this.ball.scored) this.streak = 0;
        this.ball = null;
      }
    }

    this.timeLeft -= dt;
    if (this.swishes >= 4) this.finishStage(3);
    else if (this.timeLeft <= 0) this.failGame();
  }

  draw(ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, this.W, this.H);

    // Backboard & Rim
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(780, 110, 12, 110);
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(705, 190);
    ctx.lineTo(778, 190);
    ctx.stroke();

    // Shooter & power bar
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(160, 380, 36, 90);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(60, 440, (this.power - 380) / 340 * 200, 18);

    const bx = this.ball ? this.ball.x : 180;
    const by = this.ball ? this.ball.y : 380;
    ctx.fillStyle = this.streak >= 2 ? '#f43f5e' : '#f97316';
    ctx.beginPath();
    ctx.arc(bx, by, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 16px Inter, sans-serif';
    ctx.fillText(`HOOP SWISH • MADE: ${this.swishes}/4 • STREAK: x${this.streak} • TIME: ${Math.max(0, this.timeLeft).toFixed(1)}s`, 24, 34);
  }
}

export default HoopSwishArcade;
