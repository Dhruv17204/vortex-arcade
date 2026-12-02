import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class PianoKeysRush extends BaseCanvas2DGame {
  getControls() {
    return '1/2/3/4 or A/S/D/F: Tap Falling Black Tiles in the Hit Zone • P: Pause';
  }
  setupWorld() {
    this.tiles = [0, 1, 2, 3, 0, 1].map((lane, i) => ({ lane, y: 120 - i * 110, hit: false }));
    this.hits = 0;
  }
  tap(lane) {
    const t = this.tiles.find(x => !x.hit && x.lane === lane);
    if (t) { t.hit = true; this.hits++; this.sound?.collect?.(); }
  }
  update(dt) {
    if (this.input.consumePress('Digit1') || this.input.consumePress('KeyA')) this.tap(0);
    if (this.input.consumePress('Digit2') || this.input.consumePress('KeyS')) this.tap(1);
    if (this.input.consumePress('Digit3') || this.input.consumePress('KeyD')) this.tap(2);
    if (this.input.consumePress('Digit4') || this.input.consumePress('KeyF')) this.tap(3);
    for (const t of this.tiles) {
      if (t.hit) continue;
      t.y += 145 * dt;
      if (t.y > this.H) t.y = -40;
    }
    this.reportScore(this.hits * 180);
    if (this.hits >= 6) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, this.W, this.H);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = '#1e293b'; ctx.fillRect(260 + i * 115, 0, 100, this.H);
    }
    for (const t of this.tiles) {
      if (t.hit) continue;
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(268 + t.lane * 115, t.y, 84, 90);
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`PIANO KEYS RUSH • TAPPED: ${this.hits}/6 • 1/2/3/4 or A/S/D/F`, 20, 30);
  }
}
export default PianoKeysRush;
