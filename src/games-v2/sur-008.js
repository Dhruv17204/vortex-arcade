import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class SubZeroDepthCharge extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Ballast Depth & Helm • Space: Launch Torpedo • F: Decoy Flare • Sink 3 Subs • P: Pause';
  }

  setupWorld() {
    this.sx = 160; this.sy = 270; this.hull = 100;
    this.torps = []; this.flares = 3;
    this.subs = [{ x: 640, y: 170, hp: 2, alive: true }, { x: 760, y: 310, hp: 2, alive: true }, { x: 840, y: 220, hp: 2, alive: true }];
    this.animT = 0;
  }

  update(dt) {
    this.animT += dt;
    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    this.sx = Math.max(40, Math.min(480, this.sx + mx * 180 * dt));
    this.sy = Math.max(60, Math.min(480, this.sy + my * 170 * dt));

    if (this.input.consumePress('KeyF') && this.flares > 0) {
      this.flares--;
      this.fx.burst(this.sx - 18, this.sy + 14, { count: 14, colors: ['#facc15', '#f97316', '#ffffff'], speed: 110 });
      this.fx.ring(this.sx, this.sy, { color: '#38bdf8', maxRadius: 150, life: 0.6 });
      if (this.sound?.click) this.sound.click();
    }
    if (this.input.consumePress('Space')) {
      this.torps.push({ x: this.sx + 24, y: this.sy, vx: 380, life: 2.2 });
      this.fx.burst(this.sx + 24, this.sy, { count: 6, colors: ['#e0f2fe', '#38bdf8'], speed: 60 });
      if (this.sound?.hit) this.sound.hit();
    }

    for (const t of this.torps) {
      t.life -= dt; t.x += t.vx * dt;
      this.fx.trail(t.x - 10, t.y, { color: 'rgba(186, 230, 253, 0.55)', size: 5, life: 0.25 });
      for (const s of this.subs) {
        if (s.alive && Math.hypot(s.x - t.x, s.y - t.y) < 30) {
          s.hp--; t.life = 0;
          this.fx.burst(s.x, s.y, { count: 14, colors: ['#f97316', '#facc15', '#ffffff'], speed: 150 });
          if (s.hp <= 0) {
            s.alive = false;
            this.reportScore(this.score + 400);
            this.fx.floatText(s.x, s.y - 24, 'SUB SUNK +400!', '#4ade80', 16);
            if (this.sound?.score) this.sound.score();
          }
        }
      }
    }
    this.torps = this.torps.filter((t) => t.life > 0);
    if (this.subs.every((s) => !s.alive)) this.finishStage(3);
  }

  _drawSub(ctx, x, y, facing, topCol, botCol) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(facing, 1);
    drawBevelBlock(ctx, -28, -11, 56, 22, topCol, botCol, 11, 'rgba(255,255,255,0.25)');
    drawBevelBlock(ctx, -8, -21, 18, 12, topCol, botCol, 4);
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.arc(14, 0, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  draw(ctx) {
    // Abyssal Pelagic Trench Gradient + Surface Caustics + Trench Ridges
    drawSky(ctx, this.W, this.H, '#0c4a6e', '#082f49', '#020617', { time: this.animT });
    ctx.fillStyle = 'rgba(56, 189, 248, 0.06)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(140 + i * 220, 0);
      ctx.lineTo(240 + i * 220, this.H);
      ctx.lineTo(120 + i * 220, this.H);
      ctx.closePath();
      ctx.fill();
    }
    drawParallaxHills(ctx, this.W, this.H, this.animT * 12, [
      { yBase: 460, amp: 32, freq: 0.008, speed: 0.3, color: '#0f172a' }
    ]);

    // Active Sonar Ping Sweep Ring from Player Sub
    const ping = (this.animT * 120) % 260;
    ctx.strokeStyle = `rgba(34, 211, 238, ${Math.max(0, 0.35 - ping / 750)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(this.sx, this.sy, ping, 0, Math.PI * 2); ctx.stroke();

    for (const s of this.subs) {
      if (!s.alive) continue;
      this._drawSub(ctx, s.x, s.y, -1, '#ef4444', '#7f1d1d');
    }
    for (const t of this.torps) {
      drawBevelBlock(ctx, t.x - 10, t.y - 3.5, 20, 7, '#fef08a', '#eab308', 3);
    }
    this._drawSub(ctx, this.sx, this.sy, 1, '#38bdf8', '#0369a1');

    drawGlassHud(ctx, this.W, 'SUB-ZERO DEPTH CHARGE', [
      { label: 'SUBS LEFT', value: `${this.subs.filter((s) => s.alive).length}/3`, color: '#ef4444' },
      { label: 'DECOYS', value: `${this.flares} (F)`, color: '#facc15' },
      { label: 'HULL', value: `${this.hull}%`, color: '#4ade80' }
    ], `SCORE ${this.score}`);
  }
}

export default SubZeroDepthCharge;
