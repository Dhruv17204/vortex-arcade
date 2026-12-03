import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class AeroHubATC extends BaseCanvas2DGame {
  getControls() {
    return '1/2/3: Assign Plane to Runway 1 / 2 / 3 • Space: Hold Pattern • Land 6 Flights Safely • P: Pause';
  }
  setupWorld() {
    this.planes = [
      { id: 1, x: 100, y: 150, vx: 65, runway: 0, landed: false },
      { id: 2, x: 140, y: 270, vx: 72, runway: 1, landed: false },
      { id: 3, x: 80, y: 390, vx: 68, runway: 2, landed: false }
    ];
    this.landed = 0; this.nextId = 4; this.animT = 0;
  }
  assign(rw) {
    const p = this.planes.find(pl => !pl.landed);
    if (!p) return;
    p.runway = rw;
    this.fx.ring(p.x, p.y, { color: '#4ade80', maxRadius: 40, life: 0.3 });
    this.sound?.click?.();
  }
  update(dt) {
    this.animT += dt;
    if (this.input.consumePress('Digit1')) this.assign(0);
    if (this.input.consumePress('Digit2')) this.assign(1);
    if (this.input.consumePress('Digit3')) this.assign(2);
    if (this.input.consumePress('Space')) {
      for (const p of this.planes) if (!p.landed) p.vx = 45;
      this.sound?.score?.();
    }
    const ry = [150, 270, 390];
    for (const p of this.planes) {
      if (p.landed) continue;
      p.x += p.vx * dt;
      p.y += (ry[p.runway] - p.y) * Math.min(1, dt * 6);
      this.fx.trail(p.x - 10, p.y, { color: 'rgba(56, 189, 248, 0.35)', size: 4, life: 0.25 });
      if (p.x >= 800) {
        p.landed = true;
        this.landed++;
        this.fx.burst(800, p.y, { count: 14, colors: ['#4ade80', '#facc15'], speed: 120 });
        this.fx.floatText(760, p.y - 22, 'LANDED +150', '#4ade80', 14);
        this.sound?.collect?.();
        if (this.landed + this.planes.filter(pl => !pl.landed).length < 6) {
          this.planes.push({ id: this.nextId++, x: 60, y: 150 + (this.nextId % 3) * 120, vx: 75, runway: this.nextId % 3, landed: false });
        }
      }
    }
    this.reportScore(this.landed * 150);
    if (this.landed >= 6) this.finishStage(3);
  }
  draw(ctx) {
    // Night Radar Command Airspace
    ctx.fillStyle = '#03121a'; ctx.fillRect(0, 0, this.W, this.H);
    drawNeonGrid(ctx, this.W, this.H, 60, 'rgba(34, 197, 94, 0.12)', 0);

    // Sweeping ATC Radar Ring & Beam
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.2)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(380, 270, 180, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(380, 270); ctx.lineTo(380 + Math.cos(this.animT * 1.4) * 200, 270 + Math.sin(this.animT * 1.4) * 200); ctx.stroke();

    const ry = [150, 270, 390];
    for (let i = 0; i < 3; i++) {
      drawBevelBlock(ctx, 640, ry[i] - 24, 270, 48, '#334155', '#0f172a', 6, '#38bdf8');
      ctx.fillStyle = '#f8fafc';
      for (let x = 660; x < 840; x += 36) ctx.fillRect(x, ry[i] - 2, 18, 4);
      ctx.fillStyle = '#4ade80'; ctx.font = '800 13px Inter, sans-serif';
      ctx.fillText(`RWY ${i + 1}`, 850, ry[i] + 5);
    }

    for (const p of this.planes) {
      if (p.landed) continue;
      ctx.save(); ctx.translate(p.x, p.y);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-10, -11); ctx.lineTo(-5, 0); ctx.lineTo(-10, 11); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    drawGlassHud(ctx, this.W, 'AEROHUB ATC', [
      { label: 'LANDED', value: `${this.landed}/6`, color: '#4ade80' }
    ], '1/2/3: RUNWAY • SPACE: HOLD');
  }
}
export default AeroHubATC;
