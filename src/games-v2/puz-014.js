import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class VialMixer extends BaseCanvas2DGame {
  getControls() {
    return '1/2/3/4: Select Source Vial then Target Vial • Sort Each Pure Hue • Z: Undo • H: Hint • P: Pause';
  }

  setupWorld() {
    // 4 vials, cap 4; solvable in 3 pours: 1->3, 2->1, 2->3? Wait:
    // V0: ['R','R','B','B'], V1: ['B','B','R','R'], V2: [], V3: [] ->
    // 0->2 (B,B), 1->3 (R,R), 0->1 (R,R) -> V1=['B','B']? Wait: V0=['R','R'], V1=['B','B'] after 0->2, 1->3!
    // Actually: V0: ['R','R','B'], V1: ['B','B','R'], V2: ['R'], V3: ['B'] (cap 4):
    // 1->2 (R), 0->3 (B), 0->2 (R,R -> V2 has 4 R!), 1->3 (B,B -> V3 has 3 B, wait 1+2=3, let's make V3=['B','B']!)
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
      this.msg = `Selected Vial ${idx + 1}. Choose target vial.`;
    } else {
      const from = this.vials[this.selected];
      const to = this.vials[idx];
      if (this.selected === idx || to.length >= this.cap || (to.length > 0 && to[to.length - 1] !== from[from.length - 1])) {
        this.msg = 'Invalid pour: Colors must match and target must have space!';
        this.selected = -1;
        if (this.sound?.hit) this.sound.hit();
        return;
      }
      this.history.push(this.vials.map((v) => [...v]));
      const color = from[from.length - 1];
      while (from.length > 0 && from[from.length - 1] === color && to.length < this.cap) {
        to.push(from.pop());
      }
      this.selected = -1;
      this.reportScore(this.score + 200);
      if (this.sound?.score) this.sound.score();

      const solved = this.vials.every((v) => v.length === 0 || (v.length === 4 && v.every((c) => c === v[0])));
      if (solved) {
        this.reportScore(1200);
        this.finishStage(3);
      }
    }
  }

  update(_dt) {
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
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, this.W, this.H);

    this.vials.forEach((v, i) => {
      const x = 190 + i * 160;
      const y = 140;
      ctx.strokeStyle = this.selected === i ? '#facc15' : '#94a3b8';
      ctx.lineWidth = 4;
      ctx.strokeRect(x, y, 76, 220);
      v.forEach((col, j) => {
        ctx.fillStyle = col;
        ctx.fillRect(x + 4, y + 220 - (j + 1) * 52, 68, 48);
      });
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 15px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`[${i + 1}]`, x + 38, y + 250);
    });

    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText('VIAL MIXER', 30, 38);
    ctx.fillStyle = '#fde047';
    ctx.fillText(this.msg, 30, 485);
  }
}

export default VialMixer;
