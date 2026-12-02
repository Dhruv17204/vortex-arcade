import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class SpikeVault extends BaseCanvas2DGame {
  getControls() {
    return 'Space/W/Click: Rhythm Jump • Time Jumps Over Spikes & Sawblades • Reach 3200m • P: Pause';
  }
  setupWorld() {
    this.py = 390; this.vy = 0; this.dist = 0; this.hp = 3; this.combo = 0;
    this.obstacles = [];
    for (let i = 1; i <= 16; i++) {
      this.obstacles.push({
        x: 420 + i * 210,
        kind: i % 3 === 0 ? 'saw' : 'spike',
        cleared: false,
        hit: false
      });
    }
  }
  update(dt) {
    if ((this.input.consumePress('Space') || this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) && this.py >= 389) {
      this.vy = -510;
      this.sound?.jump?.();
    }
    this.vy += 1350 * dt;
    this.py = Math.min(390, this.py + this.vy * dt);
    if (this.py === 390) this.vy = 0;

    const speed = 310;
    this.dist += speed * dt;
    for (const o of this.obstacles) {
      o.x -= speed * dt;
      if (!o.hit && Math.abs(o.x - 160) < 22) {
        const hitY = o.kind === 'saw' ? 348 : 362;
        if (this.py > hitY) {
          o.hit = true;
          this.hp--;
          this.combo = 0;
          this.sound?.hit?.();
          if (this.hp <= 0) { this.failGame('Hit by spikes!'); return; }
        }
      }
      if (!o.cleared && o.x < 130) {
        o.cleared = true;
        if (!o.hit) { this.combo++; this.sound?.score?.(); }
      }
    }
    this.reportScore(Math.round(this.dist * 0.2 + this.combo * 40));
    if (this.dist >= 3400) this.finishStage(this.hp >= 3 ? 3 : 2);
  }
  draw(ctx) {
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 390, this.W, 150);
    for (const o of this.obstacles) {
      if (o.x < -30 || o.x > this.W + 30) continue;
      if (o.kind === 'spike') {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.moveTo(o.x - 16, 390); ctx.lineTo(o.x, 352); ctx.lineTo(o.x + 16, 390); ctx.closePath(); ctx.fill();
      } else {
        ctx.fillStyle = '#f97316';
        ctx.beginPath(); ctx.arc(o.x, 368, 20, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(144, this.py - 32, 32, 32);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`SPIKE VAULT • DIST: ${Math.round(this.dist)}/3400M • COMBO: ${this.combo} • HP: ${this.hp}`, 20, 30);
  }
}
export default SpikeVault;
