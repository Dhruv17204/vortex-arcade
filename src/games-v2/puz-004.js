import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class SignalGridQuantumHub extends BaseCanvas2DGame {
  getControls() {
    return '1/2/3: Toggle Input Switches • E: Toggle Phase Delay • Space: Lock Circuit • Z: Undo • H: Hint • P: Pause';
  }

  setupWorld() {
    this.time = 0;
    this.switches = [0, 0, 0];
    this.phase = 0;
    this.attempts = 6;
    this.history = [];
    this.msg = 'Power both Quantum Outputs (OUT A = 1, OUT B = 1)';
  }

  computeOutputs() {
    const [a, b, c] = this.switches;
    const xorAB = a ^ b;
    const notB = b ? 0 : 1;
    const outA = xorAB & notB & this.phase;
    const outB = (a & c) & (b ? 0 : 1);
    return { outA, outB };
  }

  toggleSwitch(idx) {
    this.history.push({ sw: [...this.switches], ph: this.phase });
    this.switches[idx] = this.switches[idx] ? 0 : 1;
    this.fx.burst(160, 158 + idx * 110, { count: 10, colors: [this.switches[idx] ? '#4ade80' : '#ef4444', '#38bdf8'], speed: 120 });
    if (this.sound?.click) this.sound.click();
  }

  lockCircuit() {
    const { outA, outB } = this.computeOutputs();
    if (outA === 1 && outB === 1) {
      this.fx.burst(780, 240, { count: 32, colors: ['#38bdf8', '#4ade80', '#facc15', '#fff'], speed: 220 });
      this.reportScore(1000 + this.attempts * 100);
      this.finishStage(this.attempts >= 4 ? 3 : 2);
    } else {
      this.attempts--;
      this.msg = `Invalid Signal (OUT_A=${outA}, OUT_B=${outB})! Attempts left: ${this.attempts}`;
      this.fx.shake(5, 0.16);
      if (this.sound?.hit) this.sound.hit();
      if (this.attempts <= 0) this.failGame();
    }
  }

  update(dt) {
    this.time += dt;
    if (this.input.consumePress('Digit1')) this.toggleSwitch(0);
    if (this.input.consumePress('Digit2')) this.toggleSwitch(1);
    if (this.input.consumePress('Digit3')) this.toggleSwitch(2);
    if (this.input.consumePress('KeyE')) {
      this.history.push({ sw: [...this.switches], ph: this.phase });
      this.phase = this.phase ? 0 : 1;
      this.fx.ring(465, 252, { color: '#a855f7', maxRadius: 56 });
      if (this.sound?.click) this.sound.click();
    }
    if (this.input.consumePress('Space')) this.lockCircuit();
    if (this.input.consumePress('KeyZ') && this.history.length > 0) {
      const prev = this.history.pop();
      this.switches = prev.sw;
      this.phase = prev.ph;
    }
    if (this.input.consumePress('KeyH')) {
      this.msg = 'HINT: Switch 1=ON, Switch 2=OFF, Switch 3=ON, Phase=1';
    }
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    ctx.fillStyle = '#060a14'; ctx.fillRect(0, 0, w, h);
    drawNeonGrid(ctx, w, h, 80, 'rgba(56, 189, 248, 0.12)', this.time * 0.25);

    const { outA, outB } = this.computeOutputs();
    // Animated Copper/Neon Bus Traces
    ctx.lineWidth = 4;
    this.switches.forEach((val, i) => {
      const y = 158 + i * 110;
      ctx.strokeStyle = val ? '#22c55e' : '#334155';
      ctx.beginPath(); ctx.moveTo(220, y); ctx.lineTo(380, 252); ctx.stroke();
    });
    ctx.strokeStyle = outA ? '#38bdf8' : '#334155';
    ctx.beginPath(); ctx.moveTo(550, 242); ctx.lineTo(700, 182); ctx.stroke();
    ctx.strokeStyle = outB ? '#38bdf8' : '#334155';
    ctx.beginPath(); ctx.moveTo(550, 262); ctx.lineTo(700, 322); ctx.stroke();

    // Switches
    this.switches.forEach((val, i) => {
      const y = 130 + i * 110;
      drawBevelBlock(ctx, 100, y, 126, 56, val ? '#22c55e' : '#334155', '#0f172a', 10, val ? '#bbf7d0' : '#475569');
      ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
      ctx.fillText(`[${i + 1}] IN_${i + 1}: ${val}`, 118, y + 34);
    });

    // Phase Core
    drawBevelBlock(ctx, 380, 220, 170, 64, this.phase ? '#a855f7' : '#334155', '#0f172a', 12, this.phase ? '#e9d5ff' : '#475569');
    ctx.fillStyle = '#f8fafc'; ctx.fillText(`[E] PHASE: ${this.phase}`, 408, 258);

    // Output Quantum Terminals
    drawBevelBlock(ctx, 700, 150, 160, 64, outA ? '#38bdf8' : '#1e293b', '#0f172a', 12, outA ? '#bae6fd' : '#334155');
    drawBevelBlock(ctx, 700, 290, 160, 64, outB ? '#38bdf8' : '#1e293b', '#0f172a', 12, outB ? '#bae6fd' : '#334155');
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(`OUT_A: ${outA}`, 740, 188);
    ctx.fillText(`OUT_B: ${outB}`, 740, 328);

    ctx.fillStyle = '#facc15'; ctx.fillText(this.msg, 40, 475);
    drawGlassHud(ctx, w, 'Signal Grid Quantum Hub', [
      { text: `Attempts: ${this.attempts}`, color: '#facc15' },
      { text: `OUT (${outA},${outB})`, color: outA && outB ? '#4ade80' : '#38bdf8' },
    ], '[1/2/3] Switches • [E] Phase • [SPACE] Lock Circuit');
  }
}

export default SignalGridQuantumHub;
