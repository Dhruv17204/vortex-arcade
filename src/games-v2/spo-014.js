import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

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
    this.fx.trail(this.bx, this.by, { color: smash > 1 ? 'rgba(250, 204, 21, 0.55)' : 'rgba(248, 250, 252, 0.35)', size: 6, life: 0.18 });

    if (this.by < 40 || this.by > 500) {
      this.bvy *= -1;
      this.fx.burst(this.bx, this.by, { count: 5, colors: ['#f8fafc', '#38bdf8'], speed: 70 });
    }
    if (this.bx < 96 && this.bx > 68 && Math.abs(this.by - this.py) < 52 && this.bvx < 0) {
      this.bvx = Math.abs(this.bvx) * smash;
      this.bvy += (this.by - this.py) * 3;
      this.reportScore(this.score + 50);
      this.fx.burst(this.bx, this.by, { count: smash > 1 ? 14 : 8, colors: ['#38bdf8', '#facc15'], speed: 140 });
      if (this.sound?.hit) this.sound.hit();
    }
    if (this.bx > 864 && this.bx < 892 && Math.abs(this.by - this.ay) < 52 && this.bvx > 0) {
      this.bvx = -Math.abs(this.bvx);
      this.fx.burst(this.bx, this.by, { count: 8, colors: ['#ef4444', '#f8fafc'], speed: 120 });
      if (this.sound?.hit) this.sound.hit();
    }

    if (this.bx > this.W) {
      this.myPts++;
      this.reportScore(this.score + 250);
      this.fx.floatText(760, this.by, '+1 POINT!', '#4ade80', 18);
      this.bx = 480; this.by = 270; this.bvx = -290; this.bvy = 120;
      if (this.sound?.score) this.sound.score();
    } else if (this.bx < 0) {
      this.aiPts++;
      this.fx.floatText(160, this.by, 'CPU PT', '#f87171', 16);
      this.bx = 480; this.by = 270; this.bvx = 290; this.bvy = -120;
    }

    if (this.myPts >= 5) this.finishStage(this.aiPts <= 2 ? 3 : 2);
    else if (this.aiPts >= 5) this.failGame();
  }

  draw(ctx) {
    // Indoor Championship Arena Floor with Overhead Spot
    const bg = ctx.createRadialGradient(480, 270, 60, 480, 270, 560);
    bg.addColorStop(0, '#1e293b');
    bg.addColorStop(1, '#090d16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.W, this.H);

    // Olympic Blue Table Tennis Surface & White Lines
    drawBevelBlock(ctx, 56, 36, 848, 468, '#1d4ed8', '#1e3a8a', 8, '#f8fafc');
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.7)';
    ctx.lineWidth = 3;
    ctx.strokeRect(64, 44, 832, 452);
    ctx.beginPath(); ctx.moveTo(64, 270); ctx.lineTo(896, 270); ctx.stroke();

    // Tensioned Center Net + Brackets
    ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.fillRect(477, 36, 6, 468);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(472, 32, 16, 10);
    ctx.fillRect(472, 498, 16, 10);

    // Beveled Table Tennis Paddles (cyan vs crimson)
    drawBevelBlock(ctx, 74, this.py - 46, 16, 92, '#38bdf8', '#0284c7', 8, '#e0f2fe');
    drawBevelBlock(ctx, 870, this.ay - 46, 16, 92, '#f87171', '#b91c1c', 8, '#fee2e2');

    // Speed Celluloid Ball
    drawOrb(ctx, this.bx, this.by, 11, '#ffffff', '#fde047', '#ca8a04');

    drawGlassHud(ctx, this.W, 'PING PONG BLITZ', [
      { label: 'MATCH', value: `YOU ${this.myPts} - ${this.aiPts} CPU`, color: '#facc15' },
      { label: 'TARGET', value: 'FIRST TO 5', color: '#38bdf8' }
    ], `SCORE ${this.score}`);
  }
}

export default PingPongBlitz;
