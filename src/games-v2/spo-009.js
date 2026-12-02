import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class SandSpikeProVolley extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Move • W/Space: Jump Spike / Serve • First to 5 Points Wins! • P: Pause';
  }

  setupWorld() {
    this.myPts = 0;
    this.aiPts = 0;
    this.px = 220; this.py = 420; this.pvy = 0;
    this.ax = 740; this.ay = 420;
    this.bx = 220; this.by = 280; this.bvx = 180; this.bvy = -220;
  }

  update(dt) {
    const move = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.px = Math.max(40, Math.min(440, this.px + move * 280 * dt));

    if ((this.input.consumePress('KeyW') || this.input.consumePress('Space') || this.input.consumePress('ArrowUp')) && this.py >= 419) {
      this.pvy = -440;
      if (this.sound?.jump) this.sound.jump();
    }

    this.pvy += 980 * dt;
    this.py = Math.min(420, this.py + this.pvy * dt);
    if (this.py === 420) this.pvy = 0;

    // AI tracking
    this.ax = Math.max(520, Math.min(920, this.ax + Math.sign(this.bx - this.ax) * 210 * dt));

    // Ball physics
    this.bvy += 620 * dt;
    this.bx += this.bvx * dt;
    this.by += this.bvy * dt;

    if (this.bx < 20 || this.bx > this.W - 20) this.bvx *= -1;
    // Net collision
    if (Math.abs(this.bx - 480) < 16 && this.by > 300) this.bvx *= -1;

    // Player hit / spike
    if (Math.hypot(this.bx - this.px, this.by - (this.py - 20)) < 38 && this.bvy > 0) {
      this.bvy = this.py < 410 ? -430 : -380;
      this.bvx = this.py < 410 ? 310 : 220;
      this.reportScore(this.score + 50);
      if (this.sound?.hit) this.sound.hit();
    }

    // AI hit
    if (Math.hypot(this.bx - this.ax, this.by - (this.ay - 20)) < 38 && this.bvy > 0) {
      this.bvy = -390;
      this.bvx = -220;
      if (this.sound?.hit) this.sound.hit();
    }

    // Ground point check
    if (this.by >= 445) {
      if (this.bx > 480) {
        this.myPts++;
        this.reportScore(this.score + 250);
        if (this.sound?.score) this.sound.score();
      } else {
        this.aiPts++;
      }
      this.bx = 220; this.by = 240; this.bvx = 180; this.bvy = -220;
    }

    if (this.myPts >= 5) this.finishStage(this.aiPts <= 2 ? 3 : 2);
    else if (this.aiPts >= 5) this.failGame();
  }

  draw(ctx) {
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(0, 0, this.W, 445);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(0, 445, this.W, 95);

    // Net
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(475, 300, 10, 145);

    // Player & AI
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(this.px - 16, this.py - 36, 32, 60);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(this.ax - 16, this.ay - 36, 32, 60);

    // Ball
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(this.bx, this.by, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 18px Inter, sans-serif';
    ctx.fillText(`SAND SPIKE • YOU ${this.myPts} - ${this.aiPts} CPU (FIRST TO 5)`, 24, 34);
  }
}

export default SandSpikeProVolley;
