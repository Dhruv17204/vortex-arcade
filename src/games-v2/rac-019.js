import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class ParkingPerfection extends BaseCanvas2DGame {
  getControls() {
    return 'W/S: Drive/Reverse • A/D: Steer • Park Inside Green Bay Without Scraping • P: Pause';
  }

  setupWorld() {
    this.car = { x: 160, y: 420, angle: -Math.PI / 2, speed: 0 };
    this.bay = { x: 740, y: 150, w: 64, h: 96 };
    this.obstacles = [
      { x: 640, y: 150, w: 54, h: 90 },
      { x: 840, y: 150, w: 54, h: 90 },
      { x: 420, y: 290, w: 120, h: 36 }
    ];
    this.scrapes = 0;
    this.timeLeft = 60;
    this.parkedTime = 0;
  }

  update(dt) {
    const throttle = (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0) - (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0);
    const steer = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);

    if (throttle !== 0) this.car.speed = Math.max(-120, Math.min(160, this.car.speed + throttle * 260 * dt));
    else this.car.speed *= Math.pow(0.08, dt);

    if (Math.abs(this.car.speed) > 4) {
      this.car.angle += steer * 2.4 * dt * (this.car.speed >= 0 ? 1 : -1);
    }

    this.car.x = Math.max(30, Math.min(this.W - 30, this.car.x + Math.cos(this.car.angle) * this.car.speed * dt));
    this.car.y = Math.max(30, Math.min(this.H - 30, this.car.y + Math.sin(this.car.angle) * this.car.speed * dt));

    for (const o of this.obstacles) {
      if (Math.abs(this.car.x - o.x) < (o.w / 2 + 16) && Math.abs(this.car.y - o.y) < (o.h / 2 + 16)) {
        this.scrapes++;
        this.car.speed = -this.car.speed * 0.5;
        this.car.x -= Math.cos(this.car.angle) * 8;
        this.car.y -= Math.sin(this.car.angle) * 8;
        if (this.sound?.hit) this.sound.hit();
      }
    }

    const inBay = Math.abs(this.car.x - this.bay.x) < 22 && Math.abs(this.car.y - this.bay.y) < 32 && Math.abs(this.car.speed) < 18;
    if (inBay) {
      this.parkedTime += dt;
      if (this.parkedTime >= 0.75) {
        const bonus = this.scrapes === 0 ? 500 : 0;
        this.reportScore(1000 + Math.round(this.timeLeft * 15) + bonus);
        this.finishStage(this.scrapes === 0 ? 3 : 2);
        return;
      }
    } else {
      this.parkedTime = 0;
    }

    this.timeLeft -= dt;
    this.reportScore(Math.max(0, 400 - this.scrapes * 80));
    if (this.timeLeft <= 0) this.failGame();
  }

  draw(ctx) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, this.W, this.H);

    // Parking bay
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 4;
    ctx.strokeRect(this.bay.x - this.bay.w / 2, this.bay.y - this.bay.h / 2, this.bay.w, this.bay.h);

    for (const o of this.obstacles) {
      ctx.fillStyle = '#64748b';
      ctx.fillRect(o.x - o.w / 2, o.y - o.h / 2, o.w, o.h);
    }

    ctx.save();
    ctx.translate(this.car.x, this.car.y);
    ctx.rotate(this.car.angle);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-20, -11, 40, 22);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(14, -9, 5, 18);
    ctx.restore();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 15px Inter, sans-serif';
    ctx.fillText(`SCRAPES: ${this.scrapes} • TIME: ${Math.max(0, this.timeLeft).toFixed(1)}s`, 20, 30);
  }
}

export default ParkingPerfection;
