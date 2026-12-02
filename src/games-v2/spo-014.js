import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class PingPongBlitz extends BaseCanvas2DGame {
  getControls() {
    return 'W/S or A/D: Move Paddle • Space: Smash Return • First to 5 Points Wins! • P: Pause';
  }

  setupWorld() {
    this.py = 270;
    this.ay = 270;
    this.bx = 480; this.by = 270;
    this.bvx = -290; this.bvy = 140;
    this.myPts = 0;
    this.aiPts = 0;
  }

  update(dt) {
    const move = (this.input.anyDown(['KeyS', 'ArrowDown', 'KeyD']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp', 'KeyA']) ? 1 : 0);
    this.py = Math.max(60, Math.min(480, this.py + move * 360 * dt));
    this.ay = Math.max(60, Math.min(480, this.ay + Math.sign(this.by - this.ay) * 230 * dt));

    const smash = this.input.anyDown(['Space']) ? 1.25 : 1.0;
    this.bx += this.bvx * dt;
    this.by += this.bvy * dt;

    if (this.by < 40 || this.by > 500) this.bvy *= -1;
    if (this.bx < 96 && this.bx > 68 && Math.abs(this.by - this.py) < 52 && this.bvx < 0) {
      this.bvx = Math.abs(this.bvx) * smash;
      this.bvy += (this.by - this.py) * 3;
      this.reportScore(this.score + 50);
      if (this.sound?.hit) this.sound.hit();
    }
    if (this.bx > 864 && this.bx < 892 && Math.abs(this.by - this.ay) < 52 && this.bvx > 0) {
      this.bvx = -Math.abs(this.bvx);
      if (this.sound?.hit) this.sound.hit();
    }

    if (this.bx > this.W) {
      this.myPts++;
      this.reportScore(this.score + 250);
      this.bx = 480; this.by = 270; this.bvx = -290; this.bvy = 120;
      if (this.sound?.score) this.sound.score();
    } else if (this.bx < 0) {
      this.aiPts++;
      this.bx = 480; this.by = 270; this.bvx = 290; this.bvy = -120;
    }

    if (this.myPts >= 5) this.finishStage(this.aiPts <= 2 ? 3 : 2);
    else if (this.aiPts >= 5) this.failGame();
  }

  draw(ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(60, 40, 840, 460);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(478, 40, 4, 460);

    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(74, this.py - 45, 16, 90);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(870, this.ay - 45, 16, 90);

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(this.bx, this.by, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 16px Inter, sans-serif';
    ctx.fillText(`PING PONG BLITZ • YOU ${this.myPts} - ${this.aiPts} CPU (FIRST TO 5)`, 24, 28);
  }
}

export default PingPongBlitz;
