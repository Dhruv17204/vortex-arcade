import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class BowAndWindTarget extends BaseCanvas2DGame {
  getControls() {
    return 'W/S: Aim Elevation • Space: Draw & Fire Arrow • Compensate for Wind Flag! • P: Pause';
  }

  setupWorld() {
    this.aimY = 260;
    this.wind = -35;
    this.target = { x: 790, y: 260, vy: 80 };
    this.arrows = [];
    this.hits = 0;
    this.quiver = 8;
  }

  update(dt) {
    const move = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    this.aimY = Math.max(90, Math.min(450, this.aimY + move * 220 * dt));

    this.target.y += this.target.vy * dt;
    if (this.target.y < 100 || this.target.y > 440) this.target.vy *= -1;

    if (this.input.consumePress('Space') && this.quiver > 0) {
      this.quiver--;
      this.arrows.push({ x: 140, y: this.aimY, vx: 620, vy: (this.aimY - 270) * 0.25 + this.wind * 0.6, active: true });
      if (this.sound?.hit) this.sound.hit();
    }

    for (const a of this.arrows) {
      if (!a.active) continue;
      a.vy += 120 * dt;
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      if (Math.hypot(a.x - this.target.x, a.y - this.target.y) < 34) {
        a.active = false;
        this.hits++;
        this.reportScore(this.score + 300);
        if (this.sound?.score) this.sound.score();
      } else if (a.x > this.W) {
        a.active = false;
      }
    }

    if (this.hits >= 3) this.finishStage(this.quiver >= 3 ? 3 : 2);
    else if (this.quiver <= 0 && this.arrows.every((a) => !a.active)) this.failGame();
  }

  draw(ctx) {
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(0, 0, this.W, this.H);

    // Moving Target
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.arc(this.target.x, this.target.y, 32, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(this.target.x, this.target.y, 14, 0, Math.PI * 2); ctx.fill();

    // Archer sight
    ctx.fillStyle = '#d97706';
    ctx.fillRect(110, this.aimY - 22, 16, 44);
    ctx.strokeStyle = '#facc15';
    ctx.beginPath(); ctx.moveTo(130, this.aimY); ctx.lineTo(200, this.aimY); ctx.stroke();

    for (const a of this.arrows) {
      if (!a.active) continue;
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(a.x - 10, a.y - 2, 20, 4);
    }

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 16px Inter, sans-serif';
    ctx.fillText(`BOW & WIND • HITS: ${this.hits}/3 • ARROWS: ${this.quiver} • WIND: ${this.wind}`, 24, 34);
  }
}

export default BowAndWindTarget;
