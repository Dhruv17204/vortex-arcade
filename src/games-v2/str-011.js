import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class AntColonyWars extends BaseCanvas2DGame {
  getControls() {
    return '1: Spawn Worker Ant • 2: Spawn Soldier Ant • Space: Pheromone Surge • Raid Rival Anthill • P: Pause';
  }
  setupWorld() {
    this.food = 120; this.ants = []; this.rivalHp = 100; this.surge = 0;
  }
  update(dt) {
    this.food = Math.min(200, this.food + 16 * dt);
    if (this.surge > 0) this.surge -= dt;
    if (this.input.consumePress('Digit1') && this.food >= 20) { this.food -= 20; this.ants.push({ x: 140, soldier: false }); this.sound?.click?.(); }
    if (this.input.consumePress('Digit2') && this.food >= 35) { this.food -= 35; this.ants.push({ x: 140, soldier: true }); this.sound?.score?.(); }
    if (this.input.consumePress('Space')) { this.surge = 3; this.sound?.collect?.(); }
    for (const a of this.ants) {
      if (a.x > 900) continue;
      a.x += (this.surge > 0 ? 170 : 110) * dt;
      if (a.x >= 780) {
        a.x = 999;
        this.rivalHp = Math.max(0, this.rivalHp - (a.soldier ? 25 : 12));
        this.sound?.collect?.();
      }
    }
    this.reportScore((100 - this.rivalHp) * 10);
    if (this.rivalHp <= 0) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#1c1917'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(120, 300, 36, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(800, 300, 40, 0, Math.PI * 2); ctx.fill();
    for (const a of this.ants) {
      if (a.x > 900) continue;
      ctx.fillStyle = a.soldier ? '#facc15' : '#4ade80';
      ctx.fillRect(a.x - 8, 292, 16, 16);
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`ANT COLONY WARS • RIVAL HILL: ${this.rivalHp}% • FOOD: ${Math.round(this.food)} • 1: WORKER • 2: SOLDIER • SPACE: SURGE`, 20, 30);
  }
}
export default AntColonyWars;
