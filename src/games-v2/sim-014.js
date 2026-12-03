import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class SupermarketCheckout extends BaseCanvas2DGame {
  getControls() {
    return '1: Scan Produce • 2: Scan Dairy • 3: Scan Bakery • Space: Bag & Total • Clear 6 Items • P: Pause';
  }
  setupWorld() {
    this.belt = [1, 2, 3, 1, 2, 3];
    this.scanned = 0; this.readyBag = false; this.total = 0; this.timer = 40;
  }
  scan(kind) {
    if (this.belt.length === 0 || this.readyBag) return;
    if (this.belt[0] === kind) {
      this.belt.shift(); this.scanned++; this.total += kind * 12;
      if (this.scanned % 2 === 0) this.readyBag = true;
      this.fx.burst(195, 270, { count: 12, colors: ['#4ade80', '#ef4444'], speed: 120 });
      this.sound?.score?.();
    } else {
      this.sound?.hit?.();
    }
  }
  update(dt) {
    if (this.input.consumePress('Digit1')) this.scan(1);
    if (this.input.consumePress('Digit2')) this.scan(2);
    if (this.input.consumePress('Digit3')) this.scan(3);
    if (this.input.consumePress('Space') && this.readyBag) {
      this.readyBag = false; this.sound?.collect?.();
      this.fx.floatText(480, 210, 'BAGGED!', '#4ade80', 18);
    }
    this.timer -= dt;
    this.reportScore(this.scanned * 100 + this.total);
    if (this.timer <= 0) { this.failGame('Checkout queue backed up!'); return; }
    if (this.belt.length === 0 && !this.readyBag) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, this.W, this.H);

    // Automated Steel Conveyor Belt & Laser Scanner Gate
    drawBevelBlock(ctx, 130, 232, 700, 76, '#475569', '#1e293b', 10, '#64748b');
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.75)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(195, 224); ctx.lineTo(195, 316); ctx.stroke();

    const lbls = { 1: '1:PRODUCE', 2: '2:DAIRY', 3: '3:BAKERY' };
    this.belt.forEach((b, i) => {
      const col = b === 1 ? '#22c55e' : (b === 2 ? '#38bdf8' : '#f59e0b');
      const bot = b === 1 ? '#15803d' : (b === 2 ? '#0369a1' : '#b45309');
      drawBevelBlock(ctx, 165 + i * 95, 246, 80, 46, col, bot, 7, '#f8fafc');
      ctx.fillStyle = '#090d16'; ctx.font = '800 11px Inter, sans-serif';
      ctx.fillText(lbls[b], 172 + i * 95, 274);
    });

    drawBevelBlock(ctx, 210, 118, 540, 68, '#1e293b', '#0f172a', 10, this.readyBag ? '#facc15' : '#38bdf8');
    ctx.fillStyle = this.readyBag ? '#facc15' : '#f8fafc';
    ctx.font = '800 18px Inter, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(this.readyBag ? 'PRESS SPACE TO BAG ITEMS!' : `NEXT ITEM: ${lbls[this.belt[0]] || 'DONE'}`, 480, 158);
    ctx.textAlign = 'left';

    drawGlassHud(ctx, this.W, 'SUPERMARKET CHECKOUT', [
      { label: 'SCANNED', value: `${this.scanned}/6`, color: '#4ade80' },
      { label: 'SALES', value: `$${this.total}`, color: '#facc15' },
      { label: 'TIME', value: `${Math.ceil(this.timer)}s`, color: '#38bdf8' }
    ], `SCORE ${this.score}`);
  }
}
export default SupermarketCheckout;
