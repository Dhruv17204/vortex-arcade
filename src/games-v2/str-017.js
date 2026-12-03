import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class FirewallNode extends BaseCanvas2DGame {
  getControls() {
    return '1/2/3: Toggle Malware Filter on Port 1/2/3 • Space: Purge Packet Flood • Protect Server • P: Pause';
  }
  setupWorld() {
    this.ports = [false, false, false];
    this.serverHp = 100; this.blocked = 0; this.t = 0;
    this.packets = [{ port: 0, x: 100, dead: false }, { port: 1, x: 220, dead: false }, { port: 2, x: 340, dead: false }, { port: 0, x: 460, dead: false }];
  }
  update(dt) {
    this.t += dt;
    const ys = [170, 280, 390];
    if (this.input.consumePress('Digit1')) { this.ports[0] = !this.ports[0]; this.sound?.click?.(); this.fx.ring(667, ys[0], { color: '#22c55e', maxRadius: 42, life: 0.25 }); }
    if (this.input.consumePress('Digit2')) { this.ports[1] = !this.ports[1]; this.sound?.click?.(); this.fx.ring(667, ys[1], { color: '#22c55e', maxRadius: 42, life: 0.25 }); }
    if (this.input.consumePress('Digit3')) { this.ports[2] = !this.ports[2]; this.sound?.click?.(); this.fx.ring(667, ys[2], { color: '#22c55e', maxRadius: 42, life: 0.25 }); }
    if (this.input.consumePress('Space')) {
      for (const p of this.packets) if (!p.dead && this.ports[p.port]) {
        p.dead = true; this.blocked++;
        this.fx.burst(p.x, ys[p.port], { count: 16, colors: ['#22c55e', '#38bdf8', '#ffffff'], speed: 140 });
        this.fx.floatText(p.x, ys[p.port] - 20, 'PURGED', '#22c55e', 13);
      }
      this.sound?.collect?.();
    }
    for (const p of this.packets) {
      if (p.dead) continue;
      p.x += 65 * dt;
      if (this.ports[p.port] && p.x > 640 && p.x < 700) {
        p.dead = true; this.blocked++; this.sound?.collect?.();
        this.fx.burst(p.x, ys[p.port], { count: 14, colors: ['#22c55e', '#86efac'], speed: 120 });
      } else if (p.x >= 800) {
        p.dead = true; this.serverHp -= 25; this.sound?.hit?.();
        this.fx.burst(800, ys[p.port], { count: 20, colors: ['#ef4444', '#facc15'], speed: 160 });
        this.fx.shake(6, 0.2);
        if (this.serverHp <= 0) { this.failGame('Server compromised!'); return; }
      }
    }
    this.reportScore(this.blocked * 250 + this.serverHp);
    if (this.packets.every(p => p.dead)) this.finishStage(this.serverHp >= 75 ? 3 : 2);
  }
  draw(ctx) {
    drawNeonGrid(ctx, this.W, this.H, 95, 'rgba(34,197,94,0.18)', this.t * 25);
    const ys = [170, 280, 390];
    // Core server rack on right
    drawBevelBlock(ctx, 790, 120, 88, 320, '#1e293b', '#0f172a', 10, this.serverHp > 50 ? '#38bdf8' : '#ef4444');
    for (let k = 0; k < 6; k++) {
      ctx.fillStyle = Math.sin(this.t * 8 + k) > 0 ? '#22c55e' : '#38bdf8';
      ctx.fillRect(806, 146 + k * 46, 54, 10);
    }
    for (let i = 0; i < 3; i++) {
      // Data conduit fiber line
      ctx.strokeStyle = this.ports[i] ? 'rgba(34,197,94,0.6)' : 'rgba(56,189,248,0.28)';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(40, ys[i]); ctx.lineTo(790, ys[i]); ctx.stroke();
      drawBevelBlock(ctx, 646, ys[i] - 32, 42, 64, this.ports[i] ? '#22c55e' : '#334155', this.ports[i] ? '#15803d' : '#1e293b', 8, this.ports[i] ? '#86efac' : '#475569');
      ctx.fillStyle = '#ffffff'; ctx.font = '800 12px Inter, sans-serif'; ctx.fillText(`P${i + 1}`, 660, ys[i] + 5);
    }
    for (const p of this.packets) {
      if (p.dead) continue;
      drawOrb(ctx, p.x, ys[p.port], 15, '#fecaca', '#ef4444', '#7f1d1d');
      ctx.fillStyle = '#fef2f2'; ctx.font = '800 10px Inter, sans-serif'; ctx.fillText('!', p.x - 2, ys[p.port] + 4);
    }
    drawGlassHud(ctx, this.W, 'FIREWALL NODE', [
      { label: 'BLOCKED', value: `${this.blocked}/4`, color: '#22c55e' },
      { label: 'SERVER HP', value: `${this.serverHp}%`, color: this.serverHp > 50 ? '#38bdf8' : '#ef4444' }
    ], '1/2/3: FILTER • SPACE: PURGE');
  }
}
export default FirewallNode;
