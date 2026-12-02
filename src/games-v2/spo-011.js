import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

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

    for (const g of this.gates) {
      g.y += flow * dt;
      if (!g.cleared && Math.abs(g.y - this.ky) < 26 && Math.abs(g.x - this.kx) < 42) {
        g.cleared = true;
        this.gatesCleared++;
        this.timeLeft += 2.5;
        this.reportScore(this.score + (g.upstream ? 300 : 180));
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
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(0, 0, 95, this.H);
    ctx.fillRect(865, 0, 95, this.H);

    for (const g of this.gates) {
      ctx.fillStyle = g.cleared ? '#4ade80' : (g.upstream ? '#ef4444' : '#22c55e');
      ctx.fillRect(g.x - 36, g.y - 6, 10, 12);
      ctx.fillRect(g.x + 26, g.y - 6, 10, 12);
    }

    ctx.fillStyle = '#facc15';
    ctx.fillRect(this.kx - 10, this.ky - 24, 20, 48);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 15px Inter, sans-serif';
    ctx.fillText(`SLALOM: ${Math.round(this.dist)}/${this.targetDist}m • GATES: ${this.gatesCleared} • TIME: ${Math.max(0, this.timeLeft).toFixed(1)}s`, 110, 30);
  }
}

export default KayakSlalomRapids;
