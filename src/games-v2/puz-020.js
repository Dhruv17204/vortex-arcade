import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class WordForgeAnagram extends BaseCanvas2DGame {
  getControls() {
    return 'Type Letters (S,T,A,L,E,N,D) • Enter/Space: Forge Word • Backspace: Erase • 1: Hint • P: Pause • R: Restart';
  }

  setupWorld() {
    this.time = 0;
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
      this.fx.shake(4, 0.14);
      if (this.sound?.hit) this.sound.hit();
      return false;
    }
    if (this.found.includes(w)) {
      this.msg = `Already forged "${w}"!`;
      return false;
    }
    this.found.push(w);
    const idx = this.targets.indexOf(w);
    this.fx.burst(660, 155 + idx * 74, { count: 22, colors: ['#4ade80', '#facc15', '#fff'], speed: 190 });
    this.fx.floatText(660, 130 + idx * 74, `${w}! +300`, '#4ade80', 18);
    this.reportScore(this.score + 300);
    if (this.sound?.score) this.sound.score();
    if (this.found.length >= this.targets.length) {
      this.finishStage(3);
    }
    return true;
  }

  update(dt) {
    this.time += dt;
    for (const ch of this.wheel) {
      if (this.input.consumePress(`Key${ch}`) && this.current.length < 6) {
        this.current += ch;
        const idx = this.wheel.indexOf(ch);
        const ang = (idx / 7) * Math.PI * 2 - Math.PI / 2;
        this.fx.burst(250 + Math.cos(ang) * 110, 260 + Math.sin(ang) * 110, { count: 6, colors: ['#fde047', '#fff'], speed: 90 });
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
    const w = this.W, h = this.H;
    drawSky(ctx, w, h, '#27170d', '#1c1917', '#18181b', { time: this.time });

    // Ornate Brass Wheel Backing Ring
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.35)'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(250, 260, 110, 0, Math.PI * 2); ctx.stroke();

    this.wheel.forEach((ch, i) => {
      const ang = (i / 7) * Math.PI * 2 - Math.PI / 2;
      const x = 250 + Math.cos(ang) * 110;
      const y = 260 + Math.sin(ang) * 110;
      const lit = this.current.includes(ch);
      drawOrb(ctx, x, y, 29, lit ? '#fef08a' : '#fed7aa', lit ? '#38bdf8' : '#d97706', '#78350f');
      ctx.fillStyle = lit ? '#0f172a' : '#fef3c7';
      ctx.font = '800 21px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(ch, x, y + 7);
    });

    // Forged Letter Tray
    drawBevelBlock(ctx, 130, 405, 240, 48, '#0f172a', '#1e293b', 12, '#38bdf8');
    ctx.fillStyle = '#38bdf8'; ctx.font = '800 26px Inter, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(this.current || '_', 250, 438);

    // Crossword Word Slots
    ctx.textAlign = 'left';
    this.targets.forEach((t, i) => {
      const y = 130 + i * 74;
      const isFound = this.found.includes(t);
      drawBevelBlock(ctx, 540, y, 260, 52, isFound ? '#22c55e' : '#292524', isFound ? '#15803d' : '#1c1917', 10, isFound ? '#bbf7d0' : '#d97706');
      ctx.fillStyle = '#f8fafc'; ctx.font = '800 20px Inter, sans-serif';
      ctx.fillText(isFound ? t : '_ '.repeat(t.length).trim(), 568, y + 33);
    });

    ctx.fillStyle = '#fde047'; ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText(this.msg, 30, 505);

    drawGlassHud(ctx, w, 'Word Forge Anagram', [
      { text: `Forged ${this.found.length}/${this.targets.length}`, color: '#4ade80' },
    ], 'Type Letters • [ENTER/SPACE] Forge Word • [1] Hint');
  }
}

export default WordForgeAnagram;
