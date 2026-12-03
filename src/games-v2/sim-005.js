import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class BistroChefExpress extends BaseCanvas2DGame {
  getControls() {
    return '1: Prep Salad • 2: Grill Steak • 3: Plate Dessert • Space: Serve Ready Dish to Impatient VIPs • P: Pause';
  }
  setupWorld() {
    this.stations = [
      { name: 'SALAD', cook: 0, ready: false, time: 1.5, color: '#22c55e' },
      { name: 'STEAK', cook: 0, ready: false, time: 2.2, color: '#ef4444' },
      { name: 'CAKE', cook: 0, ready: false, time: 1.8, color: '#f472b6' }
    ];
    this.orders = [0, 1, 2, 1];
    this.served = 0; this.tips = 0; this.patience = 100;
  }
  update(dt) {
    if (this.input.consumePress('Digit1')) this.stations[0].cook = 0.01;
    if (this.input.consumePress('Digit2')) this.stations[1].cook = 0.01;
    if (this.input.consumePress('Digit3')) this.stations[2].cook = 0.01;
    for (let i = 0; i < this.stations.length; i++) {
      const s = this.stations[i];
      if (s.cook > 0 && !s.ready) {
        s.cook += dt;
        if (s.cook >= s.time) {
          s.ready = true; this.sound?.score?.();
          this.fx.burst(230 + i * 260, 290, { count: 12, colors: ['#4ade80', '#facc15'], speed: 120 });
        }
      }
    }
    if (this.input.consumePress('Space') && this.orders.length > 0) {
      const want = this.orders[0];
      if (this.stations[want].ready) {
        this.stations[want].ready = false; this.stations[want].cook = 0;
        this.orders.shift();
        this.served++; this.tips += 120; this.patience = Math.min(100, this.patience + 18);
        this.fx.burst(480, 150, { count: 18, colors: ['#facc15', '#4ade80', '#ffffff'], speed: 170 });
        this.fx.floatText(480, 120, '+$120 SERVED!', '#4ade80', 18);
        this.sound?.collect?.();
      } else {
        this.sound?.hit?.();
      }
    }
    this.patience -= 3.2 * dt;
    this.reportScore(this.tips);
    if (this.patience <= 0) { this.failGame('VIP walked out!'); return; }
    if (this.orders.length === 0) this.finishStage(this.patience >= 50 ? 3 : 2);
  }
  draw(ctx) {
    // Warm Bistro Brass & Walnut Kitchen Backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, this.H);
    bg.addColorStop(0, '#1c1917'); bg.addColorStop(1, '#292524');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, this.W, this.H);

    // Order Ticket Rail Banner
    const want = this.orders.length > 0 ? ['SALAD', 'STEAK', 'CAKE'][this.orders[0]] : 'DONE!';
    drawBevelBlock(ctx, 210, 96, 540, 82, '#fef3c7', '#fde68a', 10, '#f59e0b');
    ctx.fillStyle = '#451a03'; ctx.font = '800 22px Inter, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`VIP ORDER: ${want}  •  [SPACE TO SERVE]`, 480, 145);
    ctx.textAlign = 'left';

    // Stainless Prep Counter
    drawBevelBlock(ctx, 60, 230, this.W - 120, 220, '#334155', '#1e293b', 14, '#64748b');

    const names = ['1: SALAD', '2: STEAK', '3: CAKE'];
    for (let i = 0; i < 3; i++) {
      const s = this.stations[i];
      const x = 140 + i * 260;
      drawBevelBlock(ctx, x, 255, 180, 155, '#475569', '#0f172a', 10, s.ready ? '#4ade80' : '#94a3b8');
      drawOrb(ctx, x + 90, 322, 24, '#ffffff', s.color, '#1e293b');
      drawBevelBlock(ctx, x + 16, 366, 148, 20, '#0f172a', '#020617', 6);
      const pct = s.ready ? 1 : Math.min(1, s.cook / s.time);
      if (pct > 0) drawBevelBlock(ctx, x + 18, 368, Math.max(10, 144 * pct), 16, s.ready ? '#4ade80' : s.color, '#0f172a', 5);
      ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
      ctx.fillText(names[i] + (s.ready ? ' [READY]' : ''), x + 16, 282);
    }

    drawGlassHud(ctx, this.W, 'BISTRO CHEF EXPRESS', [
      { label: 'SERVED', value: `${this.served}/4`, color: '#4ade80' },
      { label: 'TIPS', value: `$${this.tips}`, color: '#facc15' },
      { label: 'PATIENCE', value: `${Math.round(this.patience)}%`, color: this.patience > 40 ? '#38bdf8' : '#ef4444' }
    ], `SCORE ${this.score}`);
  }
}
export default BistroChefExpress;
