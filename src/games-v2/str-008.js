import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class DungeonKeeperTraps extends BaseCanvas2DGame {
  getControls() {
    return '1/2/3: Arm Spike/Saw/Frost Trap at Zone 1/2/3 • Space: Trigger All Traps • Stop Adventurers • P: Pause';
  }
  setupWorld() {
    this.traps = [false, false, false];
    this.mana = 150; this.stopped = 0;
    this.heroes = [{ x: 100, hp: 30, dead: false }, { x: 240, hp: 30, dead: false }, { x: 360, hp: 30, dead: false }];
  }
  arm(i) {
    if (!this.traps[i] && this.mana >= 40) { this.mana -= 40; this.traps[i] = true; this.sound?.collect?.(); }
  }
  update(dt) {
    if (this.input.consumePress('Digit1')) this.arm(0);
    if (this.input.consumePress('Digit2')) this.arm(1);
    if (this.input.consumePress('Digit3')) this.arm(2);
    if (this.input.consumePress('Space')) {
      for (const h of this.heroes) {
        if (h.dead) continue;
        const zone = h.x < 320 ? 0 : (h.x < 560 ? 1 : 2);
        if (this.traps[zone]) { h.hp -= 30; if (h.hp <= 0) { h.dead = true; this.stopped++; this.sound?.collect?.(); } }
      }
    }
    for (const h of this.heroes) {
      if (h.dead) continue;
      h.x += 58 * dt;
      const zone = h.x < 320 ? 0 : (h.x < 560 ? 1 : 2);
      if (this.traps[zone]) { h.hp -= 12 * dt; if (h.hp <= 0) { h.dead = true; this.stopped++; this.sound?.collect?.(); } }
      if (h.x >= 840) { this.failGame('Vault looted by adventurers!'); return; }
    }
    this.reportScore(this.stopped * 300 + this.mana);
    if (this.stopped >= 3) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#180d1c'; ctx.fillRect(0, 0, this.W, this.H);
    const zx = [200, 440, 680];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = this.traps[i] ? '#a855f7' : '#334155';
      ctx.fillRect(zx[i] - 50, 310, 100, 18);
    }
    for (const h of this.heroes) {
      if (h.dead) continue;
      ctx.fillStyle = '#facc15'; ctx.fillRect(h.x - 12, 270, 24, 38);
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`DUNGEON KEEPER: TRAPS • STOPPED: ${this.stopped}/3 • MANA: ${this.mana} • 1/2/3: ARM TRAP • SPACE: TRIGGER`, 20, 30);
  }
}
export default DungeonKeeperTraps;
