import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class CipherVault1920 extends BaseCanvas2DGame {
  getControls() {
    return '1/2/3/4: Rotate Brass Tumblers • E / Space: Test Vault Combination • Z: Undo • H: Hint • P: Pause';
  }

  setupWorld() {
    this.dials = [0, 0, 0, 0];
    this.target = [2, 5, 4, 3];
    this.attempts = 6;
    this.history = [];
    this.msg = 'Clues: D1=2 • D2=D1+3 • D3=D1×2 • Sum(D1..D4)=14';
  }

  rotateDial(idx) {
    this.history.push([...this.dials]);
    this.dials[idx] = (this.dials[idx] + 1) % 10;
    if (this.sound?.click) this.sound.click();
  }

  submitCombo() {
    if (this.dials.every((v, i) => v === this.target[i])) {
      this.reportScore(1200 + this.attempts * 100);
      this.finishStage(this.attempts >= 4 ? 3 : 2);
    } else {
      this.attempts--;
      const matches = this.dials.filter((v, i) => v === this.target[i]).length;
      this.reportScore(matches * 150);
      this.msg = `Invalid combo! ${matches}/4 tumblers matched. Attempts left: ${this.attempts}`;
      if (this.sound?.hit) this.sound.hit();
      if (this.attempts <= 0) this.failGame();
    }
  }

  update(_dt) {
    if (this.input.consumePress('Digit1')) this.rotateDial(0);
    if (this.input.consumePress('Digit2')) this.rotateDial(1);
    if (this.input.consumePress('Digit3')) this.rotateDial(2);
    if (this.input.consumePress('Digit4')) this.rotateDial(3);
    if (this.input.consumePress('KeyE') || this.input.consumePress('Space') || this.input.consumePress('Enter')) {
      this.submitCombo();
    }
    if (this.input.consumePress('KeyZ') && this.history.length > 0) {
      this.dials = this.history.pop();
    }
    if (this.input.consumePress('KeyH')) {
      this.msg = 'HINT: Vault combination is 2 - 5 - 4 - 3!';
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#14110f';
    ctx.fillRect(0, 0, this.W, this.H);

    // Art-deco vault door
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 5;
    ctx.strokeRect(120, 90, 720, 340);

    this.dials.forEach((val, i) => {
      const x = 220 + i * 150;
      ctx.fillStyle = '#78350f';
      ctx.fillRect(x, 180, 90, 120);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, 180, 90, 120);
      ctx.fillStyle = '#fef3c7';
      ctx.font = '800 40px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(val), x + 45, 255);
      ctx.font = '700 13px Inter, sans-serif';
      ctx.fillText(`D${i + 1} [${i + 1}]`, x + 45, 326);
    });

    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText(`CIPHER VAULT 1920 • ATTEMPTS LEFT: ${this.attempts} • SPACE: UNLOCK`, 30, 38);
    ctx.fillStyle = '#fde047';
    ctx.fillText(this.msg, 30, 485);
  }
}

export default CipherVault1920;
