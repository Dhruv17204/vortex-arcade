import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class FrostholdSiege extends BaseCanvas2DGame {
  getControls() {
    return 'Space: Fire Ballista • E: Pour Boiling Oil at Gate • Hold Frosthold Gate • P: Pause';
  }
  setupWorld() {
    this.gateHp = 100; this.kills = 0; this.oilCd = 0;
    this.raiders = [
      { x: 100, hp: 30, dead: false },
      { x: 220, hp: 30, dead: false },
      { x: 340, hp: 30, dead: false },
      { x: 460, hp: 30, dead: false }
    ];
  }
  update(dt) {
    if (this.oilCd > 0) this.oilCd -= dt;
    if (this.input.consumePress('Space')) {
      const r = this.raiders.find(x => !x.dead);
      if (r) { r.hp -= 15; this.sound?.score?.(); if (r.hp <= 0) { r.dead = true; this.kills++; this.sound?.collect?.(); } }
    }
    if (this.input.consumePress('KeyE') && this.oilCd <= 0) {
      this.oilCd = 2.0;
      for (const r of this.raiders) if (!r.dead && r.x > 620) { r.hp -= 30; if (r.hp <= 0) { r.dead = true; this.kills++; } }
      this.sound?.collect?.();
    }
    for (const r of this.raiders) {
      if (r.dead) continue;
      r.x += 55 * dt;
      if (r.x >= 760) {
        r.dead = true; this.gateHp -= 25; this.sound?.hit?.();
        if (this.gateHp <= 0) { this.failGame('Frosthold Gate breached!'); return; }
      }
    }
    this.reportScore(this.kills * 200 + this.gateHp * 2);
    if (this.raiders.every(r => r.dead)) this.finishStage(this.gateHp >= 75 ? 3 : 2);
  }
  draw(ctx) {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#64748b'; ctx.fillRect(760, 140, 44, 280);
    for (const r of this.raiders) {
      if (r.dead) continue;
      ctx.fillStyle = '#ef4444'; ctx.fillRect(r.x - 14, 260, 28, 38);
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`FROSTHOLD SIEGE • GATE HP: ${this.gateHp}% • KILLS: ${this.kills}/4 • SPACE: BALLISTA • E: OIL`, 20, 30);
  }
}
export default FrostholdSiege;
