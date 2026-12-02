import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class TrenchLine1918 extends BaseCanvas2DGame {
  getControls() {
    return '1: Deploy Rifle Squad • Space: Artillery Barrage • Capture Enemy Trench • P: Pause';
  }
  setupWorld() {
    this.squads = []; this.supply = 100; this.artCd = 0;
    this.foes = [{ x: 640, hp: 30 }, { x: 740, hp: 30 }, { x: 820, hp: 40 }];
    this.kills = 0;
  }
  update(dt) {
    this.supply = Math.min(100, this.supply + 15 * dt);
    if (this.artCd > 0) this.artCd -= dt;
    if (this.input.consumePress('Digit1') && this.supply >= 30) {
      this.supply -= 30; this.squads.push({ x: 140 }); this.sound?.click?.();
    }
    if (this.input.consumePress('Space') && this.artCd <= 0) {
      this.artCd = 1.5;
      const f = this.foes.find(x => x.hp > 0);
      if (f) { f.hp -= 35; this.sound?.score?.(); if (f.hp <= 0) { this.kills++; this.sound?.collect?.(); } }
    }
    for (const s of this.squads) {
      s.x += 120 * dt;
      const f = this.foes.find(x => x.hp > 0 && Math.abs(x.x - s.x) < 28);
      if (f) { f.hp -= 30; s.x = 9999; if (f.hp <= 0) { this.kills++; this.sound?.collect?.(); } }
    }
    this.reportScore(this.kills * 300);
    if (this.kills >= 3) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#1c1917'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#44403c'; ctx.fillRect(0, 320, this.W, 220);
    for (const s of this.squads) if (s.x < 960) { ctx.fillStyle = '#38bdf8'; ctx.fillRect(s.x - 10, 290, 20, 30); }
    for (const f of this.foes) if (f.hp > 0) { ctx.fillStyle = '#ef4444'; ctx.fillRect(f.x - 12, 286, 24, 34); }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`TRENCH LINE 1918 • CLEARED: ${this.kills}/3 • SUPPLY: ${Math.round(this.supply)} • 1: SQUAD • SPACE: ARTILLERY`, 20, 30);
  }
}
export default TrenchLine1918;
