import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class FirewatchDispatch extends BaseCanvas2DGame {
  getControls() {
    return '1/2/3: Dispatch Water Bomber to Sector 1/2/3 • Space: Backburn Firebreak • Save the Forest • P: Pause';
  }
  setupWorld() {
    this.fires = [45, 70, 30]; this.extinguished = 0; this.forestHp = 100;
  }
  drop(sec) {
    if (this.fires[sec] > 0) {
      this.fires[sec] = Math.max(0, this.fires[sec] - 45);
      if (this.fires[sec] === 0) { this.extinguished++; this.sound?.collect?.(); }
      else this.sound?.click?.();
    }
  }
  update(dt) {
    if (this.input.consumePress('Digit1')) this.drop(0);
    if (this.input.consumePress('Digit2')) this.drop(1);
    if (this.input.consumePress('Digit3')) this.drop(2);
    if (this.input.consumePress('Space')) {
      for (let i = 0; i < 3; i++) this.fires[i] = Math.max(0, this.fires[i] - 15);
      this.sound?.score?.();
    }
    let active = 0;
    for (let i = 0; i < 3; i++) {
      if (this.fires[i] > 0) { this.fires[i] = Math.min(100, this.fires[i] + 5.5 * dt); active++; }
    }
    this.forestHp -= active * 2.2 * dt;
    this.reportScore(this.extinguished * 200 + Math.round(this.forestHp * 3));
    if (this.forestHp <= 0) { this.failGame('Forest overwhelmed by wildfire!'); return; }
    if (active === 0) this.finishStage(this.forestHp >= 75 ? 3 : 2);
  }
  draw(ctx) {
    ctx.fillStyle = '#052e16'; ctx.fillRect(0, 0, this.W, this.H);
    for (let i = 0; i < 3; i++) {
      const x = 140 + i * 260;
      ctx.fillStyle = '#14532d'; ctx.fillRect(x, 190, 180, 190);
      ctx.fillStyle = '#ef4444';
      const h = (this.fires[i] / 100) * 150;
      ctx.fillRect(x + 30, 360 - h, 120, h);
      ctx.fillStyle = '#f8fafc'; ctx.font = '800 16px Inter, sans-serif';
      ctx.fillText(`SECTOR ${i + 1}: ${Math.round(this.fires[i])}%`, x + 32, 225);
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`FIREWATCH DISPATCH • FOREST HP: ${Math.round(this.forestHp)}% • 1/2/3: WATER DROP • SPACE: FIREBREAK`, 20, 30);
  }
}
export default FirewatchDispatch;
