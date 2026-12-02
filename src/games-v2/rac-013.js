import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class DriftCircuitX extends BaseCanvas2DGame {
  getControls() {
    return 'W/Up: Throttle • A/D: Steer • Space: Drift • Hit Clipping Zones for Multipliers • P: Pause';
  }

  setupWorld() {
    this.cx = this.W / 2;
    this.cy = this.H / 2;
    this.rx = 320;
    this.ry = 175;
    this.car = { x: this.cx, y: this.cy + this.ry, angle: 0, speed: 0, drift: 0 };
    this.combo = 1;
    this.driftPts = 0;
    this.targetPts = 1800 + this.level * 400;
    this.timeLeft = 65;
    this.smoke = [];
    this.clips = [
      { x: this.cx + this.rx, y: this.cy, r: 44 },
      { x: this.cx - this.rx, y: this.cy, r: 44 },
      { x: this.cx, y: this.cy - this.ry, r: 44 }
    ];
  }

  update(dt) {
    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']);
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']);
    const steer = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const drifting = this.input.anyDown(['Space', 'ShiftLeft']);

    if (throttle) this.car.speed = Math.min(310, this.car.speed + 240 * dt);
    else if (brake) this.car.speed = Math.max(0, this.car.speed - 320 * dt);
    else this.car.speed = Math.max(0, this.car.speed - 90 * dt);

    const turnRate = drifting ? 3.2 : 2.3;
    this.car.angle += steer * turnRate * dt * (this.car.speed > 20 ? 1 : 0.3);
    this.car.drift = drifting && steer !== 0 ? steer * 0.45 : this.car.drift * Math.pow(0.05, dt);

    this.car.x = Math.max(40, Math.min(this.W - 40, this.car.x + Math.cos(this.car.angle) * this.car.speed * dt));
    this.car.y = Math.max(40, Math.min(this.H - 40, this.car.y + Math.sin(this.car.angle) * this.car.speed * dt));

    let inZone = false;
    for (const c of this.clips) {
      if (Math.hypot(this.car.x - c.x, this.car.y - c.y) < c.r + 18) inZone = true;
    }

    if (drifting && Math.abs(steer) > 0 && this.car.speed > 110) {
      this.combo = Math.min(5, this.combo + (inZone ? 1.5 : 0.4) * dt);
      this.driftPts += (inZone ? 220 : 95) * this.combo * dt;
      this.smoke.push({ x: this.car.x, y: this.car.y, life: 0.6 });
    } else {
      this.combo = Math.max(1, this.combo - 0.5 * dt);
    }

    for (const s of this.smoke) s.life -= dt;
    this.smoke = this.smoke.filter((s) => s.life > 0);

    this.timeLeft -= dt;
    this.reportScore(this.driftPts);

    if (this.driftPts >= this.targetPts) {
      this.finishStage(this.timeLeft > 20 ? 3 : 2);
    } else if (this.timeLeft <= 0) {
      this.failGame();
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, this.W, this.H);

    // Oval proving track
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 86;
    ctx.beginPath();
    ctx.ellipse(this.cx, this.cy, this.rx, this.ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 14]);
    ctx.beginPath();
    ctx.ellipse(this.cx, this.cy, this.rx, this.ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Clipping zones
    for (const c of this.clips) {
      ctx.fillStyle = 'rgba(244, 63, 94, 0.25)';
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    for (const s of this.smoke) {
      ctx.fillStyle = `rgba(226,232,240,${s.life * 0.5})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, (1 - s.life) * 14 + 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(this.car.x, this.car.y);
    ctx.rotate(this.car.angle + this.car.drift);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-16, -9, 32, 18);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-4, -7, 14, 14);
    ctx.restore();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 15px Inter, sans-serif';
    ctx.fillText(`DRIFT: ${Math.round(this.driftPts)} / ${this.targetPts} (x${this.combo.toFixed(1)})`, 20, 30);
    ctx.fillText(`TIME: ${Math.max(0, this.timeLeft).toFixed(1)}s`, this.W - 140, 30);
  }
}

export default DriftCircuitX;
