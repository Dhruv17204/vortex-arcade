import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class SubwaySkateDash extends BaseCanvas2DGame {
  getControls() {
    return 'A/D or Left/Right: Switch 3 Lanes • W/Space: Jump • S/Down: Slide • Grab Magnets & Coins • P: Pause';
  }
  setupWorld() {
    this.lane = 1; // 0,1,2
    this.jump = 0; this.vy = 0; this.slide = 0; this.magnet = 0;
    this.dist = 0; this.coins = 0; this.hp = 3;
    this.items = [];
    for (let i = 1; i <= 20; i++) {
      const z = 500 + i * 210;
      const lane = i % 3;
      this.items.push({ z, lane, kind: i % 4 === 0 ? 'barrier' : (i % 7 === 0 ? 'magnet' : 'coin'), got: false });
    }
  }
  update(dt) {
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) {
      this.lane = Math.max(0, this.lane - 1); this.sound?.click?.();
    }
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) {
      this.lane = Math.min(2, this.lane + 1); this.sound?.click?.();
    }
    if ((this.input.consumePress('Space') || this.input.consumePress('KeyW')) && this.jump === 0) {
      this.vy = 480; this.sound?.jump?.();
    }
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) {
      this.slide = 0.55;
    }
    if (this.slide > 0) this.slide -= dt;
    if (this.magnet > 0) this.magnet -= dt;
    if (this.jump > 0 || this.vy > 0) {
      this.jump += this.vy * dt;
      this.vy -= 1250 * dt;
      if (this.jump <= 0) { this.jump = 0; this.vy = 0; }
    }
    const speed = 360;
    this.dist += speed * dt;
    for (const it of this.items) {
      it.z -= speed * dt;
      if (it.got) continue;
      if (it.kind === 'coin' && this.magnet > 0 && it.z < 240 && it.z > 60) {
        it.lane = this.lane;
      }
      if (Math.abs(it.z - 120) < 28 && it.lane === this.lane) {
        if (it.kind === 'coin') {
          it.got = true; this.coins += 1; this.sound?.collect?.();
        } else if (it.kind === 'magnet') {
          it.got = true; this.magnet = 5; this.sound?.collect?.();
        } else if (it.kind === 'barrier') {
          if (this.jump < 35 && this.slide <= 0) {
            it.got = true; this.hp--; this.sound?.hit?.();
            if (this.hp <= 0) { this.failGame('Wiped out on the tracks!'); return; }
          }
        }
      }
    }
    this.reportScore(Math.round(this.dist * 0.1 + this.coins * 50));
    if (this.dist >= 4600) this.finishStage(this.hp >= 3 ? 3 : 2);
  }
  draw(ctx) {
    ctx.fillStyle = '#0b1120'; ctx.fillRect(0, 0, this.W, this.H);
    const laneY = [220, 315, 410];
    ctx.fillStyle = '#1e293b';
    for (const y of laneY) ctx.fillRect(0, y - 36, this.W, 72);
    for (const it of this.items) {
      if (it.got || it.z < -40 || it.z > this.W + 40) continue;
      const y = laneY[it.lane];
      if (it.kind === 'coin') {
        ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(it.z, y, 10, 0, Math.PI * 2); ctx.fill();
      } else if (it.kind === 'magnet') {
        ctx.fillStyle = '#ec4899'; ctx.fillRect(it.z - 10, y - 10, 20, 20);
      } else {
        ctx.fillStyle = '#ef4444'; ctx.fillRect(it.z - 14, y - 22, 28, 44);
      }
    }
    const py = laneY[this.lane] - this.jump;
    ctx.fillStyle = this.magnet > 0 ? '#f472b6' : '#38bdf8';
    ctx.fillRect(102, py - (this.slide > 0 ? 12 : 24), 36, this.slide > 0 ? 24 : 44);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`SUBWAY SKATE DASH • DIST: ${Math.round(this.dist)}/4600M • COINS: ${this.coins} • HP: ${this.hp}${this.magnet > 0 ? ' • MAGNET!' : ''}`, 20, 30);
  }
}
export default SubwaySkateDash;
