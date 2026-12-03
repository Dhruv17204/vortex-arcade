import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawOrb, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class TorchlightMaze extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Sneak • F / Space: Throw Decoy Pebble • Grab Gold Key & Reach Exit Gate • P: Pause';
  }

  setupWorld() {
    this.time = 0;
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
    this.time += dt;
    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    const nx = Math.max(20, Math.min(this.W - 20, this.px + mx * 200 * dt));
    const ny = Math.max(20, Math.min(this.H - 20, this.py + my * 200 * dt));

    const hitsWall = (x, y) => this.walls.some((w) => x + 12 > w.x && x - 12 < w.x + w.w && y + 12 > w.y && y - 12 < w.y + w.h);
    if (!hitsWall(nx, this.py)) this.px = nx;
    if (!hitsWall(this.px, ny)) this.py = ny;

    if ((this.input.consumePress('KeyF') || this.input.consumePress('Space')) && this.pebbles > 0) {
      this.pebbles--;
      const lx = Math.max(60, this.px - 90);
      const ly = Math.max(60, this.py - 90);
      this.fx.ring(lx, ly, { color: '#facc15', maxRadius: 72 });
      this.fx.floatText(lx, ly - 16, 'DECOY CLINK!', '#facc15', 14);
      for (const s of this.sentinels) {
        s.lureX = lx;
        s.lureY = ly;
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
      this.fx.burst(this.key.x, this.key.y, { count: 20, colors: ['#facc15', '#fff'], speed: 180 });
      this.fx.floatText(this.key.x, this.key.y - 24, 'GOLD KEY +400', '#facc15', 16);
      this.reportScore(this.score + 400);
      if (this.sound?.score) this.sound.score();
    }

    if (this.hasKey && Math.hypot(this.exit.x - this.px, this.exit.y - this.py) < 32) {
      this.reportScore(this.score + 600);
      this.finishStage(3);
    }
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    // Flagstone dungeon chamber with warm torch halo around scout
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, w, h);
    const halo = ctx.createRadialGradient(this.px, this.py, 10, this.px, this.py, 165);
    halo.addColorStop(0, 'rgba(251, 191, 36, 0.24)'); halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(this.px, this.py, 165, 0, Math.PI * 2); ctx.fill();

    for (const wall of this.walls) {
      drawBevelBlock(ctx, wall.x, wall.y, wall.w, wall.h, '#475569', '#1e293b', 5, '#64748b');
    }

    if (!this.hasKey) {
      drawOrb(ctx, this.key.x, this.key.y + Math.sin(this.time * 4) * 4, 12, '#fef08a', '#facc15', '#b45309');
    }

    drawBevelBlock(ctx, this.exit.x - 18, this.exit.y - 18, 36, 36, this.hasKey ? '#22c55e' : '#475569', '#0f172a', 8, this.hasKey ? '#bbf7d0' : '#64748b');

    for (const s of this.sentinels) {
      drawCharacterSprite(ctx, s.x, s.y, { scale: 1.05, bodyCol: s.lureTimer > 0 ? '#facc15' : '#ef4444', trimCol: '#450a0a', hat: 'helmet' });
    }

    drawCharacterSprite(ctx, this.px, this.py, { scale: 1.0, bodyCol: '#38bdf8', trimCol: '#0f172a', hat: 'bandana' });

    drawGlassHud(ctx, w, 'Torchlight Maze', [
      { text: this.hasKey ? 'KEY OBTAINED' : 'FIND GOLD KEY', color: this.hasKey ? '#4ade80' : '#facc15' },
      { text: `Pebbles: ${this.pebbles}`, color: '#38bdf8' },
    ], '[WASD] Sneak • [F/SPACE] Throw Decoy Pebble');
  }
}

export default TorchlightMaze;
