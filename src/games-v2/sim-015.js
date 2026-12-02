import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class SushiBeltMaster extends BaseCanvas2DGame {
  getControls() {
    return '1: Salmon Nigiri • 2: Tuna Roll • 3: Tamago • Space: Place Plate on Moving Belt • P: Pause';
  }
  setupWorld() {
    this.plates = [{ x: 120, kind: 1, served: false }, { x: 420, kind: 2, served: false }];
    this.selected = 1; this.served = 0; this.score = 0;
  }
  update(dt) {
    if (this.input.consumePress('Digit1')) this.selected = 1;
    if (this.input.consumePress('Digit2')) this.selected = 2;
    if (this.input.consumePress('Digit3')) this.selected = 3;
    if (this.input.consumePress('Space')) {
      this.plates.push({ x: 100, kind: this.selected, served: false });
      this.sound?.click?.();
    }
    for (const p of this.plates) {
      if (p.served) continue;
      p.x += 180 * dt;
      if (p.x >= 760) {
        p.served = true; this.served++; this.score += 140; this.sound?.collect?.();
      }
    }
    this.reportScore(this.score);
    if (this.served >= 6) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#18181b'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#3f3f46'; ctx.fillRect(80, 250, 740, 70);
    ctx.fillStyle = '#22c55e'; ctx.fillRect(760, 240, 40, 90);
    for (const p of this.plates) {
      if (p.served) continue;
      ctx.fillStyle = p.kind === 1 ? '#fb7185' : (p.kind === 2 ? '#ef4444' : '#facc15');
      ctx.beginPath(); ctx.arc(p.x, 285, 18, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`SUSHI BELT MASTER • SERVED: ${this.served}/6 • SELECTED: ${['SALMON', 'TUNA', 'TAMAGO'][this.selected - 1]} • SPACE: PLACE`, 20, 30);
  }
}
export default SushiBeltMaster;
