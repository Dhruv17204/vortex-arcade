import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class VialMixer extends BaseCanvas2DGame {
  getControls() {
    return '1/2/3/4: Select Source Vial then Target Vial • Sort Each Pure Hue • Z: Undo • H: Hint • P: Pause';
  }

  setupWorld() {
    this.time = 0;
    this.vials = [
      ['#ef4444', '#ef4444', '#38bdf8'],
      ['#38bdf8', '#38bdf8', '#ef4444'],
      ['#ef4444'],
      ['#38bdf8']
    ];
    this.cap = 4;
    this.selected = -1;
    this.history = [];
    this.msg = 'Sort liquids so each non-empty vial holds one pure color!';
  }

  selectVial(idx) {
    if (this.selected === -1) {
      if (this.vials[idx].length === 0) {
        this.msg = 'Invalid: Cannot pour from an empty vial!';
        return;
      }
      this.selected = idx;
      this.fx.ring(228 + idx * 160, 250, { color: '#facc15', maxRadius: 54 });
      this.msg = `Selected Vial ${idx + 1}. Choose target vial.`;
    } else {
      const from = this.vials[this.selected];
      const to = this.vials[idx];
      if (this.selected === idx || to.length >= this.cap || (to.length > 0 && to[to.length - 1] !== from[from.length - 1])) {
        this.msg = 'Invalid pour: Colors must match and target must have space!';
        this.selected = -1;
        this.fx.shake(4, 0.12);
        if (this.sound?.hit) this.sound.hit();
        return;
      }
      this.history.push(this.vials.map((v) => [...v]));
      const color = from[from.length - 1];
      while (from.length > 0 && from[from.length - 1] === color && to.length < this.cap) {
        to.push(from.pop());
      }
      this.fx.burst(228 + idx * 160, 145, { count: 16, colors: [color, '#fff'], speed: 150 });
      this.selected = -1;
      this.reportScore(this.score + 200);
      if (this.sound?.score) this.sound.score();

      const solved = this.vials.every((v) => v.length === 0 || (v.length === 4 && v.every((c) => c === v[0])));
      if (solved) {
        this.fx.burst(480, 240, { count: 32, colors: ['#ef4444', '#38bdf8', '#facc15', '#fff'], speed: 220 });
        this.reportScore(1200);
        this.finishStage(3);
      }
    }
  }

  update(dt) {
    this.time += dt;
    if (this.input.consumePress('Digit1')) this.selectVial(0);
    if (this.input.consumePress('Digit2')) this.selectVial(1);
    if (this.input.consumePress('Digit3')) this.selectVial(2);
    if (this.input.consumePress('Digit4')) this.selectVial(3);
    if (this.input.consumePress('KeyZ') && this.history.length > 0) {
      this.vials = this.history.pop();
      this.selected = -1;
    }
    if (this.input.consumePress('KeyH')) {
      this.msg = 'HINT: Pour 1->4, 2->3, 1->3, 2->4!';
    }
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    drawSky(ctx, w, h, '#090d16', '#0f172a', '#1e1b4b', { time: this.time, stars: 20 });

    drawBevelBlock(ctx, 130, 366, 700, 28, '#78350f', '#451a03', 8, '#d97706');

    this.vials.forEach((v, i) => {
      const x = 190 + i * 160;
      const y = 140 - (this.selected === i ? 16 : 0);
      drawBevelBlock(ctx, x, y, 76, 224, 'rgba(30,41,59,0.55)', 'rgba(15,23,42,0.8)', 16, this.selected === i ? '#facc15' : '#94a3b8');
      v.forEach((col, j) => {
        drawBevelBlock(ctx, x + 6, y + 218 - (j + 1) * 51, 64, 47, col, col === '#ef4444' ? '#991b1b' : '#0369a1', 8, 'rgba(255,255,255,0.35)');
      });
      ctx.fillStyle = '#FFF0DC'; ctx.font = '800 15px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`VIAL [${i + 1}]`, x + 38, 412);
    });

    ctx.textAlign = 'left';
    ctx.fillStyle = '#fde047'; ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText(this.msg, 30, 485);

    drawGlassHud(ctx, w, 'Vial Mixer Alchemy', [
      { text: `Score ${this.score}`, color: '#38bdf8' },
    ], '[1/2/3/4] Pour Pure Liquids • [Z] Undo');
  }
}

export default VialMixer;
