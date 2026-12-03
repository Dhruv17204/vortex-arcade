import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class ShadowSpecOps extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Sneak • Space: Suppressed Pistol • E: Hack Security Node • Avoid Guard Cones • P: Pause';
  }

  setupWorld() {
    this.px = 90; this.py = 440; this.facing = -Math.PI / 2;
    this.shots = []; this.hacked = 0;
    this.nodes = [{ x: 240, y: 140, done: false }, { x: 760, y: 140, done: false }];
    this.guards = [{ x: 360, y: 260, dir: 0 }, { x: 640, y: 300, dir: Math.PI }];
    this.guards.forEach((g) => { g.alive = true; });
  }

  update(dt) {
    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    if (mx !== 0 || my !== 0) {
      this.facing = Math.atan2(my, mx);
      this.px = Math.max(25, Math.min(this.W - 25, this.px + mx * 190 * dt));
      this.py = Math.max(25, Math.min(this.H - 25, this.py + my * 190 * dt));
    }
    if (this.input.consumePress('KeyE')) {
      for (const n of this.nodes) {
        if (!n.done && Math.hypot(n.x - this.px, n.y - this.py) < 48) {
          n.done = true; this.hacked++; this.reportScore(this.score + 400);
          this.fx.burst(n.x, n.y, { count: 16, colors: ['#4ade80', '#38bdf8'], speed: 150 });
          this.fx.ring(n.x, n.y, { color: '#4ade80', maxRadius: 70 });
          this.fx.floatText(n.x, n.y - 24, 'NODE HACKED +400', '#4ade80', 15);
          if (this.sound?.score) this.sound.score();
        }
      }
    }
    if (this.input.consumePress('Space')) {
      this.shots.push({ x: this.px, y: this.py, vx: Math.cos(this.facing) * 480, vy: Math.sin(this.facing) * 480, life: 1.2 });
      if (this.sound?.click) this.sound.click();
    }
    for (const s of this.shots) {
      s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
      this.fx.trail(s.x, s.y, { color: 'rgba(56, 189, 248, 0.45)', size: 3.5, life: 0.14 });
      for (const g of this.guards) {
        if (g.alive && Math.hypot(g.x - s.x, g.y - s.y) < 22) {
          g.alive = false; s.life = 0; this.reportScore(this.score + 250);
          this.fx.burst(g.x, g.y, { count: 14, colors: ['#ef4444', '#facc15'], speed: 140 });
        }
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
    for (const g of this.guards) {
      if (!g.alive) continue;
      g.dir += 0.9 * dt;
      const dx = this.px - g.x; const dy = this.py - g.y;
      const d = Math.hypot(dx, dy);
      const diff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - g.dir), Math.cos(Math.atan2(dy, dx) - g.dir)));
      if (d < 130 && diff < 0.45) { this.failGame(); return; }
    }
    if (this.hacked >= 2) this.finishStage(3);
  }

  draw(ctx) {
    // Black-Ops Blueprint Floor & Laser Perimeter
    ctx.fillStyle = '#060913'; ctx.fillRect(0, 0, this.W, this.H);
    drawNeonGrid(ctx, this.W, this.H, 55, 'rgba(56, 189, 248, 0.16)', 0);

    // Decorative Vault Partition Pillars
    drawBevelBlock(ctx, 450, 160, 48, 170, '#334155', '#1e293b', 6, '#475569');

    // Holographic Security Terminals
    for (const n of this.nodes) {
      drawBevelBlock(ctx, n.x - 18, n.y - 18, 36, 36, n.done ? '#4ade80' : '#38bdf8', n.done ? '#15803d' : '#0369a1', 6, '#f8fafc');
      drawOrb(ctx, n.x, n.y, 7, '#ffffff', n.done ? '#86efac' : '#7dd3fc', '#0f172a');
    }

    // Patrol Guards with Volumetric Vision Cones
    for (const g of this.guards) {
      if (!g.alive) continue;
      const cone = ctx.createRadialGradient(g.x, g.y, 8, g.x, g.y, 130);
      cone.addColorStop(0, 'rgba(239, 68, 68, 0.38)');
      cone.addColorStop(1, 'rgba(239, 68, 68, 0.04)');
      ctx.fillStyle = cone;
      ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.arc(g.x, g.y, 130, g.dir - 0.45, g.dir + 0.45); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
      drawOrb(ctx, g.x, g.y, 13, '#fca5a5', '#ef4444', '#7f1d1d');
    }

    for (const s of this.shots) drawOrb(ctx, s.x, s.y, 4, '#ffffff', '#38bdf8', '#0284c7');

    // Stealth Spec-Ops Agent + Suppressed Pistol
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(this.px, this.py); ctx.lineTo(this.px + Math.cos(this.facing) * 20, this.py + Math.sin(this.facing) * 20); ctx.stroke();
    drawOrb(ctx, this.px, this.py, 13, '#fef9c3', '#facc15', '#a16207');

    drawGlassHud(ctx, this.W, 'SHADOW SPEC-OPS', [
      { label: 'NODES', value: `${this.hacked}/2`, color: '#4ade80' },
      { label: 'SCORE', value: `${this.score}`, color: '#38bdf8' }
    ], 'E: HACK • SPACE: SUPPRESSED');
  }
}

export default ShadowSpecOps;
