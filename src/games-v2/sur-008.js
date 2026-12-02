import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class SubZeroDepthCharge extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Ballast Depth & Helm • Space: Launch Torpedo • F: Decoy Flare • Sink 3 Subs • P: Pause';
  }

  setupWorld() {
    this.sx = 160; this.sy = 270; this.hull = 100;
    this.torps = []; this.flares = 3;
    this.subs = [{ x: 640, y: 170, hp: 2, alive: true }, { x: 760, y: 310, hp: 2, alive: true }, { x: 840, y: 220, hp: 2, alive: true }];
  }

  update(dt) {
    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    this.sx = Math.max(40, Math.min(480, this.sx + mx * 180 * dt));
    this.sy = Math.max(60, Math.min(480, this.sy + my * 170 * dt));

    if (this.input.consumePress('KeyF') && this.flares > 0) { this.flares--; if (this.sound?.click) this.sound.click(); }
    if (this.input.consumePress('Space')) {
      this.torps.push({ x: this.sx + 24, y: this.sy, vx: 380, life: 2.2 });
      if (this.sound?.hit) this.sound.hit();
    }

    for (const t of this.torps) {
      t.life -= dt; t.x += t.vx * dt;
      for (const s of this.subs) {
        if (s.alive && Math.hypot(s.x - t.x, s.y - t.y) < 30) {
          s.hp--; t.life = 0;
          if (s.hp <= 0) { s.alive = false; this.reportScore(this.score + 400); if (this.sound?.score) this.sound.score(); }
        }
      }
    }
    this.torps = this.torps.filter((t) => t.life > 0);
    if (this.subs.every((s) => !s.alive)) this.finishStage(3);
  }

  draw(ctx) {
    ctx.fillStyle = '#082f49';
    ctx.fillRect(0, 0, this.W, this.H);
    for (const s of this.subs) {
      if (!s.alive) continue;
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(s.x - 24, s.y - 12, 48, 24);
    }
    for (const t of this.torps) {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(t.x - 8, t.y - 3, 16, 6);
    }
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(this.sx - 24, this.sy - 12, 48, 24);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`SUB-ZERO DEPTH • SUBS LEFT: ${this.subs.filter((s) => s.alive).length}/3 • FLARES: ${this.flares} (F)`, 20, 30);
  }
}

export default SubZeroDepthCharge;
