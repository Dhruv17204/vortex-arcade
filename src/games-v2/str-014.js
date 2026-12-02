import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class TurretMergeBlitz extends BaseCanvas2DGame {
  getControls() {
    return '1: Buy Tier-1 Turret • Space: Merge Two Matching Turrets • Defend Against 4 Waves • P: Pause';
  }
  setupWorld() {
    this.slots = [1, 1, 0, 0]; // tier levels
    this.gold = 120; this.kills = 0; this.cd = 0;
    this.foes = [{ x: 100, hp: 35, dead: false }, { x: 220, hp: 35, dead: false }, { x: 340, hp: 45, dead: false }, { x: 460, hp: 55, dead: false }];
  }
  update(dt) {
    if (this.input.consumePress('Digit1') && this.gold >= 40) {
      const idx = this.slots.indexOf(0);
      if (idx !== -1) { this.gold -= 40; this.slots[idx] = 1; this.sound?.click?.(); }
    }
    if (this.input.consumePress('Space')) {
      for (let i = 0; i < 4; i++) {
        if (this.slots[i] > 0) {
          const j = this.slots.findIndex((v, k) => k !== i && v === this.slots[i]);
          if (j !== -1) { this.slots[i]++; this.slots[j] = 0; this.sound?.collect?.(); break; }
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
        if (f.hp <= 0) { f.dead = true; this.kills++; this.gold += 45; this.sound?.collect?.(); }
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
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, this.W, this.H);
    for (let i = 0; i < 4; i++) {
      const x = 180 + i * 160;
      ctx.fillStyle = '#1e293b'; ctx.fillRect(x - 30, 320, 60, 60);
      if (this.slots[i] > 0) {
        ctx.fillStyle = this.slots[i] > 1 ? '#a855f7' : '#38bdf8';
        ctx.fillRect(x - 18, 332, 36, 36);
        ctx.fillStyle = '#fff'; ctx.font = '800 14px Inter, sans-serif'; ctx.fillText(`T${this.slots[i]}`, x - 10, 355);
      }
    }
    for (const f of this.foes) {
      if (f.dead) continue;
      ctx.fillStyle = '#ef4444'; ctx.fillRect(f.x - 14, 180, 28, 28);
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`TURRET MERGE BLITZ • KILLS: ${this.kills}/4 • GOLD: $${this.gold} • 1: BUY • SPACE: MERGE`, 20, 30);
  }
}
export default TurretMergeBlitz;
