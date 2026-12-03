import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class ChromaWeaver extends BaseCanvas2DGame {
  getControls() {
    return '1/2/3: Pick Red/Blue/Yellow Silk Spool • Wrap 2 Spools to Weave Target Hue • Z: Undo • H: Hint • P: Pause';
  }

  setupWorld() {
    this.time = 0;
    this.spools = [
      { id: 'R', name: 'Crimson', color: '#ef4444', hi: '#fecaca', rim: '#7f1d1d' },
      { id: 'B', name: 'Cobalt', color: '#3b82f6', hi: '#bfdbfe', rim: '#1e3a8a' },
      { id: 'Y', name: 'Saffron', color: '#facc15', hi: '#fef08a', rim: '#a16207' }
    ];
    this.looms = [
      { pair: 'B+R', name: 'Royal Purple', color: '#a855f7', done: false },
      { pair: 'R+Y', name: 'Sunset Orange', color: '#f97316', done: false },
      { pair: 'B+Y', name: 'Emerald Green', color: '#22c55e', done: false }
    ];
    this.picked = [];
    this.wrapsLeft = 8;
    this.history = [];
    this.msg = 'Wrap 2 distinct silk threads to weave all 3 target hues!';
  }

  pickSpool(idx) {
    if (this.picked.includes(idx)) {
      this.msg = 'Invalid: Cannot blend a spool with itself!';
      this.fx.shake(4, 0.12);
      return;
    }
    this.picked.push(idx);
    const sx = 180 + idx * 160;
    this.fx.ring(sx, 220, { color: this.spools[idx].color, maxRadius: 62 });
    if (this.picked.length === 2) {
      const pair = [this.spools[this.picked[0]].id, this.spools[this.picked[1]].id].sort().join('+');
      const loom = this.looms.find((l) => l.pair === pair);
      this.wrapsLeft--;
      if (loom && !loom.done) {
        this.history.push(loom.pair);
        loom.done = true;
        this.msg = `Wove ${loom.name}!`;
        this.fx.burst(775, 160 + this.looms.indexOf(loom) * 85, { count: 22, colors: [loom.color, '#fff', '#facc15'], speed: 190 });
        this.fx.floatText(775, 130 + this.looms.indexOf(loom) * 85, `${loom.name.toUpperCase()}!`, loom.color, 16);
        this.reportScore(this.score + 400);
        if (this.sound?.score) this.sound.score();
      } else {
        this.msg = 'Loom already woven!';
        if (this.sound?.hit) this.sound.hit();
      }
      this.picked = [];
      if (this.looms.every((l) => l.done)) {
        this.finishStage(this.wrapsLeft >= 3 ? 3 : 2);
      } else if (this.wrapsLeft <= 0) {
        this.failGame();
      }
    }
  }

  update(dt) {
    this.time += dt;
    if (this.input.consumePress('Digit1')) this.pickSpool(0);
    if (this.input.consumePress('Digit2')) this.pickSpool(1);
    if (this.input.consumePress('Digit3')) this.pickSpool(2);
    if (this.input.consumePress('KeyZ') && this.history.length > 0) {
      const last = this.history.pop();
      const l = this.looms.find((x) => x.pair === last);
      if (l) { l.done = false; this.wrapsLeft++; this.reportScore(Math.max(0, this.score - 400)); }
    }
    if (this.input.consumePress('KeyH')) {
      const next = this.looms.find((l) => !l.done);
      this.msg = next ? `HINT: Weave ${next.pair} for ${next.name}` : 'All woven!';
    }
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    drawSky(ctx, w, h, '#27170d', '#1c1917', '#18181b', { time: this.time });

    // Artisanal Silk Workbench Frame
    drawBevelBlock(ctx, 85, 130, 500, 210, '#44403c55', '#29252488', 16, '#78350f');

    this.spools.forEach((s, i) => {
      const x = 180 + i * 160;
      if (this.picked.includes(i)) {
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(x, 220, 50, 0, Math.PI * 2); ctx.stroke();
      }
      drawOrb(ctx, x, 220, 38, s.hi, s.color, s.rim);
      ctx.fillStyle = '#FFF0DC'; ctx.font = '800 15px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`[${i + 1}] ${s.name}`, x, 286);
    });

    ctx.textAlign = 'left';
    this.looms.forEach((l, i) => {
      const y = 130 + i * 85;
      drawBevelBlock(ctx, 645, y, 255, 62, l.done ? l.color : '#292524', '#0f172a', 12, l.color);
      ctx.fillStyle = '#f8fafc'; ctx.font = '700 15px Inter, sans-serif';
      ctx.fillText(`${l.name} (${l.done ? 'WOVEN' : l.pair})`, 665, y + 36);
    });

    ctx.fillStyle = '#fde047'; ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText(this.msg, 35, 470);

    drawGlassHud(ctx, w, 'Chroma Weaver', [
      { text: `Wraps Left: ${this.wrapsLeft}`, color: '#facc15' },
      { text: `Woven ${this.looms.filter((l) => l.done).length}/3`, color: '#4ade80' },
    ], '[1/2/3] Spools • [Z] Undo • [H] Hint');
  }
}

export default ChromaWeaver;
