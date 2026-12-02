import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class PuttPuttIsland extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Aim Putt • Space: Bank-Wall Putt • Sink Ball in <= Par 4 • P: Pause';
  }

  setupWorld() {
    this.bx = 160; this.by = 380;
    this.bvx = 0; this.bvy = 0;
    this.aim = -0.35;
    this.putts = 0;
    this.cup = { x: 780, y: 150 };
    this.wall = { x: 470, y: 180, w: 30, h: 240 }; // Island divider requiring bank or angle
  }

  isRolling() {
    return Math.hypot(this.bvx, this.bvy) > 5;
  }

  update(dt) {
    if (!this.isRolling()) {
      const turn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
      this.aim += turn * 1.9 * dt;
      if (this.input.consumePress('Space')) {
        this.putts++;
        this.bvx = Math.cos(this.aim) * 460;
        this.bvy = Math.sin(this.aim) * 460;
        if (this.sound?.hit) this.sound.hit();
      }
    } else {
      this.bx += this.bvx * dt;
      this.by += this.bvy * dt;
      this.bvx *= Math.pow(0.28, dt);
      this.bvy *= Math.pow(0.28, dt);

      if (this.bx < 90 || this.bx > 870) { this.bvx *= -0.85; this.bx = Math.max(90, Math.min(870, this.bx)); }
      if (this.by < 80 || this.by > 460) { this.bvy *= -0.85; this.by = Math.max(80, Math.min(460, this.by)); }

      // Divider bank wall
      if (this.bx + 10 > this.wall.x && this.bx - 10 < this.wall.x + this.wall.w && this.by + 10 > this.wall.y && this.by - 10 < this.wall.y + this.wall.h) {
        this.bvx *= -0.85;
        this.bx += this.bvx > 0 ? 12 : -12;
      }

      if (Math.hypot(this.bx - this.cup.x, this.by - this.cup.y) < 22) {
        this.reportScore(Math.max(400, (5 - this.putts) * 350));
        this.finishStage(this.putts <= 3 ? 3 : 2);
        return;
      }
      if (!this.isRolling() && this.putts >= 6) {
        this.failGame();
      }
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(80, 70, 800, 400);

    ctx.fillStyle = '#78350f';
    ctx.fillRect(this.wall.x, this.wall.y, this.wall.w, this.wall.h);

    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.arc(this.cup.x, this.cup.y, 18, 0, Math.PI * 2);
    ctx.fill();

    if (!this.isRolling()) {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(this.bx, this.by);
      ctx.lineTo(this.bx + Math.cos(this.aim) * 90, this.by + Math.sin(this.aim) * 90);
      ctx.stroke();
    }

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(this.bx, this.by, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 16px Inter, sans-serif';
    ctx.fillText(`PUTT-PUTT ISLAND • PUTTS: ${this.putts}/6`, 24, 34);
  }
}

export default PuttPuttIsland;
