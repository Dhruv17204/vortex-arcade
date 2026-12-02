import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class SlapHandReflex extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • P1: Space (Slap when Green!) • P2: Enter (or AI Bot) • 3 Slaps to Win • P: Pause';
  }
  setupWorld() {
    this.green = true; this.timer = 2.0; this.s1 = 0; this.s2 = 0;
  }
  update(dt) {
    this.timer -= dt;
    if (this.timer <= 0) {
      this.green = !this.green;
      this.timer = this.green ? 1.4 : 1.0;
    }
    if (this.input.consumePress('Space')) {
      if (this.green) { this.s1++; this.green = false; this.timer = 0.9; this.sound?.collect?.(); }
      else { this.s2++; this.sound?.hit?.(); }
    }
    if (this.input.consumePress('Enter') && this.green) { this.s2++; this.green = false; this.timer = 0.9; }
    this.reportScore(this.s1 * 350);
    if (this.s1 >= 3) this.finishStage(3);
    else if (this.s2 >= 3) this.failGame('AI Bot / P2 won the reflex duel!');
  }
  draw(ctx) {
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = this.green ? '#22c55e' : '#ef4444';
    ctx.beginPath(); ctx.arc(480, 270, 90, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '800 24px Inter, sans-serif';
    ctx.fillText(this.green ? 'SLAP! (SPACE)' : 'HOLD...', 400, 278);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`SLAP HAND REFLEX (LOCAL 2P/AI) • P1 ${this.s1}/3 • P2/BOT ${this.s2}/3`, 20, 30);
  }
}
export default SlapHandReflex;
