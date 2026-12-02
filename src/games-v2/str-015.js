import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class TowerRush60s extends BaseCanvas2DGame {
  getControls() {
    return '1: Fast Runner • 2: Heavy Knight • Space: Warcry Speedup • Destroy Rival Tower in 60s • P: Pause';
  }
  setupWorld() {
    this.elixir = 100; this.units = []; this.towerHp = 100; this.timer = 60;
  }
  update(dt) {
    this.timer -= dt;
    this.elixir = Math.min(100, this.elixir + 20 * dt);
    if (this.input.consumePress('Digit1') && this.elixir >= 25) { this.elixir -= 25; this.units.push({ x: 140, spd: 160, dmg: 18 }); this.sound?.click?.(); }
    if (this.input.consumePress('Digit2') && this.elixir >= 40) { this.elixir -= 40; this.units.push({ x: 140, spd: 105, dmg: 35 }); this.sound?.score?.(); }
    if (this.input.consumePress('Space')) {
      for (const u of this.units) u.spd += 50;
      this.sound?.score?.();
    }
    for (const u of this.units) {
      if (u.x > 900) continue;
      u.x += u.spd * dt;
      if (u.x >= 790) {
        u.x = 999; this.towerHp = Math.max(0, this.towerHp - u.dmg); this.sound?.collect?.();
      }
    }
    this.reportScore((100 - this.towerHp) * 12);
    if (this.timer <= 0) { this.failGame('60 seconds expired!'); return; }
    if (this.towerHp <= 0) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#ef4444'; ctx.fillRect(790, 210, 50, 140);
    for (const u of this.units) {
      if (u.x > 900) continue;
      ctx.fillStyle = u.dmg > 20 ? '#facc15' : '#38bdf8';
      ctx.fillRect(u.x - 10, 285, 20, 28);
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`TOWER RUSH: 60S • RIVAL HP: ${this.towerHp}% • ELIXIR: ${Math.round(this.elixir)} • TIME: ${Math.ceil(this.timer)}S`, 20, 30);
  }
}
export default TowerRush60s;
