import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class PocketKartClash extends BaseCanvas2DGame {
  getControls() {
    return 'W/Up: Gas • A/D: Steer • Space: Power-Slide Boost • Collect Star Pads • P: Pause';
  }

  setupWorld() {
    this.time = 0;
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
    this.time += dt;
    const gas = this.input.anyDown(['KeyW', 'ArrowUp']);
    const steer = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    if (this.input.consumePress('Space') && this.boostTimer <= 0) {
      this.boostTimer = 1.1;
      const px = this.cx + Math.cos(this.angle) * (this.rx + this.radOffset);
      const py = this.cy + Math.sin(this.angle) * (this.ry + this.radOffset);
      this.fx.burst(px, py, { count: 14, colors: ['#22d3ee', '#facc15'], speed: 160 });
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
      this.fx.floatText(this.cx, this.cy + 140, `LAP ${this.laps}!`, '#4ade80', 18);
      if (this.sound?.score) this.sound.score();
    }

    this.aiAngle = (this.aiAngle + (0.95 + this.level * 0.03) * dt) % (Math.PI * 2);

    const px = this.cx + Math.cos(this.angle) * (this.rx + this.radOffset);
    const py = this.cy + Math.sin(this.angle) * (this.ry + this.radOffset);
    if (this.boostTimer > 0) this.fx.trail(px, py, { color: '#22d3ee', size: 5, life: 0.22 });

    for (const p of this.pads) {
      if (p.active && Math.abs(this.angle - p.a) < 0.14) {
        p.active = false;
        this.boostTimer = 1.4;
        this.fx.burst(px, py, { count: 18, colors: ['#facc15', '#ffffff'], speed: 180 });
        this.fx.ring(px, py, { color: '#facc15', maxRadius: 48 });
        if (this.sound?.score) this.sound.score();
      }
    }

    this.reportScore(this.laps * 400 + Math.round((this.angle / (Math.PI * 2)) * 300));
    if (this.laps >= this.targetLaps) {
      this.finishStage(3);
    }
  }

  _drawMicroKart(ctx, x, y, ang, c1, c2) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang + Math.PI / 2);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.roundRect(-14, -10, 30, 22, 6); ctx.fill();
    drawBevelBlock(ctx, -14, -10, 28, 20, c1, c2, 6, '#fff');
    ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    // Warm Wooden Architect Desk Mat with blueprint grid lines
    ctx.fillStyle = '#fef3c7'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(180, 83, 9, 0.14)'; ctx.lineWidth = 1.5;
    for (let x = 0; x < w; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y < h; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

    // Red/White Cardboard Kerb Track Oval + Asphalt ribbon
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 96; ctx.setLineDash([22, 22]);
    ctx.beginPath(); ctx.ellipse(this.cx, this.cy, this.rx, this.ry, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 82;
    ctx.beginPath(); ctx.ellipse(this.cx, this.cy, this.rx, this.ry, 0, 0, Math.PI * 2); ctx.stroke();

    // Giant Wooden Pencil Overpass Bridge & Checkered Finish Line
    drawBevelBlock(ctx, this.cx - 46, this.cy + this.ry - 48, 92, 96, '#f59e0b', '#b45309', 8, '#fde68a');
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#f8fafc' : '#0f172a';
      ctx.fillRect(this.cx + this.rx - 40 + i * 13, this.cy - 4, 13, 12);
    }

    // Glowing Star Boost Pads
    for (const p of this.pads) {
      if (!p.active) continue;
      const sx = this.cx + Math.cos(p.a) * this.rx;
      const sy = this.cy + Math.sin(p.a) * this.ry;
      drawOrb(ctx, sx, sy, 12 + Math.sin(this.time * 6) * 2, '#fef08a', '#facc15', '#b45309');
    }

    const ax = this.cx + Math.cos(this.aiAngle) * (this.rx - 14);
    const ay = this.cy + Math.sin(this.aiAngle) * (this.ry - 14);
    this._drawMicroKart(ctx, ax, ay, this.aiAngle, '#ef4444', '#991b1b');

    const px = this.cx + Math.cos(this.angle) * (this.rx + this.radOffset);
    const py = this.cy + Math.sin(this.angle) * (this.ry + this.radOffset);
    this._drawMicroKart(ctx, px, py, this.angle, this.boostTimer > 0 ? '#22d3ee' : '#2563eb', '#1e3a8a');

    drawGlassHud(ctx, w, 'Pocket Kart Clash', [
      { text: `Lap ${Math.min(this.targetLaps, this.laps + 1)}/${this.targetLaps}`, color: '#facc15' },
      { text: this.boostTimer > 0 ? 'TURBO BOOST!' : 'READY', color: '#22d3ee' },
    ], '[W] Gas • [A/D] Steer • [SPACE] Power-Slide Boost');
  }
}

export default PocketKartClash;
