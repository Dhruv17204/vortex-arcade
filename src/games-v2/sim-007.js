import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class CoasterParkArchitect extends BaseCanvas2DGame {
  getControls() {
    return '1: Build Coaster • 2: Build Ferris • W/S: Adjust Ticket Price • E: Advertise Queue • P: Pause';
  }
  setupWorld() {
    this.rides = 1; this.price = 12; this.excitement = 65; this.nausea = 20;
    this.guests = 24; this.cash = 180; this.tick = 0; this.animT = 0;
  }
  update(dt) {
    this.animT += dt;
    if (this.input.consumePress('Digit1') && this.cash >= 100) {
      this.cash -= 100; this.rides++; this.excitement = Math.min(100, this.excitement + 18); this.nausea += 10; this.sound?.collect?.();
      this.fx.burst(140 + Math.min(5, this.rides - 1) * 130, 290, { count: 16, colors: ['#f43f5e', '#facc15'], speed: 150 });
    }
    if (this.input.consumePress('Digit2') && this.cash >= 70) {
      this.cash -= 70; this.rides++; this.excitement = Math.min(100, this.excitement + 10); this.nausea = Math.max(0, this.nausea - 8); this.sound?.collect?.();
      this.fx.burst(140 + Math.min(5, this.rides - 1) * 130, 290, { count: 14, colors: ['#38bdf8', '#4ade80'], speed: 140 });
    }
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) { this.price = Math.min(30, this.price + 2); this.sound?.click?.(); }
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) { this.price = Math.max(4, this.price - 2); this.sound?.click?.(); }
    if (this.input.consumePress('KeyE')) {
      this.guests += 8; this.sound?.score?.();
      this.fx.floatText(480, 140, '+8 GUESTS!', '#facc15', 18);
    }

    this.tick += dt;
    if (this.tick >= 1) {
      this.tick = 0;
      const demand = Math.max(2, Math.round((this.excitement - this.price * 1.4 - this.nausea * 0.3) * 0.35));
      this.guests += demand;
      this.cash += this.rides * this.price;
    }
    this.reportScore(this.cash + this.guests * 4);
    if (this.cash >= 650) this.finishStage(3);
  }
  draw(ctx) {
    // Festive Night Carnival Theme Park & Illuminated Rides
    drawSky(ctx, this.W, 405, '#090d16', '#1e1b4b', '#3b0764', { time: this.animT, stars: true });
    drawBevelBlock(ctx, 0, 405, this.W, 135, '#15803d', '#052e16', 0, '#4ade80');

    for (let i = 0; i < Math.min(6, this.rides); i++) {
      const x = 140 + i * 130;
      const cy = 290;
      const col = i % 2 === 0 ? '#f43f5e' : '#38bdf8';
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x - 32, 405); ctx.lineTo(x, cy); ctx.lineTo(x + 32, 405); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(x, cy, 48, 0, Math.PI * 2); ctx.stroke();
      for (let g = 0; g < 6; g++) {
        const a = this.animT * (i % 2 === 0 ? 1.4 : 0.75) + (g / 6) * Math.PI * 2;
        drawOrb(ctx, x + Math.cos(a) * 48, cy + Math.sin(a) * 48, 7, '#ffffff', '#facc15', '#ea580c');
      }
    }

    drawGlassHud(ctx, this.W, 'COASTER PARK ARCHITECT', [
      { label: 'CASH', value: `$${this.cash}/$650`, color: '#4ade80' },
      { label: 'RIDES', value: `${this.rides}`, color: '#f43f5e' },
      { label: 'TICKET', value: `$${this.price} (W/S)`, color: '#facc15' },
      { label: 'EXCITE', value: `${this.excitement}`, color: '#38bdf8' }
    ], '1: COASTER • 2: FERRIS');
  }
}
export default CoasterParkArchitect;
