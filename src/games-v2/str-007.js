import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class DroneSwarmCommander extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Steer Swarm • Space: Target-Lock Strike • E: Spread/Tight Formation • Destroy 4 Cores • P: Pause';
  }
  setupWorld() {
    this.sx = 220; this.sy = 270; this.tight = true; this.kills = 0; this.t = 0; this.lasers = [];
    this.cores = [{ x: 650, y: 150, hp: 3 }, { x: 740, y: 270, hp: 3 }, { x: 650, y: 390, hp: 3 }, { x: 800, y: 190, hp: 3 }];
  }
  update(dt) {
    this.t += dt;
    this.lasers = this.lasers.filter(l => { l.life -= dt; return l.life > 0; });
    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    this.sx = Math.max(40, Math.min(this.W - 40, this.sx + mx * 260 * dt));
    this.sy = Math.max(60, Math.min(this.H - 40, this.sy + my * 260 * dt));
    if (this.input.consumePress('KeyE')) {
      this.tight = !this.tight; this.sound?.click?.();
      this.fx.ring(this.sx, this.sy, { color: '#38bdf8', maxRadius: this.tight ? 28 : 56, life: 0.28 });
    }
    if (this.input.consumePress('Space')) {
      const range = this.tight ? 220 : 320;
      const c = this.cores.find(x => x.hp > 0 && Math.hypot(x.x - this.sx, x.y - this.sy) < range);
      if (c) {
        const dmg = this.tight ? 3 : 1;
        c.hp -= dmg; this.sound?.score?.();
        this.lasers.push({ x1: this.sx, y1: this.sy, x2: c.x, y2: c.y, life: 0.2 });
        this.fx.burst(c.x, c.y, { count: 16, colors: ['#38bdf8', '#facc15', '#ffffff'], speed: 150 });
        this.fx.floatText(c.x, c.y - 24, `-${dmg}`, '#facc15', 14);
        if (c.hp <= 0) {
          this.kills++; this.sound?.collect?.();
          this.fx.ring(c.x, c.y, { color: '#ef4444', maxRadius: 54, life: 0.4 });
          this.fx.shake(6, 0.2);
        }
      }
    }
    this.reportScore(this.kills * 250);
    if (this.kills >= 4) this.finishStage(3);
  }
  draw(ctx) {
    drawNeonGrid(ctx, this.W, this.H, 90, 'rgba(56,189,248,0.22)', this.t * 32);
    // Swarm tactical range ring
    const range = this.tight ? 220 : 320;
    ctx.strokeStyle = 'rgba(56,189,248,0.22)'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.arc(this.sx, this.sy, range, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    for (const c of this.cores) {
      if (c.hp <= 0) continue;
      ctx.strokeStyle = 'rgba(239,68,68,0.4)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(c.x, c.y, 26 + Math.sin(this.t * 4) * 3, 0, Math.PI * 2); ctx.stroke();
      drawOrb(ctx, c.x, c.y, 20, '#fecaca', '#ef4444', '#7f1d1d');
      ctx.fillStyle = '#f8fafc'; ctx.font = '800 11px Inter, sans-serif'; ctx.fillText(`HP ${c.hp}`, c.x - 14, c.y + 34);
    }
    for (const l of this.lasers) {
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
    }
    const r = this.tight ? 18 : 42;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + this.t * (this.tight ? 2.2 : 1.1);
      const dx = this.sx + Math.cos(a) * r, dy = this.sy + Math.sin(a) * r;
      drawOrb(ctx, dx, dy, 8, '#e0f2fe', '#38bdf8', '#0284c7');
    }
    drawGlassHud(ctx, this.W, 'DRONE SWARM', [
      { label: 'CORES', value: `${this.kills}/4`, color: '#22c55e' },
      { label: 'FORM (E)', value: this.tight ? 'TIGHT' : 'SPREAD', color: '#38bdf8' }
    ], 'WASD: STEER • SPACE: STRIKE');
  }
}
export default DroneSwarmCommander;
