import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class TorchlightMaze extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Sneak • F / Space: Throw Decoy Pebble • Grab Gold Key & Reach Exit Gate • P: Pause';
  }

  setupWorld() {
    this.px = 80;
    this.py = 460;
    this.hasKey = false;
    this.key = { x: 840, y: 100 };
    this.exit = { x: 860, y: 460 };
    this.walls = [
      { x: 240, y: 120, w: 30, h: 320 },
      { x: 480, y: 0, w: 30, h: 340 },
      { x: 680, y: 180, w: 30, h: 360 }
    ];
    this.sentinels = [
      { x: 360, y: 200, vy: 90, lureX: null, lureY: null, lureTimer: 0 },
      { x: 580, y: 320, vy: -95, lureX: null, lureY: null, lureTimer: 0 }
    ];
    this.pebbles = 3;
  }

  update(dt) {
    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    const nx = Math.max(20, Math.min(this.W - 20, this.px + mx * 200 * dt));
    const ny = Math.max(20, Math.min(this.H - 20, this.py + my * 200 * dt));

    const hitsWall = (x, y) => this.walls.some((w) => x + 12 > w.x && x - 12 < w.x + w.w && y + 12 > w.y && y - 12 < w.y + w.h);
    if (!hitsWall(nx, this.py)) this.px = nx;
    if (!hitsWall(this.px, ny)) this.py = ny;

    if ((this.input.consumePress('KeyF') || this.input.consumePress('Space')) && this.pebbles > 0) {
      this.pebbles--;
      for (const s of this.sentinels) {
        s.lureX = Math.max(60, this.px - 90);
        s.lureY = Math.max(60, this.py - 90);
        s.lureTimer = 3.0;
      }
      if (this.sound?.click) this.sound.click();
    }

    for (const s of this.sentinels) {
      if (s.lureTimer > 0) {
        s.lureTimer -= dt;
        const dx = s.lureX - s.x;
        const dy = s.lureY - s.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d > 8) {
          s.x += (dx / d) * 85 * dt;
          s.y += (dy / d) * 85 * dt;
        }
      } else {
        s.y += s.vy * dt;
        if (s.y < 60 || s.y > this.H - 60) s.vy *= -1;
      }
      if (Math.hypot(s.x - this.px, s.y - this.py) < 32) {
        this.failGame();
        return;
      }
    }

    if (!this.hasKey && Math.hypot(this.key.x - this.px, this.key.y - this.py) < 28) {
      this.hasKey = true;
      this.reportScore(this.score + 400);
      if (this.sound?.score) this.sound.score();
    }

    if (this.hasKey && Math.hypot(this.exit.x - this.px, this.exit.y - this.py) < 32) {
      this.reportScore(this.score + 600);
      this.finishStage(3);
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, this.W, this.H);

    // Torchlight radius
    ctx.fillStyle = 'rgba(250, 204, 21, 0.1)';
    ctx.beginPath();
    ctx.arc(this.px, this.py, 150, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#334155';
    for (const w of this.walls) ctx.fillRect(w.x, w.y, w.w, w.h);

    if (!this.hasKey) {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(this.key.x, this.key.y, 11, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = this.hasKey ? '#22c55e' : '#64748b';
    ctx.fillRect(this.exit.x - 16, this.exit.y - 16, 32, 32);

    for (const s of this.sentinels) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(s.x, s.y, 14, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(this.px, this.py, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 15px Inter, sans-serif';
    ctx.fillText(`KEY: ${this.hasKey ? 'YES' : 'NO'} • DECOY PEBBLES: ${this.pebbles} (F/Space)`, 20, 30);
  }
}

export default TorchlightMaze;
