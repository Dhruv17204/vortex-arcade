import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class WordForgeAnagram extends BaseCanvas2DGame {
  getControls() {
    return 'Type Letters (S,T,A,L,E,N,D) • Enter/Space: Forge Word • Backspace: Erase • 1: Hint • P: Pause • R: Restart';
  }

  setupWorld() {
    this.wheel = ['S', 'T', 'A', 'L', 'E', 'N', 'D'];
    this.targets = ['STAND', 'LATE', 'LAND', 'DEAL'];
    this.found = [];
    this.current = '';
    this.msg = 'Forge 4 words from the brass wheel: S T A L E N D';
  }

  submitWord() {
    const w = this.current.toUpperCase();
    this.current = '';
    if (!this.targets.includes(w)) {
      this.msg = `Invalid word "${w}" — not in target crossword slots!`;
      if (this.sound?.hit) this.sound.hit();
      return false;
    }
    if (this.found.includes(w)) {
      this.msg = `Already forged "${w}"!`;
      return false;
    }
    this.found.push(w);
    this.reportScore(this.score + 300);
    if (this.sound?.score) this.sound.score();
    if (this.found.length >= this.targets.length) {
      this.finishStage(3);
    }
    return true;
  }

  update(_dt) {
    for (const ch of this.wheel) {
      if (this.input.consumePress(`Key${ch}`) && this.current.length < 6) {
        this.current += ch;
      }
    }
    if (this.input.consumePress('Backspace')) {
      this.current = this.current.slice(0, -1);
    }
    if (this.input.consumePress('Enter') || this.input.consumePress('Space')) {
      this.submitWord();
    }
    if (this.input.consumePress('Digit1')) {
      const next = this.targets.find((t) => !this.found.includes(t));
      this.msg = next ? `HINT: Try forging "${next}"` : 'All forged!';
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(0, 0, this.W, this.H);

    // 7-letter wheel
    this.wheel.forEach((ch, i) => {
      const ang = (i / 7) * Math.PI * 2 - Math.PI / 2;
      const x = 250 + Math.cos(ang) * 110;
      const y = 270 + Math.sin(ang) * 110;
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.arc(x, y, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef3c7';
      ctx.font = '800 20px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ch, x, y + 7);
    });

    // Current word
    ctx.fillStyle = '#38bdf8';
    ctx.font = '800 28px Inter, sans-serif';
    ctx.fillText(this.current || '_', 250, 440);

    // Crossword slots
    ctx.textAlign = 'left';
    this.targets.forEach((t, i) => {
      const y = 130 + i * 74;
      const isFound = this.found.includes(t);
      ctx.fillStyle = isFound ? '#22c55e' : '#292524';
      ctx.fillRect(540, y, 240, 50);
      ctx.strokeStyle = '#d97706';
      ctx.strokeRect(540, y, 240, 50);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 20px Inter, sans-serif';
      ctx.fillText(isFound ? t : '_ '.repeat(t.length).trim(), 565, y + 32);
    });

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText(`WORD FORGE • FORGED: ${this.found.length}/${this.targets.length} • 1: HINT`, 30, 38);
    ctx.fillStyle = '#fde047';
    ctx.fillText(this.msg, 30, 505);
  }
}

export default WordForgeAnagram;
