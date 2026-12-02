import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class TugOfWarGiants extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • P1: Mash Space/A • P2: Mash Enter/Right (or AI Bot) • Pull Rope to Win • P: Pause';
  }
  setupWorld() {
    this.rope = 0; // -100 = P1 wins, +100 = P2 wins
  }
  update(dt) {
    if (this.input.consumePress('Space') || this.input.consumePress('KeyA')) { this.rope -= 16; this.sound?.score?.(); }
    if (this.input.consumePress('Enter') || this.input.consumePress('ArrowRight')) { this.rope += 14; }
    else this.rope += 14 * dt;
    this.reportScore(Math.max(0, Math.round(-this.rope * 10)));
    if (this.rope <= -100) this.finishStage(3);
    else if (this.rope >= 100) this.failGame('AI Bot / P2 pulled the rope!');
  }
  draw(ctx) {
    ctx.fillStyle = '#18181b'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.strokeStyle = '#78716c'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(180 + this.rope, 270); ctx.lineTo(780 + this.rope, 270); ctx.stroke();
    ctx.fillStyle = '#facc15'; ctx.fillRect(475 + this.rope, 240, 10, 60);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(140 + this.rope, 230, 50, 80);
    ctx.fillStyle = '#f43f5e'; ctx.fillRect(770 + this.rope, 230, 50, 80);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`TUG OF WAR: GIANTS (LOCAL 2P/AI) • PULL: ${Math.round(-this.rope)}/100 • MASH SPACE`, 20, 30);
  }
}
export default TugOfWarGiants;
