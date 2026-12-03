import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class BotanicaAlchemix extends BaseCanvas2DGame {
  getControls() {
    return 'Click / 1-3 Keys: Cross-Breed Two Flora • E: Distill Elixir • Z: Undo • H: Hint • P: Pause';
  }

  setupWorld() {
    this.time = 0;
    this.flora = [
      { id: 'R', name: 'Crimson Rose', color: '#ef4444', hi: '#fecaca', rim: '#7f1d1d', x: 200, y: 220 },
      { id: 'B', name: 'Azure Lotus', color: '#38bdf8', hi: '#bae6fd', rim: '#0369a1', x: 350, y: 220 },
      { id: 'G', name: 'Solar Fern', color: '#facc15', hi: '#fef08a', rim: '#a16207', x: 500, y: 220 }
    ];
    this.recipes = [
      { pair: 'B+R', result: 'Violet Orchid', color: '#a855f7', done: false },
      { pair: 'G+R', result: 'Ember Lily', color: '#f97316', done: false },
      { pair: 'B+G', result: 'Crystal Mint', color: '#4ade80', done: false }
    ];
    this.selected = [];
    this.attemptsLeft = 8;
    this.statusMsg = 'Select 2 distinct flora to cross-breed!';
    this.history = [];
  }

  pickFlora(idx) {
    if (idx < 0 || idx >= this.flora.length) return;
    if (this.selected.includes(idx)) {
      this.statusMsg = 'Invalid: Pick two DIFFERENT flora species!';
      this.fx.shake(4, 0.12);
      return;
    }
    this.selected.push(idx);
    const fl = this.flora[idx];
    this.fx.ring(fl.x, fl.y, { color: fl.color, maxRadius: 56 });
    if (this.selected.length === 2) {
      const a = this.flora[this.selected[0]].id;
      const b = this.flora[this.selected[1]].id;
      const key = [a, b].sort().join('+');
      const rec = this.recipes.find((r) => r.pair === key);
      this.attemptsLeft--;
      if (rec && !rec.done) {
        this.history.push(rec.pair);
        rec.done = true;
        this.statusMsg = `Synthesized ${rec.result}!`;
        this.fx.burst(770, 168 + this.recipes.indexOf(rec) * 84, { count: 22, colors: [rec.color, '#fef08a', '#fff'], speed: 190 });
        this.fx.floatText(350, 145, `${rec.result.toUpperCase()}! +400`, rec.color, 18);
        this.reportScore(this.score + 400);
        if (this.sound?.score) this.sound.score();
      } else {
        this.statusMsg = 'Already distilled or inert mix!';
        if (this.sound?.hit) this.sound.hit();
      }
      this.selected = [];

      if (this.recipes.every((r) => r.done)) {
        this.finishStage(this.attemptsLeft >= 3 ? 3 : 2);
      } else if (this.attemptsLeft <= 0) {
        this.failGame();
      }
    }
  }

  update(dt) {
    this.time += dt;
    if (this.input.consumePress('Digit1')) this.pickFlora(0);
    if (this.input.consumePress('Digit2')) this.pickFlora(1);
    if (this.input.consumePress('Digit3')) this.pickFlora(2);
    if (this.input.consumePress('KeyZ') && this.history.length > 0) {
      const last = this.history.pop();
      const rec = this.recipes.find((r) => r.pair === last);
      if (rec) {
        rec.done = false;
        this.attemptsLeft++;
        this.reportScore(Math.max(0, this.score - 400));
        this.statusMsg = `Undid ${rec.result}.`;
      }
    }
    if (this.input.consumePress('KeyH')) {
      const next = this.recipes.find((r) => !r.done);
      this.statusMsg = next ? `HINT: Combine ${next.pair} -> ${next.result}` : 'All complete!';
    }
    if (this.input.pointer.down) {
      this.input.pointer.down = false;
      const px = this.input.pointer.x;
      const py = this.input.pointer.y;
      this.flora.forEach((f, i) => {
        if (Math.hypot(px - f.x, py - f.y) < 48) this.pickFlora(i);
      });
    }
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    drawSky(ctx, w, h, '#042f2e', '#064e3b', '#022c22', { time: this.time, stars: 16 });

    // Ornate Greenhouse Arch Frames & Lab Workbench
    ctx.strokeStyle = 'rgba(167, 243, 208, 0.14)'; ctx.lineWidth = 3;
    for (let ax = 120; ax <= 580; ax += 230) {
      ctx.beginPath(); ctx.arc(ax, 190, 95, Math.PI, 0); ctx.stroke();
    }
    drawBevelBlock(ctx, 70, 290, 520, 82, '#78350f', '#451a03', 10, '#d97706');

    // Alchemical Flora Terrarium Pots
    this.flora.forEach((f, i) => {
      const isSel = this.selected.includes(i);
      if (isSel) {
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(f.x, f.y, 48, 0, Math.PI * 2); ctx.stroke();
      }
      drawBevelBlock(ctx, f.x - 36, f.y + 18, 72, 48, '#0f766e', '#115e59', 8, '#5eead4');
      drawOrb(ctx, f.x, f.y - 4 + Math.sin(this.time * 3 + i) * 3, 30, f.hi, f.color, f.rim);
      ctx.fillStyle = '#FFF0DC'; ctx.font = '800 14px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`[${i + 1}] ${f.name}`, f.x, f.y + 88);
    });

    // Target Elixir Receptacles
    ctx.textAlign = 'left';
    this.recipes.forEach((r, i) => {
      const y = 135 + i * 84;
      drawBevelBlock(ctx, 640, y, 260, 62, r.done ? r.color : '#1e293b', '#0f172a', 12, r.color);
      ctx.fillStyle = '#f8fafc'; ctx.font = '700 15px Inter, sans-serif';
      ctx.fillText(`${r.result} (${r.done ? 'DONE' : r.pair})`, 660, y + 36);
    });

    ctx.fillStyle = '#fde047'; ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText(this.statusMsg, 70, 445);

    drawGlassHud(ctx, w, 'Botanica Alchemix', [
      { text: `Attempts Left: ${this.attemptsLeft}`, color: '#4ade80' },
      { text: `Elixirs ${this.recipes.filter((x) => x.done).length}/3`, color: '#a855f7' },
    ], '[1-3 / Click] Breed Flora • [Z] Undo • [H] Hint');
  }
}

export default BotanicaAlchemix;
