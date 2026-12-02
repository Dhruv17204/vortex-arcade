import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class DroneSwarmCommander extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Steer Swarm • Space: Target-Lock Strike • E: Spread/Tight Formation • Destroy 4 Cores • P: Pause';
  }
  setupWorld() {
    this.sx = 220; this.sy = 270; this.tight = true; this.kills = 0;
    this.cores = [{ x: 650, y: 150, hp: 3 }, { x: 740, y: 270, hp: 3 }, { x: 650, y: 390, hp: 3 }, { x: 800, y: 190, hp: 3 }];
  }
  update(dt) {
    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    this.sx = Math.max(40, Math.min(this.W - 40, this.sx + mx * 260 * dt));
    this.sy = Math.max(60, Math.min(this.H - 40, this.sy + my * 260 * dt));
    if (this.input.consumePress('KeyE')) { this.tight = !this.tight; this.sound?.click?.(); }
    if (this.input.consumePress('Space')) {
      const c = this.cores.find(x => x.hp > 0 && Math.hypot(x.x - this.sx, x.y - this.sy) < (this.tight ? 220 : 320));
      if (c) { c.hp -= this.tight ? 3 : 1; this.sound?.score?.(); if (c.hp <= 0) { this.kills++; this.sound?.collect?.(); } }
    }
    this.reportScore(this.kills * 250);
    if (this.kills >= 4) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, this.W, this.H);
    for (const c of this.cores) {
      if (c.hp <= 0) continue;
      ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(c.x, c.y, 18, 0, Math.PI * 2); ctx.fill();
    }
    const r = this.tight ? 18 : 42;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(this.sx + Math.cos(a) * r, this.sy + Math.sin(a) * r, 7, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`DRONE SWARM • CORES: ${this.kills}/4 • FORM: ${this.tight ? 'TIGHT' : 'SPREAD'} (E) • SPACE: STRIKE`, 20, 30);
  }
}
export default DroneSwarmCommander;
