import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class TrafficEscapeGridlock extends BaseCanvas2DGame {
  getControls() {
    return 'A/D or Left/Right: Weave Lanes • W/S: Speed Control • Score Near-Miss Combos • P: Pause';
  }

  setupWorld() {
    this.time = 0;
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
    this.time += dt;
    const steer = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const accel = (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0) - (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0);

    this.speed = Math.max(150, Math.min(440, this.speed + accel * 210 * dt));
    this.px = Math.max(210, Math.min(750, this.px + steer * 340 * dt));
    this.dist += this.speed * dt * 0.25;
    this.fx.trail(this.px - 9, this.py + 28, { color: '#f43f5e', size: 3.5, life: 0.16, vy: 110 });
    this.fx.trail(this.px + 9, this.py + 28, { color: '#f43f5e', size: 3.5, life: 0.16, vy: 110 });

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
        this.fx.burst(this.px, this.py, { count: 24, colors: ['#ef4444', '#facc15', '#fff'], speed: 240 });
        this.fx.shake(9, 0.25);
        this.failGame();
        return;
      }
      if (!tr.passed && tr.y > this.py + 25) {
        tr.passed = true;
        if (dx < 68) {
          this.nearMiss++;
          this.fx.ring(this.px, this.py - 10, { color: '#facc15', maxRadius: 56 });
          this.fx.floatText(this.px, this.py - 45, `NEAR MISS! +150`, '#facc15', 16);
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

  _drawVehicle(ctx, x, y, h, col, isHero = false) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.roundRect(-16, -h / 2 + 3, 36, h, 7); ctx.fill();
    drawBevelBlock(ctx, -17, -h / 2, 34, h, col, '#0f172a', 7, isHero ? '#7dd3fc' : 'rgba(255,255,255,0.2)');
    ctx.fillStyle = '#090d16'; ctx.beginPath(); ctx.roundRect(-12, -h * 0.24, 24, h * 0.42, 4); ctx.fill();
    // Headlights/taillights
    ctx.fillStyle = isHero ? '#fef08a' : '#ef4444';
    const ly = isHero ? -h / 2 : h / 2 - 4;
    ctx.fillRect(-13, ly, 8, 4); ctx.fillRect(5, ly, 8, 4);
    ctx.restore();
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    // Midnight urban expressway shoulders & animated scrolling highway tarmac
    ctx.fillStyle = '#070b14'; ctx.fillRect(0, 0, w, h);
    drawBevelBlock(ctx, 186, -10, 588, h + 20, '#1e293b', '#0f172a', 0, '#f59e0b');
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(186, 0, 5, h); ctx.fillRect(769, 0, 5, h);

    const scroll = (this.dist * 10) % 44;
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.36)'; ctx.lineWidth = 3;
    ctx.setLineDash([22, 22]); ctx.lineDashOffset = -scroll;
    for (let x = 300; x <= 660; x += 120) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    ctx.setLineDash([]); ctx.lineDashOffset = 0;

    for (const tr of this.traffic) {
      this._drawVehicle(ctx, tr.x, tr.y, tr.h, tr.color, false);
    }

    // Soft headlight cone in front of player car
    const beam = ctx.createLinearGradient(this.px, this.py - 26, this.px, this.py - 150);
    beam.addColorStop(0, 'rgba(254, 240, 138, 0.24)'); beam.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(this.px - 14, this.py - 26); ctx.lineTo(this.px - 42, this.py - 150); ctx.lineTo(this.px + 42, this.py - 150); ctx.lineTo(this.px + 14, this.py - 26); ctx.fill();

    this._drawVehicle(ctx, this.px, this.py, 54, '#0ea5e9', true);

    drawGlassHud(ctx, w, 'Traffic Escape: Gridlock', [
      { text: `${Math.round(this.dist)}/${this.targetDist}m`, color: '#38bdf8' },
      { text: `Near Miss: ${this.nearMiss}`, color: '#facc15' },
    ], '[A/D] Weave Lanes • [W/S] Speed');
  }
}

export default TrafficEscapeGridlock;
