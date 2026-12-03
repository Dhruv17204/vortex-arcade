import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawOrb, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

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
    this.animT = 0;
  }

  update(dt) {
    this.animT += dt;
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
      this.fx.trail(this.ball.x, this.ball.y, {
        color: this.streak >= 2 ? 'rgba(244, 63, 94, 0.55)' : 'rgba(249, 115, 22, 0.45)',
        size: 8, life: 0.25
      });
      if (!this.ball.scored && Math.hypot(this.ball.x - this.hoop.x, this.ball.y - this.hoop.y) < 34 && this.ball.vy > 0) {
        this.ball.scored = true;
        this.swishes++;
        this.streak++;
        this.reportScore(this.score + 200 * this.streak);
        this.fx.burst(this.hoop.x, this.hoop.y, { count: 20, colors: ['#facc15', '#f97316', '#38bdf8'], speed: 190 });
        this.fx.floatText(this.hoop.x, this.hoop.y - 26, `SWISH x${this.streak}!`, '#facc15', 18);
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
    // Indoor Hardwood Arena with Crowd Silhouettes & Spotlight
    const bg = ctx.createLinearGradient(0, 0, 0, this.H);
    bg.addColorStop(0, '#090d16');
    bg.addColorStop(0.75, '#1e1b4b');
    bg.addColorStop(1, '#312e81');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.W, this.H);

    // Hardwood floor planks
    drawBevelBlock(ctx, 0, 470, this.W, 70, '#d97706', '#92400e', 0, '#f59e0b');
    ctx.fillStyle = 'rgba(120, 53, 15, 0.45)';
    for (let x = 0; x < this.W; x += 48) ctx.fillRect(x, 470, 2, 70);

    // Dotted Arc Trajectory Preview when ready to shoot
    if (!this.ball) {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.45)';
      const vx0 = this.power * 0.72;
      const vy0 = -this.power * 0.85;
      for (let t = 0.08; t <= 0.65; t += 0.09) {
        const px = 180 + vx0 * t;
        const py = 380 + vy0 * t + 0.5 * 680 * t * t;
        ctx.beginPath(); ctx.arc(px, py, 3.5, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Illuminated Stanchion, Glass Backboard & Swaying Cord Net
    ctx.fillStyle = '#334155';
    ctx.fillRect(786, 175, 16, 295);
    drawBevelBlock(ctx, 778, 102, 16, 118, '#f8fafc', '#cbd5e1', 4, '#38bdf8');
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(712, 194); ctx.lineTo(724, 240); ctx.lineTo(762, 240); ctx.lineTo(774, 194);
    ctx.moveTo(728, 194); ctx.lineTo(745, 240); ctx.moveTo(758, 194); ctx.lineTo(740, 240);
    ctx.stroke();

    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(705, 192); ctx.lineTo(778, 192); ctx.stroke();

    // Articulated Basketball Shooter & Power Meter
    drawCharacterSprite(ctx, 178, 470, {
      scale: 1.45, bodyCol: '#0284c7', trimCol: '#facc15', facing: 1, walkPhase: this.animT * 3, shadow: true
    });
    drawBevelBlock(ctx, 56, 488, 208, 24, '#0f172a', '#1e293b', 6, '#334155');
    const pct = (this.power - 380) / 340;
    drawBevelBlock(ctx, 60, 492, Math.max(12, pct * 200), 16, '#4ade80', '#16a34a', 4);

    // Grooved Basketball
    const bx = this.ball ? this.ball.x : 180;
    const by = this.ball ? this.ball.y : 380;
    if (this.streak >= 2) {
      drawOrb(ctx, bx, by, 16, '#fef08a', '#f43f5e', '#9f1239');
    } else {
      drawOrb(ctx, bx, by, 15, '#fdba74', '#f97316', '#9a3412');
    }

    drawGlassHud(ctx, this.W, 'HOOP SWISH ARCADE', [
      { label: 'MADE', value: `${this.swishes}/4`, color: '#4ade80' },
      { label: 'STREAK', value: `x${this.streak}`, color: '#facc15' },
      { label: 'TIME', value: `${Math.max(0, this.timeLeft).toFixed(1)}s`, color: '#38bdf8' }
    ], `SCORE ${this.score}`);
  }
}

export default HoopSwishArcade;
