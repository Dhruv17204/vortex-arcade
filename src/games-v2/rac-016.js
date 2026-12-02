import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class StuntFlipGarage extends BaseCanvas2DGame {
  getControls() {
    return 'W/Up: Accelerate • A/D: Mid-Air Flip Torque • Land Flat for Flip Combo • P: Pause';
  }

  setupWorld() {
    this.x = 120;
    this.y = 400;
    this.vx = 0;
    this.vy = 0;
    this.ang = 0;
    this.airRot = 0;
    this.flips = 0;
    this.grounded = true;
    this.timeLeft = 65;
    this.targetScore = 1500 + this.level * 300;
    this.hoopX = 480;
    this.hoopY = 230;
  }

  groundY(x) {
    // Scrapyard ramp profile
    const rx = ((x % 480) + 480) % 480;
    if (rx > 180 && rx < 300) return 400 - (rx - 180) * 0.9;
    return 400;
  }

  update(dt) {
    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']);
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']);
    const rot = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);

    if (this.grounded) {
      if (throttle) this.vx = Math.min(420, this.vx + 280 * dt);
      else if (brake) this.vx = Math.max(0, this.vx - 340 * dt);
      else this.vx = Math.max(0, this.vx - 90 * dt);
    } else {
      this.ang += rot * 5.6 * dt;
      this.airRot += Math.abs(rot * 5.6 * dt);
    }

    const prevX = this.x;
    this.x += this.vx * dt;
    this.vy += 520 * dt;
    this.y += this.vy * dt;

    const gy = this.groundY(this.x);
    const prevRx = ((prevX % 480) + 480) % 480;
    const currRx = ((this.x % 480) + 480) % 480;
    if (this.grounded && prevRx <= 300 && currRx > 300 && this.vx > 180) {
      this.grounded = false;
      this.vy = -this.vx * 0.85;
      this.airRot = 0;
    }

    if (!this.grounded && this.y >= gy) {
      this.y = gy;
      this.vy = 0;
      this.grounded = true;
      const normAng = Math.abs(((this.ang % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2));
      const flat = normAng < 0.75 || normAng > Math.PI * 2 - 0.75;
      const doneFlips = Math.floor(this.airRot / (Math.PI * 1.6));
      if (flat && doneFlips >= 1) {
        this.flips += doneFlips;
        this.reportScore(this.score + doneFlips * 450);
        if (this.sound?.score) this.sound.score();
      } else if (!flat) {
        this.vx *= 0.35;
        if (this.sound?.hit) this.sound.hit();
      }
      this.ang = 0;
    } else if (this.grounded) {
      this.y = gy;
    }

    this.timeLeft -= dt;
    if (this.score >= this.targetScore) {
      this.finishStage(this.timeLeft > 20 ? 3 : 2);
    } else if (this.timeLeft <= 0) {
      this.failGame();
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, this.W, this.H);

    const camX = this.x - 240;
    ctx.save();
    ctx.translate(-camX, 0);

    // Ground & ramps
    ctx.fillStyle = '#44403c';
    ctx.beginPath();
    ctx.moveTo(camX, this.H);
    for (let wx = Math.floor(camX / 20) * 20; wx <= camX + this.W + 40; wx += 20) {
      ctx.lineTo(wx, this.groundY(wx));
    }
    ctx.lineTo(camX + this.W + 40, this.H);
    ctx.closePath();
    ctx.fill();

    // Car
    ctx.save();
    ctx.translate(this.x, this.y - 12);
    ctx.rotate(this.ang);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(-22, -10, 44, 20);
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(-14, 10, 7, 0, Math.PI * 2);
    ctx.arc(14, 10, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 15px Inter, sans-serif';
    ctx.fillText(`STUNT SCORE: ${this.score} / ${this.targetScore} • FLIPS: ${this.flips}`, 20, 30);
    ctx.fillText(`TIME: ${Math.max(0, this.timeLeft).toFixed(1)}s`, this.W - 140, 30);
  }
}

export default StuntFlipGarage;
