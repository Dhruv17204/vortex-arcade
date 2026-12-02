import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class KilowattGridControl extends BaseCanvas2DGame {
  getControls() {
    return '1/2/3: Toggle Substation Reroutes • Balance Grid Supply >= Demand Without Overload • P: Pause';
  }
  setupWorld() {
    this.nodes = [true, false, true];
    this.demand = 120; this.stability = 85; this.elapsed = 0;
  }
  update(dt) {
    if (this.input.consumePress('Digit1')) { this.nodes[0] = !this.nodes[0]; this.sound?.click?.(); }
    if (this.input.consumePress('Digit2')) { this.nodes[1] = !this.nodes[1]; this.sound?.click?.(); }
    if (this.input.consumePress('Digit3')) { this.nodes[2] = !this.nodes[2]; this.sound?.click?.(); }
    this.elapsed += dt;
    const supply = (this.nodes[0] ? 60 : 0) + (this.nodes[1] ? 70 : 0) + (this.nodes[2] ? 50 : 0);
    this.demand = 105 + Math.sin(this.elapsed * 0.9) * 30;
    const balanced = supply >= this.demand && supply <= this.demand + 75;
    this.stability = Math.max(0, Math.min(100, this.stability + (balanced ? 6 : -14) * dt));
    this.reportScore(Math.round(this.elapsed * 40 + this.stability * 2));
    if (this.stability <= 0) { this.failGame('City-wide blackout!'); return; }
    if (this.elapsed >= 16) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, this.W, this.H);
    const caps = [60, 70, 50];
    for (let i = 0; i < 3; i++) {
      const x = 140 + i * 260;
      ctx.fillStyle = this.nodes[i] ? '#22c55e' : '#334155';
      ctx.fillRect(x, 220, 170, 120);
      ctx.fillStyle = '#f8fafc'; ctx.font = '800 16px Inter, sans-serif';
      ctx.fillText(`NODE ${i + 1}: ${caps[i]}MW`, x + 28, 285);
    }
    const supply = (this.nodes[0] ? 60 : 0) + (this.nodes[1] ? 70 : 0) + (this.nodes[2] ? 50 : 0);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`KILOWATT GRID CONTROL • SUPPLY:${supply}MW DEMAND:${Math.round(this.demand)}MW • STABILITY:${Math.round(this.stability)}% • ${Math.round(this.elapsed)}/16S`, 20, 30);
  }
}
export default KilowattGridControl;
