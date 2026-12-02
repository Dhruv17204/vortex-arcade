import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class DroneSwatter extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Aim Flak Cannon • Space: Fire Flak Burst • Swat 5 Quad-Drones • P: Pause';
  }

  setupWorld() {
    this.ang = -Math.PI / 2; this.shots = []; this.swatted = 0;
    this.drones = [{ x: 240, y: 140, vx: 120 }, { x: 480, y: 180, vx: -140 }, { x: 720, y: 120, vx: 130 }];
  }

  update(dt) {
    const turn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.ang = Math.max(-2.7, Math.min(-0.4, this.ang + turn * 2.4 * dt));
    if (this.input.consumePress('Space')) {
      this.shots.push({ x: 480, y: 470, vx: Math.cos(this.ang) * 560, vy: Math.sin(this.ang) * 560, life: 1.4 });
      if (this.sound?.hit) this.sound.hit();
    }
    for (const d of this.drones) {
      d.x += d.vx * dt;
      if (d.x < 60 || d.x > this.W - 60) d.vx *= -1;
    }
    for (const s of this.shots) {
      s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
      for (const d of this.drones) {
        if (Math.hypot(d.x - s.x, d.y - s.y) < 34) {
          this.swatted++; s.life = 0; this.reportScore(this.score + 250);
          d.x = d.vx > 0 ? 80 : this.W - 80;
          if (this.sound?.score) this.sound.score();
        }
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
    if (this.swatted >= 5) this.finishStage(3);
  }

  draw(ctx) {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, this.W, this.H);
    for (const d of this.drones) { ctx.fillStyle = '#ef4444'; ctx.fillRect(d.x - 18, d.y - 10, 36, 20); }
    for (const s of this.shots) { ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(s.x, s.y, 6, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(480, 470); ctx.lineTo(480 + Math.cos(this.ang) * 55, 470 + Math.sin(this.ang) * 55); ctx.stroke();
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`DRONE SWATTER • SWATTED: ${this.swatted}/5 • SPACE: FLAK`, 20, 30);
  }
}

export default DroneSwatter;
