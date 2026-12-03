import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class ParkingPerfection extends BaseCanvas2DGame {
  getControls() {
    return 'W/S: Drive/Reverse • A/D: Steer • Park Inside Green Bay Without Scraping • P: Pause';
  }

  setupWorld() {
    this.time = 0;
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
    this.time += dt;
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
        this.fx.burst(this.car.x, this.car.y, { count: 14, colors: ['#ef4444', '#facc15'], speed: 150 });
        this.fx.shake(5, 0.16);
        if (this.sound?.hit) this.sound.hit();
      }
    }

    const inBay = Math.abs(this.car.x - this.bay.x) < 22 && Math.abs(this.car.y - this.bay.y) < 32 && Math.abs(this.car.speed) < 18;
    if (inBay) {
      this.parkedTime += dt;
      if (this.parkedTime >= 0.75) {
        const bonus = this.scrapes === 0 ? 500 : 0;
        this.fx.burst(this.bay.x, this.bay.y, { count: 28, colors: ['#22c55e', '#facc15', '#38bdf8'], speed: 220 });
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
    const w = this.W, h = this.H;
    // Textured concrete parking lot deck + striped lane guides
    ctx.fillStyle = '#18212f'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 2;
    for (let x = 60; x < w; x += 80) { ctx.beginPath(); ctx.moveTo(x, 60); ctx.lineTo(x, h); ctx.stroke(); }

    // Animated Parking Bay Zone
    const pulse = 0.25 + 0.15 * Math.sin(this.time * 5);
    ctx.fillStyle = `rgba(34, 197, 94, ${pulse})`;
    ctx.beginPath(); ctx.roundRect(this.bay.x - this.bay.w / 2, this.bay.y - this.bay.h / 2, this.bay.w, this.bay.h, 8); ctx.fill();
    ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#4ade80'; ctx.font = '800 18px Inter, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('P', this.bay.x, this.bay.y + 6);

    // Concrete dividers & neighboring parked cars
    for (let i = 0; i < this.obstacles.length; i++) {
      const o = this.obstacles[i];
      if (i < 2) {
        drawBevelBlock(ctx, o.x - o.w / 2, o.y - o.h / 2, o.w, o.h, i === 0 ? '#ef4444' : '#f59e0b', '#1e293b', 8, '#ffffff55');
        ctx.fillStyle = '#0f172a'; ctx.fillRect(o.x - 16, o.y - 20, 32, 34);
      } else {
        drawBevelBlock(ctx, o.x - o.w / 2, o.y - o.h / 2, o.w, o.h, '#94a3b8', '#475569', 6, '#facc15');
      }
    }

    // Player Sedan with headlights & shadow
    ctx.save();
    ctx.translate(this.car.x, this.car.y);
    ctx.rotate(this.car.angle);
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.roundRect(-22, -11, 44, 26, 6); ctx.fill();
    drawBevelBlock(ctx, -21, -12, 42, 24, '#38bdf8', '#0284c7', 6, '#e0f2fe');
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(-6, -9, 18, 18, 4); ctx.fill();
    ctx.fillStyle = '#fef08a'; ctx.fillRect(17, -10, 4, 6); ctx.fillRect(17, 4, 4, 6);
    ctx.restore();

    drawGlassHud(ctx, w, 'Parking Perfection', [
      { text: `Scrapes: ${this.scrapes}`, color: this.scrapes === 0 ? '#4ade80' : '#ef4444' },
      { text: `Time: ${Math.max(0, this.timeLeft).toFixed(1)}s`, color: '#facc15' },
    ], '[W/S] Drive/Reverse • [A/D] Steer into Green Bay');
  }
}

export default ParkingPerfection;
