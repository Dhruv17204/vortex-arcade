import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class NitroDashMidnight extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Switch Lanes • Space: Nitro Boost (Watch Heat!) • Hit Speed Traps • P: Pause';
  }

  setupWorld() {
    this.lanes = [270, 390, 510, 630];
    this.px = 450;
    this.py = 435;
    this.speed = 290;
    this.heat = 0;
    this.overheated = false;
    this.dist = 0;
    this.targetDist = 2800 + this.level * 260;
    this.blocks = [];
    this.spawnTimer = 0.5;
  }

  update(dt) {
    const steer = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const boosting = this.input.anyDown(['Space', 'ShiftLeft', 'KeyW', 'ArrowUp']) && !this.overheated;

    if (boosting) {
      this.speed = Math.min(540, this.speed + 260 * dt);
      this.heat = Math.min(100, this.heat + 34 * dt);
      if (this.heat >= 100) this.overheated = true;
    } else {
      this.speed = Math.max(250, this.speed - 140 * dt);
      this.heat = Math.max(0, this.heat - 24 * dt);
      if (this.heat < 35) this.overheated = false;
    }

    this.px = Math.max(230, Math.min(670, this.px + steer * 340 * dt));
    this.dist += this.speed * dt * 0.28;

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = Math.max(0.35, 0.78 - this.level * 0.03);
      const bx = this.lanes[Math.floor(Math.random() * 4)];
      this.blocks.push({ x: bx, y: -40 });
    }

    for (const b of this.blocks) {
      b.y += this.speed * dt;
      if (Math.abs(b.x - this.px) < 34 && Math.abs(b.y - this.py) < 28) {
        this.failGame();
        return;
      }
    }
    this.blocks = this.blocks.filter((b) => b.y < this.H + 50);

    this.reportScore(this.dist + (boosting ? 4 : 0));
    if (this.dist >= this.targetDist) {
      this.finishStage(3);
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#050816';
    ctx.fillRect(0, 0, this.W, this.H);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(210, 0, 540, this.H);

    // Neon tunnel rails
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(204, 0, 6, this.H);
    ctx.fillRect(750, 0, 6, this.H);

    for (const b of this.blocks) {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(b.x - 24, b.y - 12, 48, 24);
    }

    ctx.fillStyle = this.overheated ? '#f97316' : '#a855f7';
    ctx.fillRect(this.px - 16, this.py - 26, 32, 52);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 15px Inter, sans-serif';
    ctx.fillText(`DIST: ${Math.round(this.dist)}/${this.targetDist}m • ${Math.round(this.speed)} KM/H`, 20, 30);
    ctx.fillText(`BOOST HEAT: ${Math.round(this.heat)}% ${this.overheated ? '(OVERHEATED!)' : ''}`, 20, 54);
  }
}

export default NitroDashMidnight;
