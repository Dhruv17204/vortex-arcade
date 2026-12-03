import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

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
        this.fx.burst(this.cue.x, this.cue.y, { count: 7, colors: ['#f8fafc', '#38bdf8'], speed: 80 });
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
            this.fx.burst((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, { count: 6, colors: ['#f8fafc', '#fde047'], speed: 90 });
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
        this.fx.burst(b.x, b.y, { count: 16, colors: [b.color, '#facc15', '#ffffff'], speed: 140 });
        this.fx.floatText(b.x, b.y - 20, 'POCKET +400!', '#4ade80', 15);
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
    // Pool Hall Carpet + Mahogany Rails with Brass Diamonds
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, this.W, this.H);
    drawBevelBlock(ctx, 64, 56, 832, 428, '#78350f', '#451a03', 18, '#b45309');

    // Tournament Green Baize Felt with Overhead Lamp Spotlight
    drawBevelBlock(ctx, 90, 80, 780, 380, '#16a34a', '#14532d', 8, '#166534');
    const spot = ctx.createRadialGradient(480, 270, 40, 480, 270, 420);
    spot.addColorStop(0, 'rgba(254, 249, 195, 0.14)');
    spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = spot;
    ctx.fillRect(90, 80, 780, 380);

    // Rail Sight Diamonds & Baulk Line
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(260, 84); ctx.lineTo(260, 456); ctx.stroke();
    ctx.fillStyle = '#facc15';
    for (let dx = 185; dx <= 775; dx += 98) {
      if (Math.abs(dx - 480) < 25) continue;
      ctx.beginPath(); ctx.arc(dx, 68, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(dx, 472, 3, 0, Math.PI * 2); ctx.fill();
    }

    // Leather & Brass Corner/Side Pockets
    for (const p of this.pockets) {
      ctx.fillStyle = '#d97706';
      ctx.beginPath(); ctx.arc(p.x, p.y, 21, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#090d16';
      ctx.beginPath(); ctx.arc(p.x, p.y, 17, 0, Math.PI * 2); ctx.fill();
    }

    // Aiming Guide + Hardwood Pool Cue Stick
    if (!this.isMoving()) {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(this.cue.x, this.cue.y);
      ctx.lineTo(this.cue.x + Math.cos(this.aim) * 165, this.cue.y + Math.sin(this.aim) * 165);
      ctx.stroke();
      ctx.setLineDash([]);

      // Cue stick behind cue ball
      ctx.save();
      ctx.translate(this.cue.x, this.cue.y);
      ctx.rotate(this.aim);
      ctx.strokeStyle = '#d97706'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(-140, 0); ctx.stroke();
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(-24, -3, 5, 6);
      ctx.restore();
    }

    // Cue Ball & Glossy Object Balls
    drawOrb(ctx, this.cue.x, this.cue.y, 12, '#ffffff', '#f8fafc', '#94a3b8');
    if (this.spin !== 0) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(this.cue.x + this.spin * 16, this.cue.y, 2.5, 0, Math.PI * 2); ctx.fill();
    }

    for (const b of this.balls) {
      if (b.sunk) continue;
      if (b.color === '#111827') {
        drawOrb(ctx, b.x, b.y, 12, '#64748b', '#1e293b', '#020617');
      } else if (b.color === '#ef4444') {
        drawOrb(ctx, b.x, b.y, 12, '#fca5a5', '#ef4444', '#991b1b');
      } else {
        drawOrb(ctx, b.x, b.y, 12, '#fef9c3', '#facc15', '#a16207');
      }
    }

    const rem = this.balls.filter((b) => !b.sunk).length;
    drawGlassHud(ctx, this.W, 'POCKET BILLIARDS 8', [
      { label: 'BALLS LEFT', value: `${rem}`, color: '#facc15' },
      { label: 'SHOTS', value: `${this.shots}/12`, color: '#38bdf8' }
    ], `SCORE ${this.score}`);
  }
}

export default PocketBilliards8;
