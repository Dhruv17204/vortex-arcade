import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class CoasterParkArchitect extends BaseCanvas2DGame {
  getControls() {
    return '1: Build Coaster • 2: Build Ferris • W/S: Adjust Ticket Price • E: Advertise Queue • P: Pause';
  }
  setupWorld() {
    this.rides = 1; this.price = 12; this.excitement = 65; this.nausea = 20;
    this.guests = 24; this.cash = 180; this.tick = 0;
  }
  update(dt) {
    if (this.input.consumePress('Digit1') && this.cash >= 100) {
      this.cash -= 100; this.rides++; this.excitement = Math.min(100, this.excitement + 18); this.nausea += 10; this.sound?.collect?.();
    }
    if (this.input.consumePress('Digit2') && this.cash >= 70) {
      this.cash -= 70; this.rides++; this.excitement = Math.min(100, this.excitement + 10); this.nausea = Math.max(0, this.nausea - 8); this.sound?.collect?.();
    }
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) { this.price = Math.min(30, this.price + 2); this.sound?.click?.(); }
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) { this.price = Math.max(4, this.price - 2); this.sound?.click?.(); }
    if (this.input.consumePress('KeyE')) { this.guests += 8; this.sound?.score?.(); }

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
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, this.W, this.H);
    for (let i = 0; i < Math.min(6, this.rides); i++) {
      const x = 140 + i * 130;
      ctx.strokeStyle = i % 2 === 0 ? '#f43f5e' : '#38bdf8';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(x, 300, 46, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`COASTER PARK • CASH: $${this.cash}/$650 • RIDES: ${this.rides} • TICKET: $${this.price} • EXCITE: ${this.excitement} • NAUSEA: ${this.nausea}`, 20, 30);
  }
}
export default CoasterParkArchitect;
