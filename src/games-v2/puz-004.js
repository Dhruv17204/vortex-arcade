import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class SignalGridQuantumHub extends BaseCanvas2DGame {
  getControls() {
    return '1/2/3: Toggle Input Switches • E: Toggle Phase Delay • Space: Lock Circuit • Z: Undo • H: Hint • P: Pause';
  }

  setupWorld() {
    this.switches = [0, 0, 0]; // Solution: [1, 0, 1] with phase=1 -> OUT_A=1, OUT_B=1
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
    if (this.sound?.click) this.sound.click();
  }

  lockCircuit() {
    const { outA, outB } = this.computeOutputs();
    if (outA === 1 && outB === 1) {
      this.reportScore(1000 + this.attempts * 100);
      this.finishStage(this.attempts >= 4 ? 3 : 2);
    } else {
      this.attempts--;
      this.msg = `Invalid Signal (OUT_A=${outA}, OUT_B=${outB})! Attempts left: ${this.attempts}`;
      if (this.sound?.hit) this.sound.hit();
      if (this.attempts <= 0) this.failGame();
    }
  }

  update(_dt) {
    if (this.input.consumePress('Digit1')) this.toggleSwitch(0);
    if (this.input.consumePress('Digit2')) this.toggleSwitch(1);
    if (this.input.consumePress('Digit3')) this.toggleSwitch(2);
    if (this.input.consumePress('KeyE')) {
      this.history.push({ sw: [...this.switches], ph: this.phase });
      this.phase = this.phase ? 0 : 1;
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
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, this.W, this.H);

    // Input switches
    this.switches.forEach((val, i) => {
      const y = 130 + i * 110;
      ctx.fillStyle = val ? '#22c55e' : '#334155';
      ctx.fillRect(100, y, 120, 56);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 15px Inter, sans-serif';
      ctx.fillText(`[${i + 1}] IN_${i + 1}: ${val}`, 118, y + 34);
    });

    // Phase delay tube
    ctx.fillStyle = this.phase ? '#a855f7' : '#334155';
    ctx.fillRect(380, 220, 170, 64);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(`[E] PHASE: ${this.phase}`, 402, 258);

    const { outA, outB } = this.computeOutputs();
    ctx.fillStyle = outA ? '#38bdf8' : '#1e293b';
    ctx.fillRect(700, 150, 160, 64);
    ctx.fillStyle = outB ? '#38bdf8' : '#1e293b';
    ctx.fillRect(700, 290, 160, 64);

    ctx.fillStyle = '#f8fafc';
    ctx.fillText(`OUT_A: ${outA}`, 740, 188);
    ctx.fillText(`OUT_B: ${outB}`, 740, 328);

    ctx.fillStyle = '#facc15';
    ctx.fillText(this.msg, 40, 470);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`SIGNAL GRID • ATTEMPTS: ${this.attempts} • SPACE: LOCK CIRCUIT`, 40, 42);
  }
}

export default SignalGridQuantumHub;
