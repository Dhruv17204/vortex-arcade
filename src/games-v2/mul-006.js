import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class SumoRingGiants extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • P1: WASD + Space (Shove) • P2: Arrows (or AI Bot) • Push Out of Ring • P: Pause';
  }
  setupWorld() {
    this.p1 = { x: 420, y: 270, vx: 0, vy: 0 };
    this.p2 = { x: 540, y: 270, vx: 0, vy: 0 };
    this.wins = 0; this.t = 0;
  }
  update(dt) {
    this.t += dt;
    const mx = (this.input.anyDown(['KeyD']) ? 1 : 0) - (this.input.anyDown(['KeyA']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS']) ? 1 : 0) - (this.input.anyDown(['KeyW']) ? 1 : 0);
    this.p1.vx += mx * 460 * dt; this.p1.vy += my * 460 * dt;
    if (this.input.consumePress('Space')) {
      this.p1.vx += (mx || 1) * 260; this.p1.vy += my * 260; this.sound?.jump?.();
      this.fx.ring(this.p1.x, this.p1.y, { color: '#38bdf8', maxRadius: 48, life: 0.28 });
    }
    this.p1.vx *= Math.pow(0.15, dt); this.p1.vy *= Math.pow(0.15, dt);
    this.p1.x += this.p1.vx * dt; this.p1.y += this.p1.vy * dt;

    this.p2.vx += Math.sign(this.p1.x - this.p2.x) * 180 * dt;
    this.p2.vy += Math.sign(this.p1.y - this.p2.y) * 180 * dt;
    this.p2.vx *= Math.pow(0.2, dt); this.p2.vy *= Math.pow(0.2, dt);
    this.p2.x += this.p2.vx * dt; this.p2.y += this.p2.vy * dt;

    const dx = this.p2.x - this.p1.x, dy = this.p2.y - this.p1.y;
    const d = Math.hypot(dx, dy);
    if (d < 48 && d > 0.1) {
      this.p2.vx += (dx / d) * 320; this.p2.vy += (dy / d) * 320;
      this.sound?.hit?.();
      this.fx.burst((this.p1.x + this.p2.x) * 0.5, (this.p1.y + this.p2.y) * 0.5, { count: 12, colors: ['#facc15', '#ffffff'], speed: 140 });
      this.fx.shake(4, 0.15);
    }
    if (Math.hypot(this.p2.x - 480, this.p2.y - 270) > 195) {
      this.fx.burst(this.p2.x, this.p2.y, { count: 24, colors: ['#ef4444', '#facc15'], speed: 180 });
      this.wins++; this.p1 = { x: 420, y: 270, vx: 0, vy: 0 }; this.p2 = { x: 540, y: 270, vx: 0, vy: 0 }; this.sound?.collect?.();
    }
    if (Math.hypot(this.p1.x - 480, this.p1.y - 270) > 195) { this.failGame('Pushed out of the Sumo ring!'); return; }
    this.reportScore(this.wins * 500);
    if (this.wins >= 2) this.finishStage(3);
  }
  draw(ctx) {
    // Tatami dohyo dojo hall
    const bg = ctx.createRadialGradient(480, 270, 50, 480, 270, 540);
    bg.addColorStop(0, '#451a03'); bg.addColorStop(1, '#1c1008');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, this.W, this.H);
    drawBevelBlock(ctx, 250, 52, 460, 444, '#78350f', '#451a03', 24, '#b45309');
    // Clay sand dohyo ring + woven straw bale border
    const ring = ctx.createRadialGradient(480, 270, 20, 480, 270, 195);
    ring.addColorStop(0, '#fef3c7'); ring.addColorStop(0.75, '#e7d2a7'); ring.addColorStop(1, '#b48a54');
    ctx.fillStyle = ring; ctx.beginPath(); ctx.arc(480, 270, 194, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(480, 270, 192, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(456, 236); ctx.lineTo(456, 304); ctx.moveTo(504, 236); ctx.lineTo(504, 304); ctx.stroke();
    // Sumo wrestlers with mawashi belts & topknots
    const drawSumo = (x, y, hi, mid, edge, belt) => {
      ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(x, y + 20, 25, 10, 0, 0, Math.PI * 2); ctx.fill();
      drawOrb(ctx, x, y, 25, hi, mid, edge);
      ctx.fillStyle = belt; ctx.fillRect(x - 21, y + 4, 42, 8);
      ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(x, y - 22, 7, 0, Math.PI * 2); ctx.fill();
    };
    drawSumo(this.p1.x, this.p1.y, '#bae6fd', '#0284c7', '#0c4a6e', '#facc15');
    drawSumo(this.p2.x, this.p2.y, '#fecaca', '#dc2626', '#7f1d1d', '#f8fafc');
    drawGlassHud(ctx, this.W, 'SUMO RING GIANTS (2P/AI)', [
      { label: 'RING-OUTS', value: `${this.wins}/2`, color: '#facc15' }
    ], 'WASD: MOVE • SPACE: SHOVE');
  }
}
export default SumoRingGiants;
