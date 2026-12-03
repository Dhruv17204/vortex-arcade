import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class NitroDashMidnight extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Switch Lanes • Space: Nitro Boost (Watch Heat!) • Hit Speed Traps • P: Pause';
  }

  setupWorld() {
    this.time = 0;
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
    this.time += dt;
    const steer = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const boosting = this.input.anyDown(['Space', 'ShiftLeft', 'KeyW', 'ArrowUp']) && !this.overheated;

    if (boosting) {
      this.speed = Math.min(540, this.speed + 260 * dt);
      this.heat = Math.min(100, this.heat + 34 * dt);
      this.fx.trail(this.px - 9, this.py + 28, { color: '#22d3ee', size: 5, life: 0.22, vy: 160 });
      this.fx.trail(this.px + 9, this.py + 28, { color: '#22d3ee', size: 5, life: 0.22, vy: 160 });
      if (this.heat >= 100) this.overheated = true;
    } else {
      this.speed = Math.max(250, this.speed - 140 * dt);
      this.heat = Math.max(0, this.heat - 24 * dt);
      this.fx.trail(this.px, this.py + 28, { color: '#a855f7', size: 3.5, life: 0.16, vy: 120 });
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
        this.fx.burst(this.px, this.py, { count: 24, colors: ['#ef4444', '#facc15', '#fff'], speed: 240 });
        this.fx.shake(8, 0.25);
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
    const w = this.W, h = this.H;
    // Cyber night sky + scrolling synthwave neon rails
    ctx.fillStyle = '#050816'; ctx.fillRect(0, 0, w, h);
    drawNeonGrid(ctx, w, h, 80, 'rgba(168, 85, 247, 0.22)', this.dist * 0.05);

    drawBevelBlock(ctx, 206, -10, 548, h + 20, '#0f172a', '#020617', 0, '#22d3ee');
    ctx.fillStyle = '#22d3ee'; ctx.fillRect(202, 0, 6, h); ctx.fillRect(752, 0, 6, h);

    const scroll = (this.dist * 12) % 44;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)'; ctx.lineWidth = 2;
    ctx.setLineDash([20, 24]); ctx.lineDashOffset = -scroll;
    for (const lx of [330, 450, 570]) { ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, h); ctx.stroke(); }
    ctx.setLineDash([]); ctx.lineDashOffset = 0;

    for (const b of this.blocks) {
      drawBevelBlock(ctx, b.x - 24, b.y - 12, 48, 24, '#ef4444', '#7f1d1d', 6, '#fca5a5');
    }

    // Player Neon Hypercar
    ctx.save(); ctx.translate(this.px, this.py);
    drawBevelBlock(ctx, -17, -27, 34, 54, this.overheated ? '#f97316' : '#a855f7', '#3b0764', 8, '#22d3ee');
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(-12, -14, 24, 22, 4); ctx.fill();
    ctx.fillStyle = '#22d3ee'; ctx.fillRect(-13, -27, 8, 4); ctx.fillRect(5, -27, 8, 4);
    ctx.restore();

    drawGlassHud(ctx, w, 'Nitro Dash Midnight', [
      { text: `${Math.round(this.dist)}/${this.targetDist}m`, color: '#22d3ee' },
      { text: `Heat ${Math.round(this.heat)}%${this.overheated ? ' HOT!' : ''}`, color: this.overheated ? '#ef4444' : '#a855f7' },
    ], '[A/D] Lane Switch • [SPACE] Nitro Boost');
  }
}

export default NitroDashMidnight;
