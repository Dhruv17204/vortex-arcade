import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class VelocityVelodrome extends BaseCanvas2DGame {
  getControls() {
    return 'W/Up: Pedal Sprint • A/D: Bank Inner/Outer Lane • Draft Behind Rival to Recharge Stamina • P: Pause';
  }

  setupWorld() {
    this.cx = this.W / 2;
    this.cy = this.H / 2;
    this.rx = 340;
    this.ry = 175;
    this.ang = 0;
    this.prevAng = 0;
    this.laneOffset = 0;
    this.speed = 0.7;
    this.stamina = 100;
    this.laps = 0;
    this.aiAng = 0.25;
  }

  update(dt) {
    const sprint = this.input.anyDown(['KeyW', 'ArrowUp', 'Space']) && this.stamina > 5;
    const bank = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);

    this.laneOffset = Math.max(-36, Math.min(36, this.laneOffset + bank * 90 * dt));

    // Drafting behind AI rider restores stamina!
    const diff = (this.aiAng - this.ang + Math.PI * 2) % (Math.PI * 2);
    const drafting = diff > 0.05 && diff < 0.45;
    if (drafting) this.stamina = Math.min(100, this.stamina + 28 * dt);

    if (sprint) {
      this.speed = Math.min(1.65, this.speed + 1.2 * dt);
      if (!drafting) this.stamina = Math.max(0, this.stamina - 20 * dt);
    } else {
      this.speed = Math.max(0.85, this.speed - 0.6 * dt);
      this.stamina = Math.min(100, this.stamina + 10 * dt);
    }

    // Inner lane banking bonus
    const bankMult = this.laneOffset < -10 ? 1.1 : 1.0;
    this.prevAng = this.ang;
    this.ang = (this.ang + this.speed * bankMult * dt) % (Math.PI * 2);
    if (this.ang < this.prevAng) {
      this.laps++;
      if (this.sound?.score) this.sound.score();
    }

    this.aiAng = (this.aiAng + 1.05 * dt) % (Math.PI * 2);
    this.reportScore(this.laps * 400 + Math.round((this.ang / (Math.PI * 2)) * 300));

    if (this.laps >= 3) {
      this.finishStage(3);
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#451a03';
    ctx.fillRect(0, 0, this.W, this.H);

    // Banked wooden track
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 90;
    ctx.beginPath();
    ctx.ellipse(this.cx, this.cy, this.rx, this.ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    // AI Cyclist
    const ax = this.cx + Math.cos(this.aiAng) * this.rx;
    const ay = this.cy + Math.sin(this.aiAng) * this.ry;
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(ax, ay, 11, 0, Math.PI * 2);
    ctx.fill();

    // Player Cyclist
    const px = this.cx + Math.cos(this.ang) * (this.rx + this.laneOffset);
    const py = this.cy + Math.sin(this.ang) * (this.ry + this.laneOffset);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(px, py, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 16px Inter, sans-serif';
    ctx.fillText(`VELOCITY VELODROME • LAP ${Math.min(3, this.laps + 1)}/3 • STAMINA: ${Math.round(this.stamina)}%`, 24, 32);
  }
}

export default VelocityVelodrome;
