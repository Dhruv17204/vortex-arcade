import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class PocketBilliards8 extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Aim Cue • Q/E: English Spin • Space: Strike Cue Ball • Pocket All Object Balls • P: Pause';
  }

  setupWorld() {
    this.cue = { x: 260, y: 270, vx: 0, vy: 0 };
    this.aim = 0;
    this.spin = 0;
    this.shots = 0;
    this.pockets = [
      { x: 100, y: 90 }, { x: 480, y: 90 }, { x: 860, y: 90 },
      { x: 100, y: 450 }, { x: 480, y: 450 }, { x: 860, y: 450 }
    ];
    this.balls = [
      { x: 620, y: 270, vx: 0, vy: 0, color: '#ef4444', sunk: false },
      { x: 660, y: 245, vx: 0, vy: 0, color: '#facc15', sunk: false },
      { x: 660, y: 295, vx: 0, vy: 0, color: '#111827', sunk: false }
    ];
  }

  isMoving() {
    return Math.hypot(this.cue.vx, this.cue.vy) > 4 || this.balls.some((b) => !b.sunk && Math.hypot(b.vx, b.vy) > 4);
  }

  update(dt) {
    if (!this.isMoving()) {
      const turn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
      this.aim += turn * 1.8 * dt;
      if (this.input.consumePress('KeyQ')) this.spin = -0.25;
      if (this.input.consumePress('KeyE')) this.spin = 0.25;
      if (this.input.consumePress('Space')) {
        this.shots++;
        this.cue.vx = Math.cos(this.aim) * 480;
        this.cue.vy = Math.sin(this.aim) * 480;
        if (this.sound?.hit) this.sound.hit();
      }
    }

    const allBalls = [this.cue, ...this.balls.filter((b) => !b.sunk)];
    for (const b of allBalls) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vx *= Math.pow(0.28, dt);
      b.vy *= Math.pow(0.28, dt);
      if (b.x < 105 || b.x > 855) { b.vx *= -0.85; b.x = Math.max(105, Math.min(855, b.x)); }
      if (b.y < 95 || b.y > 445) { b.vy *= -0.85; b.y = Math.max(95, Math.min(445, b.y)); }
    }

    // Ball-ball collisions
    for (let i = 0; i < allBalls.length; i++) {
      for (let j = i + 1; j < allBalls.length; j++) {
        const a = allBalls[i];
        const b = allBalls[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d > 0 && d < 24) {
          const nx = dx / d; const ny = dy / d;
          const dv = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
          if (dv > 0) {
            a.vx -= dv * nx; a.vy -= dv * ny;
            b.vx += dv * nx; b.vy += dv * ny;
            if (this.sound?.click) this.sound.click();
          }
        }
      }
    }

    // Pocket checks
    for (const b of this.balls) {
      if (b.sunk) continue;
      if (this.pockets.some((p) => Math.hypot(p.x - b.x, p.y - b.y) < 26)) {
        b.sunk = true;
        this.reportScore(this.score + 400);
        if (this.sound?.score) this.sound.score();
      }
    }

    if (this.balls.every((b) => b.sunk)) {
      this.finishStage(this.shots <= 6 ? 3 : 2);
    } else if (this.shots >= 12 && !this.isMoving()) {
      this.failGame();
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#451a03';
    ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(90, 80, 780, 380);

    for (const p of this.pockets) {
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 18, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!this.isMoving()) {
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(this.cue.x, this.cue.y);
      ctx.lineTo(this.cue.x + Math.cos(this.aim) * 160, this.cue.y + Math.sin(this.aim) * 160);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(this.cue.x, this.cue.y, 12, 0, Math.PI * 2);
    ctx.fill();

    for (const b of this.balls) {
      if (b.sunk) continue;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 16px Inter, sans-serif';
    const rem = this.balls.filter((b) => !b.sunk).length;
    ctx.fillText(`POCKET BILLIARDS 8 • BALLS LEFT: ${rem} • SHOTS: ${this.shots}/12`, 24, 34);
  }
}

export default PocketBilliards8;
