import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class PocketKartClash extends BaseCanvas2DGame {
  getControls() {
    return 'W/Up: Gas • A/D: Steer • Space: Power-Slide Boost • Collect Star Pads • P: Pause';
  }

  setupWorld() {
    this.cx = this.W / 2;
    this.cy = this.H / 2;
    this.rx = 340;
    this.ry = 180;
    this.angle = 0;
    this.radOffset = 0;
    this.speed = 0;
    this.boostTimer = 0;
    this.laps = 0;
    this.targetLaps = 3;
    this.prevAngle = 0;
    this.aiAngle = 0.12;
    this.pads = [1.0, 2.6, 4.4].map((a) => ({ a, active: true }));
  }

  update(dt) {
    const gas = this.input.anyDown(['KeyW', 'ArrowUp']);
    const steer = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    if (this.input.consumePress('Space') && this.boostTimer <= 0) {
      this.boostTimer = 1.1;
    }
    if (this.boostTimer > 0) this.boostTimer -= dt;

    const maxSpd = this.boostTimer > 0 ? 1.55 : 1.15;
    if (gas) this.speed = Math.min(maxSpd, this.speed + 1.2 * dt);
    else this.speed = Math.max(0.25, this.speed - 0.6 * dt);

    this.radOffset = Math.max(-32, Math.min(32, this.radOffset + steer * 85 * dt));
    this.prevAngle = this.angle;
    this.angle = (this.angle + this.speed * dt) % (Math.PI * 2);
    if (this.angle < this.prevAngle) {
      this.laps++;
      if (this.sound?.score) this.sound.score();
    }

    this.aiAngle = (this.aiAngle + (0.95 + this.level * 0.03) * dt) % (Math.PI * 2);

    for (const p of this.pads) {
      if (p.active && Math.abs(this.angle - p.a) < 0.14) {
        p.active = false;
        this.boostTimer = 1.4;
        if (this.sound?.score) this.sound.score();
      }
    }

    this.reportScore(this.laps * 400 + Math.round((this.angle / (Math.PI * 2)) * 300));
    if (this.laps >= this.targetLaps) {
      this.finishStage(3);
    }
  }

  draw(ctx) {
    // Tabletop desk mat
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(0, 0, this.W, this.H);

    // Track loop
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 84;
    ctx.beginPath();
    ctx.ellipse(this.cx, this.cy, this.rx, this.ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Pencil bridge decoration
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(this.cx - 40, this.cy + this.ry - 42, 80, 84);

    // Item pads
    for (const p of this.pads) {
      if (!p.active) continue;
      const px = this.cx + Math.cos(p.a) * this.rx;
      const py = this.cy + Math.sin(p.a) * this.ry;
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(px, py, 10, 0, Math.PI * 2);
      ctx.fill();
    }

    // AI Kart
    const ax = this.cx + Math.cos(this.aiAngle) * (this.rx - 14);
    const ay = this.cy + Math.sin(this.aiAngle) * (this.ry - 14);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(ax, ay, 11, 0, Math.PI * 2);
    ctx.fill();

    // Player Kart
    const px = this.cx + Math.cos(this.angle) * (this.rx + this.radOffset);
    const py = this.cy + Math.sin(this.angle) * (this.ry + this.radOffset);
    ctx.fillStyle = this.boostTimer > 0 ? '#22d3ee' : '#2563eb';
    ctx.beginPath();
    ctx.arc(px, py, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 16px Inter, sans-serif';
    ctx.fillText(`LAP ${Math.min(this.targetLaps, this.laps + 1)}/${this.targetLaps}`, 20, 30);
  }
}

export default PocketKartClash;
