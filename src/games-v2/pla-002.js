import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class ClockworkSpireAscent extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Run • Space/W: Wall-Jump • F: Grapple Hook • E: Pocket Watch Time-Slow • Reach Summit • P: Pause';
  }
  setupWorld() {
    this.px = 200; this.py = 440; this.vx = 0; this.vy = 0; this.slow = 0;
    this.plats = [{ x: 100, y: 460, w: 300 }, { x: 460, y: 360, w: 280 }, { x: 180, y: 250, w: 260 }, { x: 420, y: 140, w: 280 }];
  }
  update(dt) {
    if (this.slow > 0) this.slow -= dt;
    if (this.input.consumePress('KeyE')) this.slow = 3.0;
    const tScale = this.slow > 0 ? 0.5 : 1.0;
    const move = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.px = Math.max(40, Math.min(this.W - 40, this.px + move * 240 * dt));
    if (this.input.consumePress('Space') || this.input.consumePress('KeyW')) { this.vy = -440; if (this.sound?.jump) this.sound.jump(); }
    if (this.input.consumePress('KeyF')) { this.vy = -520; if (this.sound?.jump) this.sound.jump(); }
    this.vy += 880 * dt * tScale; this.py += this.vy * dt * tScale;
    for (const p of this.plats) {
      if (this.px > p.x && this.px < p.x + p.w && this.py >= p.y - 16 && this.py <= p.y + 10 && this.vy >= 0) {
        this.py = p.y - 16; this.vy = 0;
      }
    }
    if (this.py > this.H) { this.py = 440; this.px = 200; this.vy = 0; }
    this.reportScore(Math.max(0, Math.round(460 - this.py) * 3));
    if (this.py <= 130 && this.px > 420) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#1e1b4b'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#d97706'; for (const p of this.plats) ctx.fillRect(p.x, p.y, p.w, 16);
    ctx.fillStyle = '#4ade80'; ctx.fillRect(540, 95, 40, 45);
    ctx.fillStyle = this.slow > 0 ? '#38bdf8' : '#facc15'; ctx.fillRect(this.px - 12, this.py - 16, 24, 32);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`CLOCKWORK SPIRE • ALT: ${Math.max(0, Math.round(460 - this.py))}M • E: TIME-SLOW (${this.slow > 0 ? 'ON' : 'OFF'})`, 20, 30);
  }
}
export default ClockworkSpireAscent;
