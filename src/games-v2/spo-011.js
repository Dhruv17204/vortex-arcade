import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawGlassHud } from '../shared/v2/visual-fx.js';

export class KayakSlalomRapids extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Left/Right Paddle Stroke • W: Forward Burst • Space: Eddy Turn • Thread Slalom Gates • P: Pause';
  }

  setupWorld() {
    this.kx = 480;
    this.ky = 420;
    this.vx = 0;
    this.dist = 0;
    this.targetDist = 1800 + this.level * 200;
    this.gatesCleared = 0;
    this.timeLeft = 60;
    this.flowScroll = 0;
    this.gates = Array.from({ length: 10 }, (_, i) => ({
      x: 240 + ((i * 173) % 480),
      y: -120 - i * 180,
      upstream: i % 3 === 2,
      cleared: false
    }));
  }

  update(dt) {
    const steer = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const burst = this.input.anyDown(['KeyW', 'ArrowUp']) ? 1.35 : 1.0;
    const eddy = this.input.consumePress('Space');

    this.vx = (this.vx + steer * (eddy ? 560 : 420) * dt) * Math.pow(0.18, dt);
    this.kx = Math.max(120, Math.min(840, this.kx + this.vx * dt));

    const flow = (195 + this.level * 10) * burst;
    this.dist += flow * dt * 0.5;
    this.flowScroll = (this.flowScroll + flow * dt) % 120;

    if (eddy || Math.abs(steer) > 0 || burst > 1) {
      this.fx.trail(this.kx, this.ky + 24, { color: 'rgba(224, 242, 254, 0.55)', size: 7, life: 0.25, vy: 90 });
    }
    if (eddy) {
      this.fx.burst(this.kx, this.ky, { count: 10, colors: ['#e0f2fe', '#38bdf8'], speed: 120 });
    }

    for (const g of this.gates) {
      g.y += flow * dt;
      if (!g.cleared && Math.abs(g.y - this.ky) < 26 && Math.abs(g.x - this.kx) < 42) {
        g.cleared = true;
        this.gatesCleared++;
        this.timeLeft += 2.5;
        this.reportScore(this.score + (g.upstream ? 300 : 180));
        this.fx.burst(g.x, g.y, { count: 14, colors: ['#4ade80', '#facc15', '#ffffff'], speed: 150 });
        this.fx.floatText(g.x, g.y - 16, g.upstream ? 'UPSTREAM +300!' : 'GATE +180!', '#4ade80', 14);
        if (this.sound?.score) this.sound.score();
      }
      if (g.y > this.H + 40) {
        g.y -= 1800;
        g.cleared = false;
      }
    }

    this.timeLeft -= dt;
    this.reportScore(this.score + flow * dt * 0.1);
    if (this.dist >= this.targetDist) this.finishStage(this.gatesCleared >= 6 ? 3 : 2);
    else if (this.timeLeft <= 0) this.failGame();
  }

  draw(ctx) {
    // Gorge whitewater gradient
    const rg = ctx.createLinearGradient(95, 0, 865, 0);
    rg.addColorStop(0, '#075985');
    rg.addColorStop(0.5, '#0284c7');
    rg.addColorStop(1, '#075985');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, this.W, this.H);

    // Animated current & whitewater foam streaks
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.22)';
    ctx.lineWidth = 3;
    for (let x = 140; x < 840; x += 65) {
      for (let y = -120 + this.flowScroll; y < this.H + 40; y += 120) {
        ctx.beginPath();
        ctx.moveTo(x + Math.sin(y * 0.02 + x) * 10, y);
        ctx.lineTo(x + Math.sin((y + 42) * 0.02 + x) * 10, y + 48);
        ctx.stroke();
      }
    }

    // Rocky Canyon Riverbanks with moss & boulders
    for (const [bx, dir] of [[0, 1], [865, -1]]) {
      ctx.fillStyle = '#451a03';
      ctx.fillRect(bx, 0, 95, this.H);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(dir > 0 ? 78 : 865, 0, 17, this.H);
      for (let y = (this.flowScroll * 0.7) % 140 - 40; y < this.H + 50; y += 140) {
        ctx.fillStyle = '#57534e';
        ctx.beginPath();
        ctx.ellipse(dir > 0 ? 88 : 872, y, 22, 16, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Overhead Slalom Cable Wires + Striped Gate Poles
    for (const g of this.gates) {
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(95, g.y - 12); ctx.lineTo(865, g.y - 12); ctx.stroke();

      const col = g.cleared ? '#4ade80' : (g.upstream ? '#ef4444' : '#22c55e');
      for (const px of [g.x - 32, g.x + 32]) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(px, g.y, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(px, g.y, 6.5, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Articulated Racing Kayak + Paddler
    ctx.save();
    ctx.translate(this.kx, this.ky);
    ctx.rotate(Math.max(-0.35, Math.min(0.35, this.vx * 0.0012)));
    // Wake shadow
    ctx.fillStyle = 'rgba(224, 242, 254, 0.38)';
    ctx.beginPath(); ctx.ellipse(0, 12, 16, 30, 0, 0, Math.PI * 2); ctx.fill();
    // Tapered kayak hull
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.quadraticCurveTo(15, 0, 0, 32);
    ctx.quadraticCurveTo(-15, 0, 0, -32);
    ctx.fill();
    ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 2; ctx.stroke();
    // Paddler torso + double paddle
    const strokeTilt = Math.sin(performance.now() * 0.012) * 0.35;
    ctx.save();
    ctx.rotate(strokeTilt);
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(26, 0); ctx.stroke();
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(-31, -4, 9, 8); ctx.fillRect(22, -4, 9, 8);
    ctx.restore();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.arc(0, -1, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    drawGlassHud(ctx, this.W, 'KAYAK SLALOM RAPIDS', [
      { label: 'DIST', value: `${Math.round(this.dist)}/${this.targetDist}m`, color: '#38bdf8' },
      { label: 'GATES', value: `${this.gatesCleared}`, color: '#4ade80' },
      { label: 'TIME', value: `${Math.max(0, this.timeLeft).toFixed(1)}s`, color: '#facc15' }
    ], `SCORE ${Math.round(this.score)}`);
  }
}

export default KayakSlalomRapids;
