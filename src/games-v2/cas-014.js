import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class PianoKeysRush extends BaseCanvas2DGame {
  getControls() {
    return '1/2/3/4 or A/S/D/F: Tap Falling Black Tiles in the Hit Zone • P: Pause';
  }
  setupWorld() {
    this.tiles = [0, 1, 2, 3, 0, 1].map((lane, i) => ({ lane, y: 120 - i * 110, hit: false }));
    this.hits = 0; this.t = 0;
  }
  tap(lane) {
    const t = this.tiles.find(x => !x.hit && x.lane === lane);
    if (t) {
      t.hit = true; this.hits++; this.sound?.collect?.();
      this.fx.burst(310 + lane * 115, t.y + 45, { count: 18, colors: ['#38bdf8', '#facc15', '#ffffff'], speed: 150 });
      this.fx.ring(310 + lane * 115, 440, { color: '#22c55e', maxRadius: 48, life: 0.3 });
    }
  }
  update(dt) {
    this.t += dt;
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
    drawNeonGrid(ctx, this.W, this.H, 92, 'rgba(168,85,247,0.18)', this.t * 20);
    const keys = ['1 / A', '2 / S', '3 / D', '4 / F'];
    for (let i = 0; i < 4; i++) {
      drawBevelBlock(ctx, 258 + i * 115, 50, 102, this.H - 60, '#1e293b', '#0f172a', 10, '#334155');
      drawBevelBlock(ctx, 266 + i * 115, 430, 86, 44, '#334155', '#1e293b', 8, '#38bdf8');
      ctx.fillStyle = '#bae6fd'; ctx.font = '800 12px Inter, sans-serif'; ctx.fillText(keys[i], 292 + i * 115, 457);
    }
    for (const t of this.tiles) {
      if (t.hit) continue;
      drawBevelBlock(ctx, 268 + t.lane * 115, t.y, 84, 90, '#38bdf8', '#0284c7', 10, '#e0f2fe');
    }
    drawGlassHud(ctx, this.W, 'PIANO KEYS RUSH', [
      { label: 'TAPPED', value: `${this.hits}/6`, color: '#38bdf8' }
    ], '1/2/3/4 OR A/S/D/F');
  }
}
export default PianoKeysRush;
