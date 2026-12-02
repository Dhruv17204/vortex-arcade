import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class BotanicaAlchemix extends BaseCanvas2DGame {
  getControls() {
    return 'Click / 1-3 Keys: Cross-Breed Two Flora • E: Distill Elixir • Z: Undo • H: Hint • P: Pause';
  }

  setupWorld() {
    this.flora = [
      { id: 'R', name: 'Crimson Rose', color: '#ef4444', x: 200, y: 210 },
      { id: 'B', name: 'Azure Lotus', color: '#38bdf8', x: 350, y: 210 },
      { id: 'G', name: 'Solar Fern', color: '#facc15', x: 500, y: 210 }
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
      return;
    }
    this.selected.push(idx);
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

  update(_dt) {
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
    ctx.fillStyle = '#062c24';
    ctx.fillRect(0, 0, this.W, this.H);

    // Flora pots
    this.flora.forEach((f, i) => {
      const isSel = this.selected.includes(i);
      ctx.fillStyle = isSel ? '#f8fafc' : '#134e4a';
      ctx.beginPath();
      ctx.arc(f.x, f.y, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(f.x, f.y, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`[${i + 1}] ${f.name}`, f.x, f.y + 68);
    });

    // Target elixirs
    ctx.textAlign = 'left';
    this.recipes.forEach((r, i) => {
      const y = 140 + i * 80;
      ctx.fillStyle = r.done ? r.color : '#1e293b';
      ctx.fillRect(650, y, 240, 56);
      ctx.strokeStyle = r.color;
      ctx.strokeRect(650, y, 240, 56);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 15px Inter, sans-serif';
      ctx.fillText(`${r.result} (${r.done ? 'DONE' : r.pair})`, 666, y + 34);
    });

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText(`BOTANICA ALCHEMIX • ATTEMPTS LEFT: ${this.attemptsLeft}`, 30, 38);
    ctx.fillStyle = '#fde047';
    ctx.fillText(this.statusMsg, 30, 460);
  }
}

export default BotanicaAlchemix;
