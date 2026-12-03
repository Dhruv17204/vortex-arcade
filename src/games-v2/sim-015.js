import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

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
      this.fx.burst(100, 285, { count: 7, colors: ['#f8fafc', '#fb7185'], speed: 80 });
      this.sound?.click?.();
    }
    for (const p of this.plates) {
      if (p.served) continue;
      p.x += 180 * dt;
      if (p.x >= 760) {
        p.served = true; this.served++; this.score += 140; this.sound?.collect?.();
        this.fx.burst(760, 285, { count: 14, colors: ['#4ade80', '#facc15'], speed: 130 });
        this.fx.floatText(760, 235, '+140 SERVED!', '#4ade80', 16);
      }
    }
    this.reportScore(this.score);
    if (this.served >= 6) this.finishStage(3);
  }
  draw(ctx) {
    // Hinoki Wood Kaiten Sushi Bar
    ctx.fillStyle = '#18181b'; ctx.fillRect(0, 0, this.W, this.H);
    drawBevelBlock(ctx, 50, 185, 860, 200, '#78350f', '#451a03', 16, '#d97706');
    drawBevelBlock(ctx, 80, 245, 740, 80, '#475569', '#1e293b', 10, '#94a3b8');
    drawBevelBlock(ctx, 756, 236, 48, 98, '#4ade80', '#15803d', 8, '#bbf7d0');

    for (const p of this.plates) {
      if (p.served) continue;
      drawOrb(ctx, p.x, 285, 22, '#ffffff', '#e2e8f0', '#64748b');
      const col = p.kind === 1 ? '#fb7185' : (p.kind === 2 ? '#ef4444' : '#facc15');
      drawBevelBlock(ctx, p.x - 12, 277, 24, 16, col, '#7f1d1d', 6, '#ffffff');
    }

    drawGlassHud(ctx, this.W, 'SUSHI BELT MASTER', [
      { label: 'SERVED', value: `${this.served}/6`, color: '#4ade80' },
      { label: 'SELECTED', value: ['SALMON', 'TUNA', 'TAMAGO'][this.selected - 1], color: '#fb7185' }
    ], `SCORE ${this.score}`);
  }
}
export default SushiBeltMaster;
