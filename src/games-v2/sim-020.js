import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class KilowattGridControl extends BaseCanvas2DGame {
  getControls() {
    return '1/2/3: Toggle Substation Reroutes • Balance Grid Supply >= Demand Without Overload • P: Pause';
  }
  setupWorld() {
    this.nodes = [true, false, true];
    this.demand = 120; this.stability = 85; this.elapsed = 0;
  }
  update(dt) {
    for (let i = 0; i < 3; i++) {
      if (this.input.consumePress(`Digit${i + 1}`)) {
        this.nodes[i] = !this.nodes[i]; this.sound?.click?.();
        this.fx.burst(225 + i * 260, 280, { count: 12, colors: [this.nodes[i] ? '#4ade80' : '#94a3b8', '#facc15'], speed: 120 });
      }
    }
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
    ctx.fillStyle = '#060913'; ctx.fillRect(0, 0, this.W, this.H);
    drawNeonGrid(ctx, this.W, this.H, 60, 'rgba(56, 189, 248, 0.14)', 0);

    const caps = [60, 70, 50];
    for (let i = 0; i < 3; i++) {
      const x = 140 + i * 260;
      const on = this.nodes[i];
      ctx.strokeStyle = on ? '#4ade80' : '#334155'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x + 85, 345); ctx.lineTo(480, 440); ctx.stroke();
      drawBevelBlock(ctx, x, 210, 170, 135, on ? '#22c55e' : '#334155', '#0f172a', 12, on ? '#bbf7d0' : '#475569');
      drawOrb(ctx, x + 85, 250, 12, '#ffffff', on ? '#4ade80' : '#64748b', '#0f172a');
      ctx.fillStyle = '#f8fafc'; ctx.font = '800 16px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`NODE ${i + 1}: ${caps[i]}MW`, x + 85, 308);
    }
    ctx.textAlign = 'left';

    const supply = (this.nodes[0] ? 60 : 0) + (this.nodes[1] ? 70 : 0) + (this.nodes[2] ? 50 : 0);
    drawOrb(ctx, 480, 445, 28, '#ffffff', supply >= this.demand ? '#38bdf8' : '#ef4444', '#0f172a');

    drawGlassHud(ctx, this.W, 'KILOWATT GRID CONTROL', [
      { label: 'SUPPLY/DEM', value: `${supply}/${Math.round(this.demand)}MW`, color: supply >= this.demand ? '#4ade80' : '#ef4444' },
      { label: 'STABILITY', value: `${Math.round(this.stability)}%`, color: '#38bdf8' },
      { label: 'TIME', value: `${Math.round(this.elapsed)}/16s`, color: '#facc15' }
    ], `SCORE ${this.score}`);
  }
}
export default KilowattGridControl;
