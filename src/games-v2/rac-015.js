import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class TrafficEscapeGridlock extends BaseCanvas2DGame {
  getControls() {
    return 'A/D or Left/Right: Weave Lanes • W/S: Speed Control • Score Near-Miss Combos • P: Pause';
  }

  setupWorld() {
    this.laneX = [240, 360, 480, 600, 720];
    this.px = 480;
    this.py = 430;
    this.speed = 260;
    this.nearMiss = 0;
    this.dist = 0;
    this.targetDist = 2600 + this.level * 300;
    this.traffic = [
      { x: this.laneX[0], y: 70, h: 52, spd: 140, passed: false, color: '#94a3b8' },
      { x: this.laneX[3], y: 170, h: 88, spd: 120, passed: false, color: '#f59e0b' },
      { x: this.laneX[1], y: 240, h: 52, spd: 155, passed: false, color: '#94a3b8' }
    ];
    this.spawnTimer = 0.4;
  }

  update(dt) {
    const steer = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const accel = (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0) - (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0);

    this.speed = Math.max(150, Math.min(440, this.speed + accel * 210 * dt));
    this.px = Math.max(210, Math.min(750, this.px + steer * 340 * dt));
    this.dist += this.speed * dt * 0.25;

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = Math.max(0.32, 0.72 - this.level * 0.03);
      const lx = this.laneX[Math.floor(Math.random() * 5)];
      const isSemi = Math.random() < 0.28;
      this.traffic.push({ x: lx, y: -70, h: isSemi ? 88 : 52, spd: 120 + Math.random() * 90, passed: false, color: isSemi ? '#f59e0b' : '#94a3b8' });
    }

    for (const tr of this.traffic) {
      tr.y += (this.speed - tr.spd) * dt;
      const dx = Math.abs(tr.x - this.px);
      const dy = Math.abs(tr.y - this.py);
      if (dx < 26 && dy < (tr.h / 2 + 22)) {
        this.failGame();
        return;
      }
      if (!tr.passed && tr.y > this.py + 25) {
        tr.passed = true;
        if (dx < 68) {
          this.nearMiss++;
          if (this.sound?.score) this.sound.score();
        }
      }
    }
    this.traffic = this.traffic.filter((t) => t.y < this.H + 100);

    this.reportScore(this.dist + this.nearMiss * 150);
    if (this.dist >= this.targetDist) {
      this.finishStage(this.nearMiss >= 8 ? 3 : 2);
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, this.W, this.H);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(190, 0, 580, this.H);

    ctx.strokeStyle = '#64748b';
    ctx.setLineDash([18, 18]);
    for (let x = 300; x <= 660; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.H);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    for (const tr of this.traffic) {
      ctx.fillStyle = tr.color;
      ctx.fillRect(tr.x - 16, tr.y - tr.h / 2, 32, tr.h);
    }

    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(this.px - 16, this.py - 26, 32, 52);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 15px Inter, sans-serif';
    ctx.fillText(`DIST: ${Math.round(this.dist)}/${this.targetDist}m`, 20, 30);
    ctx.fillText(`NEAR MISSES: ${this.nearMiss}`, 20, 54);
  }
}

export default TrafficEscapeGridlock;
