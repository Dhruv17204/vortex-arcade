import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class StrikeLane10 extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Position Ball • Q/E: Hook Spin • Space: Release Bowl • Knock 10+ Pins in 3 Frames • P: Pause';
  }

  setupWorld() {
    this.bx = 480; this.by = 450;
    this.rolling = false;
    this.spin = 0;
    this.framesLeft = 3;
    this.pinsKnocked = 0;
    this.resetPins();
  }

  resetPins() {
    this.pins = [];
    const rows = [110, 138, 166, 194];
    rows.forEach((y, r) => {
      for (let c = 0; c <= r; c++) {
        this.pins.push({ x: 480 + (c - r / 2) * 32, y, down: false });
      }
    });
  }

  update(dt) {
    if (!this.rolling) {
      const move = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
      this.bx = Math.max(360, Math.min(600, this.bx + move * 220 * dt));
      if (this.input.consumePress('KeyQ')) this.spin = -60;
      if (this.input.consumePress('KeyE')) this.spin = 60;
      if (this.input.consumePress('Space') && this.framesLeft > 0) {
        this.rolling = true;
        if (this.sound?.hit) this.sound.hit();
      }
    } else {
      this.by -= 440 * dt;
      this.bx += this.spin * dt;
      for (const p of this.pins) {
        if (!p.down && Math.hypot(p.x - this.bx, p.y - this.by) < 34) {
          p.down = true;
          this.pinsKnocked++;
          this.reportScore(this.pinsKnocked * 100);
          if (this.sound?.score) this.sound.score();
        }
      }
      if (this.by < 70) {
        this.rolling = false;
        this.framesLeft--;
        this.bx = 480; this.by = 450; this.spin = 0;
        if (this.pinsKnocked >= 10) this.finishStage(3);
        else if (this.framesLeft <= 0) this.failGame();
      }
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(340, 50, 280, 440);

    for (const p of this.pins) {
      if (p.down) continue;
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.arc(this.bx, this.by, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 16px Inter, sans-serif';
    ctx.fillText(`STRIKE LANE 10 • PINS: ${this.pinsKnocked}/10 • FRAMES LEFT: ${this.framesLeft}`, 24, 34);
  }
}

export default StrikeLane10;
