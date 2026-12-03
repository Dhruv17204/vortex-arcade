import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class CipherVault1920 extends BaseCanvas2DGame {
  getControls() {
    return '1/2/3/4: Rotate Brass Tumblers • E / Space: Test Vault Combination • Z: Undo • H: Hint • P: Pause';
  }

  setupWorld() {
    this.time = 0;
    this.dials = [0, 0, 0, 0];
    this.target = [2, 5, 4, 3];
    this.attempts = 6;
    this.history = [];
    this.msg = 'Clues: D1=2 • D2=D1+3 • D3=D1×2 • Sum(D1..D4)=14';
  }

  rotateDial(idx) {
    this.history.push([...this.dials]);
    this.dials[idx] = (this.dials[idx] + 1) % 10;
    this.fx.burst(265 + idx * 150, 240, { count: 8, colors: ['#facc15', '#fef3c7'], speed: 110 });
    if (this.sound?.click) this.sound.click();
  }

  submitCombo() {
    if (this.dials.every((v, i) => v === this.target[i])) {
      this.fx.burst(480, 240, { count: 36, colors: ['#4ade80', '#facc15', '#fff'], speed: 240 });
      this.reportScore(1200 + this.attempts * 100);
      this.finishStage(this.attempts >= 4 ? 3 : 2);
    } else {
      this.attempts--;
      const matches = this.dials.filter((v, i) => v === this.target[i]).length;
      this.reportScore(matches * 150);
      this.msg = `Invalid combo! ${matches}/4 tumblers matched. Attempts left: ${this.attempts}`;
      this.fx.shake(5, 0.16);
      if (this.sound?.hit) this.sound.hit();
      if (this.attempts <= 0) this.failGame();
    }
  }

  update(dt) {
    this.time += dt;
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
    const w = this.W, h = this.H;
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, 560);
    bg.addColorStop(0, '#29211d'); bg.addColorStop(1, '#0c0a09');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

    // Massive Art-Deco Brushed Steel Vault Door & Brass Corner Rivets
    drawBevelBlock(ctx, 115, 86, 730, 350, '#292524', '#14110f', 18, '#d97706');
    for (const [rx, ry] of [[142, 112], [818, 112], [142, 408], [818, 408]]) {
      drawOrb(ctx, rx, ry, 10, '#fef08a', '#d97706', '#78350f');
    }

    // Engraved Brass Mechanical Tumblers
    this.dials.forEach((val, i) => {
      const x = 215 + i * 150;
      drawBevelBlock(ctx, x, 172, 98, 134, '#92400e', '#451a03', 10, '#facc15');
      drawBevelBlock(ctx, x + 12, 192, 74, 82, '#1c1917', '#090d16', 6, '#d97706');
      ctx.fillStyle = '#fef3c7';
      ctx.font = '800 44px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(val), x + 49, 250);
      ctx.fillStyle = '#fde68a';
      ctx.font = '800 13px Inter, sans-serif';
      ctx.fillText(`TUMBLER [${i + 1}]`, x + 49, 326);
    });

    ctx.textAlign = 'left';
    ctx.fillStyle = '#fde047'; ctx.font = '700 16px Inter, sans-serif';
    ctx.fillText(this.msg, 40, 488);

    drawGlassHud(ctx, w, 'Cipher Vault 1920', [
      { text: `Attempts: ${this.attempts}`, color: '#facc15' },
    ], '[1-4] Rotate Tumblers • [SPACE] Unlock • [Z] Undo');
  }
}

export default CipherVault1920;
