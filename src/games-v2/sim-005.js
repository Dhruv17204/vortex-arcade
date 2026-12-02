import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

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
    for (const s of this.stations) {
      if (s.cook > 0 && !s.ready) {
        s.cook += dt;
        if (s.cook >= s.time) { s.ready = true; this.sound?.score?.(); }
      }
    }
    if (this.input.consumePress('Space') && this.orders.length > 0) {
      const want = this.orders[0];
      if (this.stations[want].ready) {
        this.stations[want].ready = false; this.stations[want].cook = 0;
        this.orders.shift();
        this.served++; this.tips += 120; this.patience = Math.min(100, this.patience + 18);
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
    ctx.fillStyle = '#18181b'; ctx.fillRect(0, 0, this.W, this.H);
    const names = ['1: SALAD', '2: STEAK', '3: CAKE'];
    for (let i = 0; i < 3; i++) {
      const s = this.stations[i];
      const x = 140 + i * 260;
      ctx.fillStyle = '#27272a'; ctx.fillRect(x, 260, 180, 140);
      ctx.fillStyle = s.ready ? '#22c55e' : s.color;
      const pct = s.ready ? 1 : Math.min(1, s.cook / s.time);
      ctx.fillRect(x + 16, 360, 148 * pct, 18);
      ctx.fillStyle = '#f8fafc'; ctx.font = '800 16px Inter, sans-serif';
      ctx.fillText(names[i] + (s.ready ? ' [READY]' : ''), x + 16, 300);
    }
    const want = this.orders.length > 0 ? ['SALAD', 'STEAK', 'CAKE'][this.orders[0]] : 'DONE!';
    ctx.fillStyle = '#facc15'; ctx.font = '800 22px Inter, sans-serif';
    ctx.fillText(`VIP ORDER: ${want} (PRESS SPACE TO SERVE)`, 240, 150);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`BISTRO CHEF EXPRESS • SERVED: ${this.served}/4 • TIPS: $${this.tips} • PATIENCE: ${Math.round(this.patience)}%`, 20, 30);
  }
}
export default BistroChefExpress;
