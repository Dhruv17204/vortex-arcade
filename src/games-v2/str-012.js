import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class SkyfortressAirshipTD extends BaseCanvas2DGame {
  getControls() {
    return '1/2/3: Build Flak Turret on Sky-Deck 1/2/3 • Space: AA Barrage • Down 4 Airships • P: Pause';
  }
  setupWorld() {
    this.turrets = [false, false, false];
    this.scrap = 150; this.kills = 0; this.cd = 0; this.t = 0; this.shots = [];
    this.ships = [{ x: 80, hp: 30, dead: false }, { x: 200, hp: 30, dead: false }, { x: 320, hp: 30, dead: false }, { x: 440, hp: 30, dead: false }];
  }
  build(i) {
    if (!this.turrets[i] && this.scrap >= 45) {
      this.scrap -= 45; this.turrets[i] = true; this.sound?.collect?.();
      const sx = [250, 480, 710][i];
      this.fx.burst(sx, 330, { count: 14, colors: ['#facc15', '#f8fafc'], speed: 120 });
    }
  }
  update(dt) {
    this.t += dt;
    this.shots = this.shots.filter(s => { s.life -= dt; return s.life > 0; });
    if (this.input.consumePress('Digit1')) this.build(0);
    if (this.input.consumePress('Digit2')) this.build(1);
    if (this.input.consumePress('Digit3')) this.build(2);
    if (this.input.consumePress('Space')) {
      const s = this.ships.find(x => !x.dead);
      if (s) {
        s.hp -= 15; this.sound?.score?.();
        this.shots.push({ x1: 860, y1: 310, x2: s.x, y2: 185, life: 0.18 });
        this.fx.burst(s.x, 185, { count: 14, colors: ['#facc15', '#f97316'], speed: 130 });
        if (s.hp <= 0) { s.dead = true; this.kills++; this.sound?.collect?.(); this.fx.shake(5, 0.2); }
      }
    }
    this.cd -= dt;
    if (this.cd <= 0) {
      this.cd = 0.5;
      const sx = [250, 480, 710];
      for (let i = 0; i < 3; i++) {
        if (!this.turrets[i]) continue;
        const s = this.ships.find(x => !x.dead && Math.abs(x.x - sx[i]) < 150);
        if (s) {
          s.hp -= 12;
          this.shots.push({ x1: sx[i], y1: 320, x2: s.x, y2: 185, life: 0.15 });
          this.fx.burst(s.x, 185, { count: 10, colors: ['#fb923c', '#facc15'], speed: 110 });
          if (s.hp <= 0) { s.dead = true; this.kills++; this.sound?.collect?.(); }
        }
      }
    }
    for (const s of this.ships) {
      if (s.dead) continue;
      s.x += 48 * dt;
      if (s.x >= 880) { this.failGame('Airship breached the skyfortress!'); return; }
    }
    this.reportScore(this.kills * 250 + this.scrap);
    if (this.kills >= 4) this.finishStage(3);
  }
  draw(ctx) {
    drawSky(ctx, this.W, this.H, '#082f49', '#0369a1', '#7dd3fc', { time: this.t, sun: { x: 810, y: 110, r: 34, color: '#fef08a' }, clouds: 6 });
    drawParallaxHills(ctx, this.W, this.H, this.t * 16, [
      { y: 410, amp: 24, freq: 0.008, color: 'rgba(224,242,254,0.22)' },
      { y: 455, amp: 16, freq: 0.015, color: 'rgba(248,250,252,0.3)' }
    ]);
    // Skyfortress floating deck
    drawBevelBlock(ctx, 130, 348, 770, 56, '#475569', '#1e293b', 12, '#94a3b8');
    drawBevelBlock(ctx, 845, 290, 52, 62, '#64748b', '#334155', 6);
    const sx = [250, 480, 710];
    for (let i = 0; i < 3; i++) {
      drawBevelBlock(ctx, sx[i] - 24, 322, 48, 28, this.turrets[i] ? '#facc15' : '#334155', this.turrets[i] ? '#ca8a04' : '#1e293b', 5);
      if (this.turrets[i]) {
        ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(sx[i], 322); ctx.lineTo(sx[i] - 12, 298); ctx.stroke();
      }
      ctx.fillStyle = '#e2e8f0'; ctx.font = '800 11px Inter, sans-serif'; ctx.fillText(`DECK ${i + 1}`, sx[i] - 20, 382);
    }
    for (const sh of this.shots) {
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(sh.x1, sh.y1); ctx.lineTo(sh.x2, sh.y2); ctx.stroke();
    }
    for (const s of this.ships) {
      if (s.dead) continue;
      const bob = Math.sin(this.t * 3 + s.x * 0.02) * 4;
      // Zeppelin balloon & gondola
      ctx.fillStyle = '#b91c1c'; ctx.beginPath(); ctx.ellipse(s.x, 180 + bob, 32, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f87171'; ctx.beginPath(); ctx.ellipse(s.x - 4, 175 + bob, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
      drawBevelBlock(ctx, s.x - 14, 196 + bob, 28, 10, '#475569', '#1e293b', 3);
      ctx.fillStyle = '#0f172a'; ctx.fillRect(s.x - 18, 152 + bob, 36, 5);
      ctx.fillStyle = '#facc15'; ctx.fillRect(s.x - 17, 153 + bob, 34 * (s.hp / 30), 3);
    }
    drawGlassHud(ctx, this.W, 'SKYFORTRESS AIRSHIP TD', [
      { label: 'DOWNED', value: `${this.kills}/4`, color: '#22c55e' },
      { label: 'SCRAP', value: `${this.scrap}`, color: '#facc15' }
    ], '1/2/3: TURRET • SPACE: AA');
  }
}
export default SkyfortressAirshipTD;
