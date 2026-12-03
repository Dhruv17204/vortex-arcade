import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class TurretMergeBlitz extends BaseCanvas2DGame {
  getControls() {
    return '1: Buy Tier-1 Turret • Space: Merge Two Matching Turrets • Defend Against 4 Waves • P: Pause';
  }
  setupWorld() {
    this.slots = [1, 1, 0, 0]; // tier levels
    this.gold = 120; this.kills = 0; this.cd = 0; this.t = 0; this.beams = [];
    this.foes = [{ x: 100, hp: 35, dead: false }, { x: 220, hp: 35, dead: false }, { x: 340, hp: 45, dead: false }, { x: 460, hp: 55, dead: false }];
  }
  update(dt) {
    this.t += dt;
    this.beams = this.beams.filter(b => { b.life -= dt; return b.life > 0; });
    if (this.input.consumePress('Digit1') && this.gold >= 40) {
      const idx = this.slots.indexOf(0);
      if (idx !== -1) {
        this.gold -= 40; this.slots[idx] = 1; this.sound?.click?.();
        this.fx.burst(180 + idx * 160, 350, { count: 10, colors: ['#38bdf8', '#ffffff'], speed: 95 });
      }
    }
    if (this.input.consumePress('Space')) {
      for (let i = 0; i < 4; i++) {
        if (this.slots[i] > 0) {
          const j = this.slots.findIndex((v, k) => k !== i && v === this.slots[i]);
          if (j !== -1) {
            this.slots[i]++; this.slots[j] = 0; this.sound?.collect?.();
            this.fx.burst(180 + i * 160, 350, { count: 18, colors: ['#c084fc', '#facc15'], speed: 140 });
            this.fx.ring(180 + i * 160, 350, { color: '#a855f7', maxRadius: 48, life: 0.35 });
            this.fx.floatText(180 + i * 160, 305, `MERGE T${this.slots[i]}!`, '#c084fc', 14);
            break;
          }
        }
      }
    }
    this.cd -= dt;
    if (this.cd <= 0) {
      this.cd = 0.45;
      const dmg = this.slots.reduce((s, t) => s + t * 8, 0);
      const f = this.foes.find(x => !x.dead);
      if (f && dmg > 0) {
        f.hp -= dmg;
        for (let i = 0; i < 4; i++) if (this.slots[i] > 0) {
          this.beams.push({ x1: 180 + i * 160, y1: 325, x2: f.x, y2: 190, col: this.slots[i] > 1 ? '#c084fc' : '#38bdf8', life: 0.14 });
        }
        this.fx.burst(f.x, 190, { count: 8, colors: ['#38bdf8', '#facc15'], speed: 95 });
        if (f.hp <= 0) {
          f.dead = true; this.kills++; this.gold += 45; this.sound?.collect?.();
          this.fx.burst(f.x, 190, { count: 20, colors: ['#ef4444', '#facc15'], speed: 160 });
        }
      }
    }
    for (const f of this.foes) {
      if (f.dead) continue;
      f.x += 48 * dt;
      if (f.x >= 880) { this.failGame('Enemy reached turret base!'); return; }
    }
    this.reportScore(this.kills * 250 + this.slots.reduce((a, b) => a + b * 60, 0));
    if (this.kills >= 4) this.finishStage(3);
  }
  draw(ctx) {
    drawNeonGrid(ctx, this.W, this.H, 110, 'rgba(168,85,247,0.2)', this.t * 20);
    // Enemy lane track
    drawBevelBlock(ctx, 40, 172, 860, 36, '#1e293b', '#0f172a', 8, '#334155');
    for (let i = 0; i < 4; i++) {
      const x = 180 + i * 160;
      drawBevelBlock(ctx, x - 34, 316, 68, 68, '#1e293b', '#0f172a', 10, '#475569');
      if (this.slots[i] > 0) {
        const tier = this.slots[i];
        drawBevelBlock(ctx, x - 20, 330, 40, 40, tier > 1 ? '#a855f7' : '#0284c7', tier > 1 ? '#6b21a8' : '#0369a1', 8, '#f8fafc');
        ctx.fillStyle = '#fff'; ctx.font = '800 15px Inter, sans-serif'; ctx.fillText(`T${tier}`, x - 11, 355);
      }
    }
    for (const b of this.beams) {
      ctx.strokeStyle = b.col; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
    }
    for (const f of this.foes) {
      if (f.dead) continue;
      drawOrb(ctx, f.x, 190, 16, '#fecaca', '#ef4444', '#7f1d1d');
      ctx.fillStyle = '#0f172a'; ctx.fillRect(f.x - 16, 160, 32, 5);
      ctx.fillStyle = '#ef4444'; ctx.fillRect(f.x - 15, 161, 30 * Math.max(0, f.hp / 55), 3);
    }
    drawGlassHud(ctx, this.W, 'TURRET MERGE BLITZ', [
      { label: 'KILLS', value: `${this.kills}/4`, color: '#22c55e' },
      { label: 'GOLD', value: `$${this.gold}`, color: '#facc15' }
    ], '1: BUY • SPACE: MERGE');
  }
}
export default TurretMergeBlitz;
