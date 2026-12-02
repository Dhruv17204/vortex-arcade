import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class SkyfortressAirshipTD extends BaseCanvas2DGame {
  getControls() {
    return '1/2/3: Build Flak Turret on Sky-Deck 1/2/3 • Space: AA Barrage • Down 4 Airships • P: Pause';
  }
  setupWorld() {
    this.turrets = [false, false, false];
    this.scrap = 150; this.kills = 0; this.cd = 0;
    this.ships = [{ x: 80, hp: 30, dead: false }, { x: 200, hp: 30, dead: false }, { x: 320, hp: 30, dead: false }, { x: 440, hp: 30, dead: false }];
  }
  build(i) {
    if (!this.turrets[i] && this.scrap >= 45) { this.scrap -= 45; this.turrets[i] = true; this.sound?.collect?.(); }
  }
  update(dt) {
    if (this.input.consumePress('Digit1')) this.build(0);
    if (this.input.consumePress('Digit2')) this.build(1);
    if (this.input.consumePress('Digit3')) this.build(2);
    if (this.input.consumePress('Space')) {
      const s = this.ships.find(x => !x.dead);
      if (s) { s.hp -= 15; this.sound?.score?.(); if (s.hp <= 0) { s.dead = true; this.kills++; this.sound?.collect?.(); } }
    }
    this.cd -= dt;
    if (this.cd <= 0) {
      this.cd = 0.5;
      const sx = [250, 480, 710];
      for (let i = 0; i < 3; i++) {
        if (!this.turrets[i]) continue;
        const s = this.ships.find(x => !x.dead && Math.abs(x.x - sx[i]) < 150);
        if (s) { s.hp -= 12; if (s.hp <= 0) { s.dead = true; this.kills++; this.sound?.collect?.(); } }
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
    ctx.fillStyle = '#0c4a6e'; ctx.fillRect(0, 0, this.W, this.H);
    const sx = [250, 480, 710];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = this.turrets[i] ? '#facc15' : '#334155';
      ctx.fillRect(sx[i] - 20, 320, 40, 30);
    }
    for (const s of this.ships) {
      if (s.dead) continue;
      ctx.fillStyle = '#ef4444'; ctx.fillRect(s.x - 24, 180, 48, 22);
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`SKYFORTRESS AIRSHIP TD • DOWNED: ${this.kills}/4 • SCRAP: ${this.scrap} • 1/2/3: TURRET • SPACE: AA`, 20, 30);
  }
}
export default SkyfortressAirshipTD;
