import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class ReactionDuelHighNoon extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • Wait for DRAW! then P1: Space • P2: Enter (or AI Bot) • Win 2 Duels • P: Pause';
  }
  setupWorld() {
    this.wait = 1.2; this.ready = false; this.wins = 0; this.botReact = 0.85;
  }
  update(dt) {
    if (!this.ready) {
      this.wait -= dt;
      if (this.wait <= 0) { this.ready = true; this.botReact = 0.85; this.sound?.score?.(); }
      if (this.input.consumePress('Space')) { this.wait = 1.2; this.sound?.hit?.(); }
    } else {
      this.botReact -= dt;
      if (this.input.consumePress('Space')) {
        this.wins++; this.ready = false; this.wait = 1.0; this.sound?.collect?.();
      } else if (this.input.consumePress('Enter') || this.botReact <= 0) {
        this.failGame('AI Bot / P2 drew faster!'); return;
      }
    }
    this.reportScore(this.wins * 500);
    if (this.wins >= 2) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#27170d'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(200, 260, 40, 80);
    ctx.fillStyle = '#f43f5e'; ctx.fillRect(720, 260, 40, 80);
    ctx.fillStyle = this.ready ? '#22c55e' : '#facc15';
    ctx.font = '800 36px Inter, sans-serif';
    ctx.fillText(this.ready ? 'DRAW! (SPACE)' : 'STEADY...', 340, 180);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`REACTION DUEL: HIGH NOON (LOCAL 2P/AI) • WINS: ${this.wins}/2`, 20, 30);
  }
}
export default ReactionDuelHighNoon;
