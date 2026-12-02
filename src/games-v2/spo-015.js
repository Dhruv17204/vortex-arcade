import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class BullseyeBar extends BaseCanvas2DGame {
  getControls() {
    return 'Space: Lock X-Axis -> Lock Y-Axis & Throw Dart • Reach 150+ Points in 6 Darts • P: Pause';
  }

  setupWorld() {
    this.cx = 480;
    this.cy = 270;
    this.phase = 'X'; // X -> Y
    this.aimX = 480;
    this.aimY = 270;
    this.t = 0;
    this.dartsLeft = 6;
    this.targetPts = 150;
    this.lastHit = 'Lock X then Y with Space!';
  }

  update(dt) {
    this.t += dt * 2.8;
    if (this.phase === 'X') {
      this.aimX = this.cx + Math.sin(this.t) * 140;
    } else {
      this.aimY = this.cy + Math.cos(this.t * 1.15) * 140;
    }

    if (this.input.consumePress('Space') && this.dartsLeft > 0) {
      if (this.phase === 'X') {
        this.phase = 'Y';
      } else {
        this.phase = 'X';
        this.dartsLeft--;
        const r = Math.hypot(this.aimX - this.cx, this.aimY - this.cy);
        const pts = r < 22 ? 50 : (r < 60 ? 30 : (r < 110 ? 20 : 10));
        this.lastHit = r < 22 ? 'BULLSEYE (+50)!' : `RING HIT (+${pts})`;
        this.reportScore(this.score + pts);
        if (this.sound?.score) this.sound.score();
        if (this.score >= this.targetPts) this.finishStage(this.dartsLeft >= 2 ? 3 : 2);
        else if (this.dartsLeft <= 0) this.failGame();
      }
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(0, 0, this.W, this.H);

    const rings = [[140, '#1e293b'], [110, '#22c55e'], [60, '#f8fafc'], [22, '#ef4444']];
    for (const [rad, col] of rings) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(this.cx, this.cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(this.aimX - 14, this.aimY); ctx.lineTo(this.aimX + 14, this.aimY);
    ctx.moveTo(this.aimX, this.aimY - 14); ctx.lineTo(this.aimX, this.aimY + 14);
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 16px Inter, sans-serif';
    ctx.fillText(`BULLSEYE BAR • SCORE: ${this.score}/${this.targetPts} • DARTS: ${this.dartsLeft} • ${this.lastHit}`, 24, 34);
  }
}

export default BullseyeBar;
