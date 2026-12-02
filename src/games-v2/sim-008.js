import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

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
    this.landed = 0; this.nextId = 4;
  }
  assign(rw) {
    const p = this.planes.find(pl => !pl.landed);
    if (!p) return;
    p.runway = rw;
    this.sound?.click?.();
  }
  update(dt) {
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
      if (p.x >= 800) {
        p.landed = true;
        this.landed++;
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
    ctx.fillStyle = '#04121b'; ctx.fillRect(0, 0, this.W, this.H);
    const ry = [150, 270, 390];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = '#1e293b'; ctx.fillRect(660, ry[i] - 20, 240, 40);
      ctx.fillStyle = '#94a3b8'; ctx.font = '700 13px Inter, sans-serif';
      ctx.fillText(`RWY ${i + 1}`, 840, ry[i] + 5);
    }
    for (const p of this.planes) {
      if (p.landed) continue;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(p.x, p.y, 11, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`AEROHUB ATC • LANDED: ${this.landed}/6 • 1/2/3: ASSIGN RUNWAY • SPACE: HOLD`, 20, 30);
  }
}
export default AeroHubATC;
