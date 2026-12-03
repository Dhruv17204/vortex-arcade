import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class DungeonKeeperTraps extends BaseCanvas2DGame {
  getControls() {
    return '1/2/3: Arm Spike/Saw/Frost Trap at Zone 1/2/3 • Space: Trigger All Traps • Stop Adventurers • P: Pause';
  }
  setupWorld() {
    this.traps = [false, false, false];
    this.mana = 150; this.stopped = 0; this.t = 0;
    this.heroes = [{ x: 100, hp: 30, dead: false }, { x: 240, hp: 30, dead: false }, { x: 360, hp: 30, dead: false }];
  }
  arm(i) {
    if (!this.traps[i] && this.mana >= 40) {
      this.mana -= 40; this.traps[i] = true; this.sound?.collect?.();
      const zx = [200, 440, 680][i];
      this.fx.ring(zx, 318, { color: '#a855f7', maxRadius: 48, life: 0.35 });
    }
  }
  update(dt) {
    this.t += dt;
    if (this.input.consumePress('Digit1')) this.arm(0);
    if (this.input.consumePress('Digit2')) this.arm(1);
    if (this.input.consumePress('Digit3')) this.arm(2);
    if (this.input.consumePress('Space')) {
      for (const h of this.heroes) {
        if (h.dead) continue;
        const zone = h.x < 320 ? 0 : (h.x < 560 ? 1 : 2);
        if (this.traps[zone]) {
          h.hp -= 30;
          this.fx.burst(h.x, 290, { count: 16, colors: ['#c084fc', '#facc15', '#38bdf8'], speed: 150 });
          if (h.hp <= 0) { h.dead = true; this.stopped++; this.sound?.collect?.(); }
        }
      }
    }
    for (const h of this.heroes) {
      if (h.dead) continue;
      h.x += 58 * dt;
      const zone = h.x < 320 ? 0 : (h.x < 560 ? 1 : 2);
      if (this.traps[zone]) {
        h.hp -= 12 * dt;
        if (h.hp <= 0) {
          h.dead = true; this.stopped++; this.sound?.collect?.();
          this.fx.burst(h.x, 290, { count: 14, colors: ['#a855f7', '#facc15'], speed: 120 });
        }
      }
      if (h.x >= 840) { this.failGame('Vault looted by adventurers!'); return; }
    }
    this.reportScore(this.stopped * 300 + this.mana);
    if (this.stopped >= 3) this.finishStage(3);
  }
  draw(ctx) {
    // Torchlit dungeon corridor
    const bg = ctx.createLinearGradient(0, 0, 0, this.H);
    bg.addColorStop(0, '#0f0718'); bg.addColorStop(0.65, '#1e102e'); bg.addColorStop(1, '#090410');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, this.W, this.H);
    for (let x = 80; x < 920; x += 180) {
      drawBevelBlock(ctx, x, 90, 26, 220, '#332145', '#1c1129', 4);
      const glow = ctx.createRadialGradient(x + 13, 145, 2, x + 13, 145, 52 + Math.sin(this.t * 10 + x) * 4);
      glow.addColorStop(0, 'rgba(251,146,60,0.65)'); glow.addColorStop(1, 'rgba(251,146,60,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x + 13, 145, 56, 0, Math.PI * 2); ctx.fill();
    }
    drawBevelBlock(ctx, 0, 326, this.W, 214, '#29193a', '#140b1e', 0);
    // Vault door
    drawBevelBlock(ctx, 836, 210, 48, 116, '#eab308', '#a16207', 6, '#fef08a');
    const zx = [200, 440, 680];
    const names = ['1: SPIKES', '2: SAWBLADE', '3: FROST'];
    for (let i = 0; i < 3; i++) {
      drawBevelBlock(ctx, zx[i] - 54, 308, 108, 22, this.traps[i] ? '#9333ea' : '#334155', this.traps[i] ? '#581c87' : '#1e293b', 4, this.traps[i] ? '#e9d5ff' : '#475569');
      if (this.traps[i]) {
        ctx.fillStyle = i === 2 ? '#38bdf8' : '#e2e8f0';
        for (let k = -36; k <= 36; k += 18) {
          ctx.beginPath(); ctx.moveTo(zx[i] + k - 6, 308); ctx.lineTo(zx[i] + k, 294); ctx.lineTo(zx[i] + k + 6, 308); ctx.fill();
        }
      }
      ctx.fillStyle = '#cbd5e1'; ctx.font = '700 11px Inter, sans-serif'; ctx.fillText(names[i], zx[i] - 32, 348);
    }
    for (const h of this.heroes) {
      if (h.dead) continue;
      drawCharacterSprite(ctx, h.x, 308, { scale: 1, bodyCol: '#ca8a04', trimCol: '#fef08a', skinCol: '#fde68a', facing: 1, walkPhase: this.t * 8, hat: 'helmet' });
      ctx.fillStyle = '#0f172a'; ctx.fillRect(h.x - 14, 240, 28, 5);
      ctx.fillStyle = '#facc15'; ctx.fillRect(h.x - 13, 241, 26 * Math.max(0, h.hp / 30), 3);
    }
    drawGlassHud(ctx, this.W, 'DUNGEON KEEPER', [
      { label: 'STOPPED', value: `${this.stopped}/3`, color: '#22c55e' },
      { label: 'MANA', value: `${Math.round(this.mana)}`, color: '#c084fc' }
    ], '1/2/3: ARM • SPACE: TRIGGER');
  }
}
export default DungeonKeeperTraps;
