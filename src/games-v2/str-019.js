import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class VikingLongboatRaid extends BaseCanvas2DGame {
  getControls() {
    return 'W/S: Steer Longboat • Space: Row Boost • E: Disembark & Raid Village • P: Pause';
  }
  setupWorld() {
    this.bx = 100; this.by = 270; this.boost = 0; this.loot = 0;
    this.villages = [{ x: 780, y: 160, raided: false }, { x: 800, y: 380, raided: false }];
  }
  update(dt) {
    const my = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    this.by = Math.max(80, Math.min(460, this.by + my * 240 * dt));
    if (this.input.consumePress('Space')) { this.boost = 0.6; this.sound?.score?.(); }
    if (this.boost > 0) this.boost -= dt;
    this.bx = Math.min(820, this.bx + (this.boost > 0 ? 240 : 120) * dt);
    if (this.input.consumePress('KeyE') || this.bx >= 750) {
      for (const v of this.villages) {
        if (!v.raided && Math.hypot(v.x - this.bx, v.y - this.by) < 120) {
          v.raided = true; this.loot += 400; this.bx = 100; this.sound?.collect?.();
        }
      }
    }
    this.reportScore(this.loot);
    if (this.villages.every(v => v.raided)) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#0c4a6e'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#15803d'; ctx.fillRect(740, 0, 220, this.H);
    for (const v of this.villages) {
      ctx.fillStyle = v.raided ? '#475569' : '#f59e0b';
      ctx.fillRect(v.x - 24, v.y - 24, 48, 48);
    }
    ctx.fillStyle = '#b45309'; ctx.fillRect(this.bx - 24, this.by - 12, 48, 24);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`VIKING LONGBOAT RAID • LOOT: ${this.loot}/800 • W/S: STEER • SPACE: ROW BOOST • E: RAID`, 20, 30);
  }
}
export default VikingLongboatRaid;
