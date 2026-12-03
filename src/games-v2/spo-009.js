import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import {
  drawSky,
  drawParallaxHills,
  drawOrb,
  drawCharacterSprite,
  drawGlassHud
} from '../shared/v2/visual-fx.js';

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
    this.animT = 0;
    this.wasGrounded = true;
  }

  update(dt) {
    this.animT += dt;
    const move = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.px = Math.max(40, Math.min(440, this.px + move * 280 * dt));

    if ((this.input.consumePress('KeyW') || this.input.consumePress('Space') || this.input.consumePress('ArrowUp')) && this.py >= 419) {
      this.pvy = -440;
      this.fx.burst(this.px, 444, { count: 8, colors: ['#fde68a', '#f59e0b'], speed: 90, size: 3 });
      if (this.sound?.jump) this.sound.jump();
    }

    this.pvy += 980 * dt;
    this.py = Math.min(420, this.py + this.pvy * dt);
    if (this.py === 420) {
      if (!this.wasGrounded) {
        this.fx.burst(this.px, 444, { count: 6, colors: ['#fef08a', '#d97706'], speed: 60, size: 2.5 });
      }
      this.pvy = 0;
      this.wasGrounded = true;
    } else {
      this.wasGrounded = false;
    }

    // AI tracking
    this.ax = Math.max(520, Math.min(920, this.ax + Math.sign(this.bx - this.ax) * 210 * dt));

    // Ball physics
    this.bvy += 620 * dt;
    this.bx += this.bvx * dt;
    this.by += this.bvy * dt;
    this.fx.trail(this.bx, this.by, { color: 'rgba(254, 240, 138, 0.45)', size: 7, life: 0.2 });

    if (this.bx < 20 || this.bx > this.W - 20) this.bvx *= -1;
    // Net collision
    if (Math.abs(this.bx - 480) < 16 && this.by > 300) this.bvx *= -1;

    // Player hit / spike
    if (Math.hypot(this.bx - this.px, this.by - (this.py - 20)) < 38 && this.bvy > 0) {
      const isSpike = this.py < 410;
      this.bvy = isSpike ? -430 : -380;
      this.bvx = isSpike ? 310 : 220;
      this.reportScore(this.score + 50);
      this.fx.burst(this.bx, this.by, { count: isSpike ? 14 : 7, colors: ['#fef08a', '#38bdf8', '#ffffff'], speed: 150 });
      if (isSpike) this.fx.floatText(this.bx, this.by - 20, 'SPIKE!', '#fef08a', 15);
      if (this.sound?.hit) this.sound.hit();
    }

    // AI hit
    if (Math.hypot(this.bx - this.ax, this.by - (this.ay - 20)) < 38 && this.bvy > 0) {
      this.bvy = -390;
      this.bvx = -220;
      this.fx.burst(this.bx, this.by, { count: 7, colors: ['#fca5a5', '#fef08a'], speed: 110 });
      if (this.sound?.hit) this.sound.hit();
    }

    // Ground point check
    if (this.by >= 445) {
      this.fx.burst(this.bx, 446, { count: 12, colors: ['#fde68a', '#f59e0b'], speed: 120 });
      if (this.bx > 480) {
        this.myPts++;
        this.reportScore(this.score + 250);
        this.fx.floatText(this.bx, 410, '+1 POINT!', '#4ade80', 18);
        if (this.sound?.score) this.sound.score();
      } else {
        this.aiPts++;
        this.fx.floatText(this.bx, 410, 'CPU PT', '#f87171', 16);
      }
      this.bx = 220; this.by = 240; this.bvx = 180; this.bvy = -220;
    }

    if (this.myPts >= 5) this.finishStage(this.aiPts <= 2 ? 3 : 2);
    else if (this.aiPts >= 5) this.failGame();
  }

  draw(ctx) {
    drawSky(ctx, this.W, 445, '#0284c7', '#38bdf8', '#bae6fd', {
      time: this.animT,
      sun: { x: 800, y: 110, r: 44, color: '#fef08a' },
      clouds: true
    });

    // Coastal ocean water strip + horizon dunes
    drawParallaxHills(ctx, this.W, 445, this.animT * 18, [
      { yBase: 365, amp: 14, freq: 0.008, speed: 0.3, color: '#0369a1' },
      { yBase: 388, amp: 8, freq: 0.015, speed: 0.55, color: '#0ea5e9' }
    ]);

    // Decorative Beach Palms on flanks
    for (const [px, lean] of [[70, -1], [890, 1]]) {
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(px, 446);
      ctx.quadraticCurveTo(px + lean * 14, 360, px + lean * 24, 290);
      ctx.stroke();
      ctx.fillStyle = '#15803d';
      for (let a = 0; a < 5; a++) {
        const ang = -Math.PI + a * 0.65;
        ctx.beginPath();
        ctx.ellipse(px + lean * 24 + Math.cos(ang) * 26, 290 + Math.sin(ang) * 14, 28, 7, ang, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Golden Sand Beach Court
    const sandG = ctx.createLinearGradient(0, 445, 0, this.H);
    sandG.addColorStop(0, '#fde68a');
    sandG.addColorStop(0.3, '#f59e0b');
    sandG.addColorStop(1, '#b45309');
    ctx.fillStyle = sandG;
    ctx.fillRect(0, 445, this.W, 95);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(36, 447, this.W - 72, 4);

    // Tensioned Mesh Net & Posts
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(475, 298, 10, 150);
    ctx.strokeStyle = 'rgba(248,250,252,0.55)';
    ctx.lineWidth = 1.5;
    for (let ny = 304; ny < 410; ny += 14) {
      ctx.beginPath(); ctx.moveTo(476, ny); ctx.lineTo(484, ny); ctx.stroke();
    }
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(473, 296, 14, 8);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(478, 272, 4, 26);

    // Articulated Beach Athletes
    drawCharacterSprite(ctx, this.px, this.py + 22, {
      scale: 1.28, bodyCol: '#2563eb', trimCol: '#facc15', facing: 1,
      walkPhase: this.animT * 6, squash: this.py < 415 ? 0.85 : 1, shadow: false
    });
    drawCharacterSprite(ctx, this.ax, this.ay + 22, {
      scale: 1.28, bodyCol: '#ef4444', trimCol: '#f8fafc', facing: -1,
      walkPhase: this.animT * 5, shadow: false
    });

    // Volleyball shadow + paneled orb
    ctx.fillStyle = 'rgba(120, 53, 15, 0.35)';
    ctx.beginPath();
    ctx.ellipse(this.bx, 451, Math.max(8, 18 - (445 - this.by) * 0.03), 5, 0, 0, Math.PI * 2);
    ctx.fill();
    drawOrb(ctx, this.bx, this.by, 15, '#ffffff', '#fef08a', '#d97706');
    ctx.strokeStyle = 'rgba(180, 83, 9, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(this.bx - 3, this.by, 11, -0.7, 1.1);
    ctx.stroke();

    drawGlassHud(ctx, this.W, 'SAND SPIKE PRO', [
      { label: 'SCORE', value: `YOU ${this.myPts} - ${this.aiPts} CPU`, color: '#fde047' },
      { label: 'TARGET', value: 'FIRST TO 5', color: '#38bdf8' }
    ], `PTS ${this.score}`);
  }
}

export default SandSpikeProVolley;
