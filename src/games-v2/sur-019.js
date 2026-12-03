import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class DroneSwatter extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Aim Flak Cannon • Space: Fire Flak Burst • Swat 5 Quad-Drones • P: Pause';
  }

  setupWorld() {
    this.ang = -Math.PI / 2; this.shots = []; this.swatted = 0;
    this.drones = [{ x: 240, y: 140, vx: 120 }, { x: 480, y: 180, vx: -140 }, { x: 720, y: 120, vx: 130 }];
    this.animT = 0;
  }

  update(dt) {
    this.animT += dt;
    const turn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.ang = Math.max(-2.7, Math.min(-0.4, this.ang + turn * 2.4 * dt));
    if (this.input.consumePress('Space')) {
      this.shots.push({ x: 480, y: 470, vx: Math.cos(this.ang) * 560, vy: Math.sin(this.ang) * 560, life: 1.4 });
      this.fx.burst(480 + Math.cos(this.ang) * 55, 470 + Math.sin(this.ang) * 55, { count: 7, colors: ['#facc15', '#38bdf8'], speed: 95 });
      if (this.sound?.hit) this.sound.hit();
    }
    for (const d of this.drones) {
      d.x += d.vx * dt;
      if (d.x < 60 || d.x > this.W - 60) d.vx *= -1;
    }
    for (const s of this.shots) {
      s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
      this.fx.trail(s.x, s.y, { color: 'rgba(250, 204, 21, 0.5)', size: 5, life: 0.16 });
      for (const d of this.drones) {
        if (Math.hypot(d.x - s.x, d.y - s.y) < 34) {
          this.swatted++; s.life = 0; this.reportScore(this.score + 250);
          this.fx.burst(d.x, d.y, { count: 18, colors: ['#ef4444', '#facc15', '#ffffff'], speed: 180 });
          this.fx.floatText(d.x, d.y - 20, 'SWATTED +250', '#4ade80', 15);
          d.x = d.vx > 0 ? 80 : this.W - 80;
          if (this.sound?.score) this.sound.score();
        }
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
    if (this.swatted >= 5) this.finishStage(3);
  }

  draw(ctx) {
    // Night Anti-Aircraft Defense Grid & Searchlight Beams
    drawSky(ctx, this.W, this.H, '#020617', '#0f172a', '#1e293b', { stars: true });
    for (const [lx, rot] of [[240, 0.25], [720, -0.25]]) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.beginPath();
      ctx.moveTo(lx, 500);
      ctx.lineTo(lx + Math.sin(this.animT + rot) * 180 - 40, 0);
      ctx.lineTo(lx + Math.sin(this.animT + rot) * 180 + 40, 0);
      ctx.fill();
    }

    // Armored Flak Bunker Base & Dual Barrel AA Turret
    drawBevelBlock(ctx, 0, 490, this.W, 50, '#334155', '#0f172a', 0, '#475569');
    drawBevelBlock(ctx, 430, 455, 100, 40, '#475569', '#1e293b', 10, '#38bdf8');
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(480, 470); ctx.lineTo(480 + Math.cos(this.ang) * 180, 470 + Math.sin(this.ang) * 180); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(480, 470); ctx.lineTo(480 + Math.cos(this.ang) * 58, 470 + Math.sin(this.ang) * 58); ctx.stroke();

    // Quad-Rotor Armed Drones
    for (const d of this.drones) {
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(d.x - 24, d.y - 8); ctx.lineTo(d.x + 24, d.y - 8); ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(d.x - 28, d.y - 12, 12, 3);
      ctx.fillRect(d.x + 16, d.y - 12, 12, 3);
      drawBevelBlock(ctx, d.x - 18, d.y - 8, 36, 18, '#ef4444', '#7f1d1d', 5, '#fca5a5');
    }

    for (const s of this.shots) drawOrb(ctx, s.x, s.y, 6, '#ffffff', '#facc15', '#ea580c');

    drawGlassHud(ctx, this.W, 'DRONE SWATTER', [
      { label: 'SWATTED', value: `${this.swatted}/5`, color: '#4ade80' }
    ], `SCORE ${this.score}`);
  }
}

export default DroneSwatter;
