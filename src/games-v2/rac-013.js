import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class DriftCircuitX extends BaseCanvas2DGame {
  getControls() {
    return 'W/Up: Throttle • A/D: Steer • Space: Drift • Hit Clipping Zones for Multipliers • P: Pause';
  }

  setupWorld() {
    this.time = 0;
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
    this.skids = [];
    this.clips = [
      { x: this.cx + this.rx, y: this.cy, r: 44 },
      { x: this.cx - this.rx, y: this.cy, r: 44 },
      { x: this.cx, y: this.cy - this.ry, r: 44 }
    ];
  }

  update(dt) {
    this.time += dt;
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
      this.smoke.push({ x: this.car.x, y: this.car.y, life: 0.65 });
      if (this.skids.length > 90) this.skids.shift();
      this.skids.push({ x: this.car.x, y: this.car.y });
      if (inZone && Math.random() < 0.3) this.fx.trail(this.car.x, this.car.y, { color: '#f43f5e', size: 4, life: 0.25 });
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
    const w = this.W, h = this.H;
    // Outer circuit turf + floodlit twilight shadows
    ctx.fillStyle = '#0f291e'; ctx.fillRect(0, 0, w, h);

    // Track kerbs & asphalt oval
    ctx.lineWidth = 98; ctx.setLineDash([24, 24]);
    ctx.strokeStyle = '#ef4444'; ctx.beginPath(); ctx.ellipse(this.cx, this.cy, this.rx, this.ry, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.lineDashOffset = 24;
    ctx.strokeStyle = '#f8fafc'; ctx.beginPath(); ctx.ellipse(this.cx, this.cy, this.rx, this.ry, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]); ctx.lineDashOffset = 0;

    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 84;
    ctx.beginPath(); ctx.ellipse(this.cx, this.cy, this.rx, this.ry, 0, 0, Math.PI * 2); ctx.stroke();

    ctx.strokeStyle = '#facc15aa'; ctx.lineWidth = 3; ctx.setLineDash([14, 14]);
    ctx.beginPath(); ctx.ellipse(this.cx, this.cy, this.rx, this.ry, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    // Skid marks
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    for (const sk of this.skids) ctx.fillRect(sk.x - 2, sk.y - 2, 5, 5);

    // Animated glowing Clipping Zones
    for (const c of this.clips) {
      const pulse = c.r + Math.sin(this.time * 6) * 4;
      ctx.fillStyle = 'rgba(244, 63, 94, 0.25)';
      ctx.beginPath(); ctx.arc(c.x, c.y, pulse, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 2.5; ctx.stroke();
    }

    for (const s of this.smoke) {
      ctx.fillStyle = `rgba(226,232,240,${s.life * 0.55})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, (1 - s.life) * 16 + 5, 0, Math.PI * 2); ctx.fill();
    }

    // Detailed top-down drift coupe
    ctx.save();
    ctx.translate(this.car.x, this.car.y);
    ctx.rotate(this.car.angle + this.car.drift);
    ctx.fillStyle = 'rgba(0,0,0,0.42)'; ctx.beginPath(); ctx.roundRect(-20, -10, 40, 22, 6); ctx.fill();
    drawBevelBlock(ctx, -20, -11, 38, 22, '#38bdf8', '#0284c7', 6, '#e0f2fe');
    ctx.fillStyle = '#090d16'; ctx.beginPath(); ctx.roundRect(-6, -8, 16, 16, 4); ctx.fill();
    ctx.fillStyle = '#fef08a'; ctx.fillRect(15, -9, 4, 5); ctx.fillRect(15, 4, 4, 5);
    ctx.restore();

    drawGlassHud(ctx, w, 'Drift Circuit X', [
      { text: `${Math.round(this.driftPts)} / ${this.targetPts}`, color: '#f43f5e' },
      { text: `Combo x${this.combo.toFixed(1)}`, color: '#facc15' },
      { text: `${Math.max(0, this.timeLeft).toFixed(1)}s`, color: '#38bdf8' },
    ], '[W] Gas • [SPACE + A/D] Clip-Zone Drift');
  }
}

export default DriftCircuitX;
