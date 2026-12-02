import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class ZooKeeperFeeding extends BaseCanvas2DGame {
  getControls() {
    return '1: Feed Lions • 2: Feed Penguins • 3: Feed Giraffes • Keep All Enclosures Fed • P: Pause';
  }
  setupWorld() {
    this.hunger = [55, 65, 50]; this.feeds = 0; this.elapsed = 0;
  }
  feed(idx) {
    this.hunger[idx] = Math.min(100, this.hunger[idx] + 35);
    this.feeds++; this.sound?.collect?.();
  }
  update(dt) {
    if (this.input.consumePress('Digit1')) this.feed(0);
    if (this.input.consumePress('Digit2')) this.feed(1);
    if (this.input.consumePress('Digit3')) this.feed(2);
    this.elapsed += dt;
    for (let i = 0; i < 3; i++) {
      this.hunger[i] -= (4.2 + i * 0.6) * dt;
      if (this.hunger[i] <= 0) { this.failGame('An animal habitat went unfed!'); return; }
    }
    this.reportScore(this.feeds * 100 + Math.round(this.elapsed * 20));
    if (this.feeds >= 6) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#064e3b'; ctx.fillRect(0, 0, this.W, this.H);
    const names = ['1: LIONS', '2: PENGUINS', '3: GIRAFFES'];
    for (let i = 0; i < 3; i++) {
      const x = 130 + i * 260;
      ctx.fillStyle = '#065f46'; ctx.fillRect(x, 190, 180, 180);
      ctx.fillStyle = this.hunger[i] > 40 ? '#22c55e' : '#ef4444';
      ctx.fillRect(x + 20, 320, 140 * (this.hunger[i] / 100), 22);
      ctx.fillStyle = '#f8fafc'; ctx.font = '800 16px Inter, sans-serif';
      ctx.fillText(names[i], x + 36, 240);
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`ZOO KEEPER FEEDING • FEEDS: ${this.feeds}/6 • 1/2/3 TO FEED HABITAT`, 20, 30);
  }
}
export default ZooKeeperFeeding;
