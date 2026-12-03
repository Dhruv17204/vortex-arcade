import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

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
        this.fx.burst(this.bx, this.by, { count: 7, colors: ['#4ade80', '#ffffff'], speed: 80 });
        if (this.sound?.hit) this.sound.hit();
      }
    } else {
      this.bx += this.bvx * dt;
      this.by += this.bvy * dt;
      this.bvx *= Math.pow(0.28, dt);
      this.bvy *= Math.pow(0.28, dt);
      this.fx.trail(this.bx, this.by, { color: 'rgba(248, 250, 252, 0.4)', size: 5, life: 0.2 });

      if (this.bx < 90 || this.bx > 870) {
        this.bvx *= -0.85;
        this.bx = Math.max(90, Math.min(870, this.bx));
        this.fx.burst(this.bx, this.by, { count: 5, colors: ['#fde68a'], speed: 70 });
      }
      if (this.by < 80 || this.by > 460) {
        this.bvy *= -0.85;
        this.by = Math.max(80, Math.min(460, this.by));
        this.fx.burst(this.bx, this.by, { count: 5, colors: ['#fde68a'], speed: 70 });
      }

      // Divider bank wall
      if (this.bx + 10 > this.wall.x && this.bx - 10 < this.wall.x + this.wall.w && this.by + 10 > this.wall.y && this.by - 10 < this.wall.y + this.wall.h) {
        this.bvx *= -0.85;
        this.bx += this.bvx > 0 ? 12 : -12;
        this.fx.burst(this.bx, this.by, { count: 8, colors: ['#d97706', '#facc15'], speed: 95 });
      }

      if (Math.hypot(this.bx - this.cup.x, this.by - this.cup.y) < 22) {
        this.fx.burst(this.cup.x, this.cup.y, { count: 22, colors: ['#4ade80', '#facc15', '#ffffff'], speed: 180 });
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
    // Tropical Azure Lagoon & Shimmer
    const sea = ctx.createLinearGradient(0, 0, this.W, this.H);
    sea.addColorStop(0, '#0369a1');
    sea.addColorStop(1, '#0284c7');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, this.W, this.H);

    // Sandy Island Coastline Border
    drawBevelBlock(ctx, 64, 56, 832, 428, '#fde68a', '#f59e0b', 20, '#fef3c7');
    // Timber Putting Course Borders + Checkered Mowed Turf
    drawBevelBlock(ctx, 76, 66, 808, 408, '#92400e', '#78350f', 10, '#d97706');
    drawBevelBlock(ctx, 84, 74, 792, 392, '#22c55e', '#15803d', 6, '#4ade80');
    ctx.fillStyle = 'rgba(21, 128, 61, 0.25)';
    for (let x = 84; x < 860; x += 64) ctx.fillRect(x, 74, 32, 392);

    // Tee Mat
    ctx.fillStyle = '#86efac';
    ctx.fillRect(140, 355, 40, 50);

    // Wooden Island Bank Bumper Wall
    drawBevelBlock(ctx, this.wall.x, this.wall.y, this.wall.w, this.wall.h, '#b45309', '#78350f', 6, '#facc15');

    // Pin Cup & Flag
    ctx.fillStyle = '#090d16';
    ctx.beginPath(); ctx.arc(this.cup.x, this.cup.y, 18, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(this.cup.x, this.cup.y); ctx.lineTo(this.cup.x, this.cup.y - 46); ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(this.cup.x, this.cup.y - 46);
    ctx.lineTo(this.cup.x + 28, this.cup.y - 36);
    ctx.lineTo(this.cup.x, this.cup.y - 26);
    ctx.fill();

    if (!this.isRolling()) {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(this.bx, this.by);
      ctx.lineTo(this.bx + Math.cos(this.aim) * 110, this.by + Math.sin(this.aim) * 110);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Dimpled White Golf Ball
    drawOrb(ctx, this.bx, this.by, 11, '#ffffff', '#e2e8f0', '#64748b');

    drawGlassHud(ctx, this.W, 'PUTT-PUTT ISLAND', [
      { label: 'PUTTS', value: `${this.putts}/6`, color: '#facc15' },
      { label: 'PAR', value: '4', color: '#4ade80' }
    ], `SCORE ${this.score}`);
  }
}

export default PuttPuttIsland;
