import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class TurboSprintDragStrip extends BaseCanvas2DGame {
  getControls() {
    return 'W/Up: Throttle • Space: Shift Gear at Redline • Shift: Nitrous • P: Pause';
  }

  setupWorld() {
    this.time = 0;
    this.dist = 0;
    this.finishDist = 402;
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
    this.time += dt;
    this.elapsed += dt;
    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']);
    const boost = this.input.anyDown(['ShiftLeft', 'ShiftRight']) && this.nitro > 5;
    const px = 80 + (this.dist / this.finishDist) * 760;

    if (this.input.consumePress('Space') && this.gear < 6) {
      if (this.rpm >= 6800 && this.rpm <= 8400) {
        this.perfectShifts++;
        this.speed += 14;
        this.fx.burst(px, 224, { count: 18, colors: ['#4ade80', '#facc15', '#ffffff'], speed: 180 });
        this.fx.floatText(px, 192, 'PERFECT SHIFT!', '#4ade80', 16);
        this.fx.shake(4, 0.14);
        if (this.sound?.score) this.sound.score();
      } else {
        this.fx.burst(px - 22, 224, { count: 8, colors: ['#f97316', '#cbd5e1'], speed: 90 });
      }
      this.gear++;
      this.rpm = Math.max(2800, this.rpm * 0.56);
    }

    if (throttle) {
      this.rpm = Math.min(8600, this.rpm + (2600 - this.gear * 220) * dt);
      const gearPower = this.rpm > 8450 ? 12 : 42;
      this.speed = Math.min(44 + this.gear * 16, this.speed + gearPower * dt);
      if (Math.random() < 0.45) this.fx.trail(px - 26, 227, { color: '#38bdf8', size: 4, life: 0.2, vx: -80 });
    } else {
      this.rpm = Math.max(1000, this.rpm - 2400 * dt);
      this.speed = Math.max(0, this.speed - 25 * dt);
    }

    if (boost) {
      this.speed += 36 * dt;
      this.nitro = Math.max(0, this.nitro - 40 * dt);
      this.fx.trail(px - 28, 227, { color: '#f97316', size: 6, life: 0.25, vx: -140 });
    }

    this.dist += this.speed * dt;
    this.aiSpeed = Math.min(88 + this.level * 2, this.aiSpeed + 28 * dt);
    this.aiDist += this.aiSpeed * dt;

    this.reportScore(this.dist * 2 + this.perfectShifts * 250);
    if (this.dist >= this.finishDist) {
      this.fx.burst(px, 224, { count: 36, colors: ['#facc15', '#4ade80', '#38bdf8'], speed: 240 });
      this.finishStage(this.dist >= this.aiDist ? 3 : 2);
    } else if (this.aiDist >= this.finishDist + 30) {
      this.failGame();
    }
  }

  _drawDragster(ctx, x, y, c1, c2) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.roundRect(-28, -10, 62, 26, 6); ctx.fill();
    ctx.fillStyle = '#090d16'; ctx.fillRect(-20, -16, 14, 6); ctx.fillRect(-20, 10, 14, 6);
    ctx.fillRect(16, -13, 10, 5); ctx.fillRect(16, 8, 10, 5);
    const g = ctx.createLinearGradient(-28, 0, 32, 0); g.addColorStop(0, c2); g.addColorStop(1, c1);
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(-28, -12, 60, 24, 7); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(-4, -8, 18, 16, 4); ctx.fill();
    ctx.fillStyle = '#fde047'; ctx.fillRect(28, -8, 4, 5); ctx.fillRect(28, 3, 4, 5);
    ctx.restore();
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    drawSky(ctx, w, 178, '#090d24', '#311042', '#7c2d12', { time: this.time, stars: 32, sun: { x: 820, y: 120, r: 36, disc: '#fb7185' } });
    // Floodlit stadium stanchions
    for (let sx = 90; sx < w; sx += 190) {
      ctx.fillStyle = '#1e293b'; ctx.fillRect(sx, 90, 6, 88);
      ctx.fillStyle = 'rgba(254, 240, 138, 0.28)'; ctx.beginPath(); ctx.moveTo(sx + 3, 95); ctx.lineTo(sx - 45, 178); ctx.lineTo(sx + 50, 178); ctx.fill();
    }

    // Dual-lane asphalt dragstrip + Christmas tree & checkered finish line
    drawBevelBlock(ctx, 0, 176, w, 212, '#1e293b', '#0f172a', 0, '#f59e0b');
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3; ctx.setLineDash([22, 18]);
    ctx.beginPath(); ctx.moveTo(0, 282); ctx.lineTo(w, 282); ctx.stroke(); ctx.setLineDash([]);
    for (let fy = 176; fy < 388; fy += 18) {
      ctx.fillStyle = ((fy / 18) % 2 === 0) ? '#f8fafc' : '#0f172a';
      ctx.fillRect(838, fy, 12, 18); ctx.fillStyle = ((fy / 18) % 2 === 1) ? '#f8fafc' : '#0f172a';
      ctx.fillRect(850, fy, 12, 18);
    }

    const px = 80 + (this.dist / this.finishDist) * 760;
    const ax = 80 + (this.aiDist / this.finishDist) * 760;
    this._drawDragster(ctx, px, 227, '#38bdf8', '#0284c7');
    this._drawDragster(ctx, ax, 333, '#f43f5e', '#9f1239');

    // Bottom cockpit telemetry console + animated sweet-spot RPM gauge
    drawBevelBlock(ctx, 0, 388, w, h - 388, '#111827', '#020617', 0, '#334155');
    drawBevelBlock(ctx, 56, 428, 460, 32, '#1e293b', '#0f172a', 14, '#475569');
    const greenX = 56 + (6800 / 8600) * 460;
    const greenW = ((8400 - 6800) / 8600) * 460;
    ctx.fillStyle = 'rgba(34, 197, 94, 0.25)'; ctx.fillRect(greenX, 428, greenW, 32);

    const rpmFrac = Math.min(1, this.rpm / 8600);
    ctx.fillStyle = this.rpm >= 6800 && this.rpm <= 8400 ? '#22c55e' : (this.rpm > 8400 ? '#ef4444' : '#38bdf8');
    ctx.beginPath(); ctx.roundRect(60, 432, Math.max(8, 452 * rpmFrac), 24, 10); ctx.fill();

    ctx.fillStyle = '#FFF0DC'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`GEAR ${this.gear}/6 • ${Math.round(this.speed * 3.1)} KM/H • PERFECT: ${this.perfectShifts}`, 60, 415);

    drawGlassHud(ctx, w, 'Turbo Sprint Drag Strip', [
      { text: `${Math.round(this.dist)}/${this.finishDist}m`, color: '#38bdf8' },
      { text: `Nitro ${Math.round(this.nitro)}%`, color: '#f97316' },
    ], '[W] Gas • [SPACE] Shift in Green Zone • [SHIFT] Nitro');
  }
}

export default TurboSprintDragStrip;
