import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class TurboSprintDragStrip extends BaseCanvas2DGame {
  getControls() {
    return 'W/Up: Throttle • Space: Shift Gear at Redline • Shift: Nitrous • P: Pause';
  }

  setupWorld() {
    this.dist = 0;
    this.finishDist = 402; // quarter mile
    this.speed = 0;
    this.rpm = 1200;
    this.gear = 1;
    this.nitro = 100;
    this.aiDist = 0;
    this.aiSpeed = 0;
    this.perfectShifts = 0;
    this.elapsed = 0;
  }

  update(dt) {
    this.elapsed += dt;
    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']);
    const boost = this.input.anyDown(['ShiftLeft', 'ShiftRight']) && this.nitro > 5;

    if (this.input.consumePress('Space') && this.gear < 6) {
      if (this.rpm >= 6800 && this.rpm <= 8400) {
        this.perfectShifts++;
        this.speed += 14;
        if (this.sound?.score) this.sound.score();
      }
      this.gear++;
      this.rpm = Math.max(2800, this.rpm * 0.56);
    }

    if (throttle) {
      this.rpm = Math.min(8600, this.rpm + (2600 - this.gear * 220) * dt);
      const gearPower = this.rpm > 8450 ? 12 : 42;
      this.speed = Math.min(44 + this.gear * 16, this.speed + gearPower * dt);
    } else {
      this.rpm = Math.max(1000, this.rpm - 2400 * dt);
      this.speed = Math.max(0, this.speed - 25 * dt);
    }

    if (boost) {
      this.speed += 36 * dt;
      this.nitro = Math.max(0, this.nitro - 40 * dt);
    }

    this.dist += this.speed * dt;
    this.aiSpeed = Math.min(88 + this.level * 2, this.aiSpeed + 28 * dt);
    this.aiDist += this.aiSpeed * dt;

    this.reportScore(this.dist * 2 + this.perfectShifts * 250);

    if (this.dist >= this.finishDist) {
      this.finishStage(this.dist >= this.aiDist ? 3 : 2);
    } else if (this.aiDist >= this.finishDist + 30) {
      this.failGame();
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, this.W, this.H);

    // Strip lanes
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 180, this.W, 200);
    ctx.strokeStyle = '#facc15';
    ctx.setLineDash([20, 20]);
    ctx.beginPath();
    ctx.moveTo(0, 280);
    ctx.lineTo(this.W, 280);
    ctx.stroke();
    ctx.setLineDash([]);

    const px = 80 + (this.dist / this.finishDist) * 760;
    const ax = 80 + (this.aiDist / this.finishDist) * 760;

    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(px - 24, 215, 48, 24);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(ax - 24, 320, 48, 24);

    // RPM bar
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(60, 440, 420, 26);
    const rpmFrac = this.rpm / 8600;
    ctx.fillStyle = this.rpm >= 6800 && this.rpm <= 8400 ? '#22c55e' : (this.rpm > 8400 ? '#ef4444' : '#38bdf8');
    ctx.fillRect(60, 440, 420 * rpmFrac, 26);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText(`GEAR ${this.gear}/6 • ${Math.round(this.speed * 3.1)} KM/H • ${Math.round(this.dist)}/${this.finishDist}m`, 60, 425);
    ctx.fillText(`PERFECT SHIFTS: ${this.perfectShifts} • NITRO: ${Math.round(this.nitro)}%`, 60, 495);
  }
}

export default TurboSprintDragStrip;
