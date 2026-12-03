import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class VikingLongboatRaid extends BaseCanvas2DGame {
  getControls() {
    return 'W/S: Steer Longboat • Space: Row Boost • E: Disembark & Raid Village • P: Pause';
  }
  setupWorld() {
    this.bx = 100; this.by = 270; this.boost = 0; this.loot = 0; this.t = 0;
    this.villages = [{ x: 780, y: 160, raided: false }, { x: 800, y: 380, raided: false }];
  }
  update(dt) {
    this.t += dt;
    const my = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    this.by = Math.max(80, Math.min(460, this.by + my * 240 * dt));
    if (this.input.consumePress('Space')) {
      this.boost = 0.6; this.sound?.score?.();
      this.fx.burst(this.bx - 28, this.by, { count: 12, colors: ['#e0f2fe', '#38bdf8'], speed: 120 });
    }
    if (this.boost > 0) this.boost -= dt;
    this.bx = Math.min(820, this.bx + (this.boost > 0 ? 240 : 120) * dt);
    this.fx.trail(this.bx - 26, this.by, { color: '#7dd3fc', size: 6, life: 0.25 });
    if (this.input.consumePress('KeyE') || this.bx >= 750) {
      for (const v of this.villages) {
        if (!v.raided && Math.hypot(v.x - this.bx, v.y - this.by) < 120) {
          v.raided = true; this.loot += 400; this.bx = 100; this.sound?.collect?.();
          this.fx.burst(v.x, v.y, { count: 26, colors: ['#facc15', '#f97316', '#ffffff'], speed: 180 });
          this.fx.floatText(v.x, v.y - 36, '+400 LOOT!', '#facc15', 16);
        }
      }
    }
    this.reportScore(this.loot);
    if (this.villages.every(v => v.raided)) this.finishStage(3);
  }
  draw(ctx) {
    const sea = ctx.createLinearGradient(0, 0, 740, this.H);
    sea.addColorStop(0, '#082f49'); sea.addColorStop(0.5, '#0369a1'); sea.addColorStop(1, '#0c4a6e');
    ctx.fillStyle = sea; ctx.fillRect(0, 0, this.W, this.H);
    // Fjord wave crests
    ctx.strokeStyle = 'rgba(186,230,253,0.28)'; ctx.lineWidth = 2;
    for (let y = 75; y < 510; y += 55) {
      const off = (this.t * 40 + y * 3) % 90;
      for (let x = -off; x < 720; x += 90) {
        ctx.beginPath(); ctx.arc(x, y, 16, 0.2, Math.PI - 0.2); ctx.stroke();
      }
    }
    // Coastal meadow shore & sandy beach
    drawBevelBlock(ctx, 736, 0, 224, this.H, '#15803d', '#14532d', 0);
    ctx.fillStyle = '#eab308'; ctx.fillRect(722, 0, 18, this.H);
    for (const v of this.villages) {
      drawBevelBlock(ctx, v.x - 28, v.y - 24, 56, 48, v.raided ? '#475569' : '#d97706', v.raided ? '#1e293b' : '#78350f', 6);
      // Longhouse pitched roof
      ctx.fillStyle = v.raided ? '#334155' : '#f59e0b';
      ctx.beginPath(); ctx.moveTo(v.x - 32, v.y - 24); ctx.lineTo(v.x, v.y - 44); ctx.lineTo(v.x + 32, v.y - 24); ctx.closePath(); ctx.fill();
    }
    // Viking longboat hull, oars, dragon prow & shields
    const row = Math.sin(this.t * (this.boost > 0 ? 18 : 10)) * 6;
    ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2.5;
    for (let ox = -14; ox <= 14; ox += 14) {
      ctx.beginPath(); ctx.moveTo(this.bx + ox, this.by - 12); ctx.lineTo(this.bx + ox - row, this.by - 24); ctx.moveTo(this.bx + ox, this.by + 12); ctx.lineTo(this.bx + ox - row, this.by + 24); ctx.stroke();
    }
    drawBevelBlock(ctx, this.bx - 30, this.by - 13, 60, 26, '#b45309', '#78350f', 12, '#f59e0b');
    drawOrb(ctx, this.bx - 8, this.by, 7, '#fef08a', '#ef4444', '#7f1d1d');
    drawOrb(ctx, this.bx + 8, this.by, 7, '#bae6fd', '#0284c7', '#0c4a6e');
    drawGlassHud(ctx, this.W, 'VIKING LONGBOAT RAID', [
      { label: 'LOOT', value: `${this.loot}/800`, color: '#facc15' },
      { label: 'OARS', value: this.boost > 0 ? 'BOOSTING' : 'CRUISE', color: '#38bdf8' }
    ], 'W/S: STEER • SPACE: BOOST • E: RAID');
  }
}
export default VikingLongboatRaid;
