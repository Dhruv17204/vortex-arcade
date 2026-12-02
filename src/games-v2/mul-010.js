import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class CastleBuildersDuel extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • P1: Space (Build Block) / E (Sabotage) • P2: Enter (or AI Bot) • Build 8 Tiers • P: Pause';
  }
  setupWorld() {
    this.p1H = 1; this.p2H = 1; this.botTimer = 0;
  }
  update(dt) {
    if (this.input.consumePress('Space')) { this.p1H++; this.sound?.score?.(); }
    if (this.input.consumePress('KeyE') && this.p2H > 1) { this.p2H--; this.sound?.hit?.(); }
    if (this.input.consumePress('Enter')) { this.p2H++; }
    else {
      this.botTimer += dt;
      if (this.botTimer >= 2.2) { this.botTimer = 0; this.p2H++; }
    }
    this.reportScore(this.p1H * 150);
    if (this.p1H >= 8) this.finishStage(3);
    else if (this.p2H >= 8) this.failGame('AI Bot / P2 finished their castle first!');
  }
  draw(ctx) {
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, this.W, this.H);
    for (let i = 0; i < this.p1H; i++) { ctx.fillStyle = '#38bdf8'; ctx.fillRect(220, 420 - i * 36, 120, 32); }
    for (let i = 0; i < this.p2H; i++) { ctx.fillStyle = '#f43f5e'; ctx.fillRect(620, 420 - i * 36, 120, 32); }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`CASTLE BUILDERS DUEL (LOCAL 2P/AI) • P1 TIERS:${this.p1H}/8 • P2/BOT:${this.p2H}/8 • SPACE: BUILD`, 20, 30);
  }
}
export default CastleBuildersDuel;
