import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class FirewallNode extends BaseCanvas2DGame {
  getControls() {
    return '1/2/3: Toggle Malware Filter on Port 1/2/3 • Space: Purge Packet Flood • Protect Server • P: Pause';
  }
  setupWorld() {
    this.ports = [false, false, false];
    this.serverHp = 100; this.blocked = 0;
    this.packets = [{ port: 0, x: 100, dead: false }, { port: 1, x: 220, dead: false }, { port: 2, x: 340, dead: false }, { port: 0, x: 460, dead: false }];
  }
  update(dt) {
    if (this.input.consumePress('Digit1')) { this.ports[0] = !this.ports[0]; this.sound?.click?.(); }
    if (this.input.consumePress('Digit2')) { this.ports[1] = !this.ports[1]; this.sound?.click?.(); }
    if (this.input.consumePress('Digit3')) { this.ports[2] = !this.ports[2]; this.sound?.click?.(); }
    if (this.input.consumePress('Space')) {
      for (const p of this.packets) if (!p.dead && this.ports[p.port]) { p.dead = true; this.blocked++; }
      this.sound?.collect?.();
    }
    for (const p of this.packets) {
      if (p.dead) continue;
      p.x += 65 * dt;
      if (this.ports[p.port] && p.x > 640 && p.x < 700) {
        p.dead = true; this.blocked++; this.sound?.collect?.();
      } else if (p.x >= 800) {
        p.dead = true; this.serverHp -= 25; this.sound?.hit?.();
        if (this.serverHp <= 0) { this.failGame('Server compromised!'); return; }
      }
    }
    this.reportScore(this.blocked * 250 + this.serverHp);
    if (this.packets.every(p => p.dead)) this.finishStage(this.serverHp >= 75 ? 3 : 2);
  }
  draw(ctx) {
    ctx.fillStyle = '#020617'; ctx.fillRect(0, 0, this.W, this.H);
    const ys = [170, 280, 390];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = this.ports[i] ? '#22c55e' : '#334155';
      ctx.fillRect(650, ys[i] - 28, 34, 56);
    }
    for (const p of this.packets) {
      if (p.dead) continue;
      ctx.fillStyle = '#ef4444'; ctx.fillRect(p.x - 12, ys[p.port] - 12, 24, 24);
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`FIREWALL NODE • BLOCKED: ${this.blocked}/4 • SERVER: ${this.serverHp}% • 1/2/3: FILTER • SPACE: PURGE`, 20, 30);
  }
}
export default FirewallNode;
