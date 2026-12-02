import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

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
      for (const g of this.guards) {
        if (g.alive && Math.hypot(g.x - s.x, g.y - s.y) < 22) { g.alive = false; s.life = 0; this.reportScore(this.score + 250); }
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
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, this.W, this.H);
    for (const n of this.nodes) { ctx.fillStyle = n.done ? '#22c55e' : '#38bdf8'; ctx.fillRect(n.x - 14, n.y - 14, 28, 28); }
    for (const g of this.guards) {
      if (!g.alive) continue;
      ctx.fillStyle = 'rgba(239,68,68,0.22)';
      ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.arc(g.x, g.y, 130, g.dir - 0.45, g.dir + 0.45); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(g.x, g.y, 12, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(this.px, this.py, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`SHADOW SPEC-OPS • NODES HACKED: ${this.hacked}/2 • E: HACK • SPACE: PISTOL`, 20, 30);
  }
}

export default ShadowSpecOps;
