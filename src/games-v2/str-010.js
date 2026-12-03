import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawOrb, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class SpellbookTactics extends BaseCanvas2DGame {
  getControls() {
    return '1: Fireball (Beats Frost) • 2: Frostbolt (Beats Flame) • 3: Arc Shield • Defeat 3 Elemental Foes • P: Pause';
  }
  setupWorld() {
    this.foes = [{ type: 'FROST', hp: 30 }, { type: 'FLAME', hp: 30 }, { type: 'FROST', hp: 30 }];
    this.mana = 100; this.hp = 100; this.defeated = 0; this.t = 0;
  }
  cast(spell) {
    if (this.foes.length === 0) return;
    if (spell === 3) {
      this.hp = Math.min(100, this.hp + 20); this.sound?.score?.();
      this.fx.ring(480, 240, { color: '#a855f7', maxRadius: 72, life: 0.35 });
      return;
    }
    const f = this.foes[0];
    const bonus = (spell === 1 && f.type === 'FROST') || (spell === 2 && f.type === 'FLAME');
    const dmg = bonus ? 30 : 15;
    f.hp -= dmg;
    this.sound?.score?.();
    this.fx.burst(480, 240, { count: bonus ? 24 : 12, colors: spell === 1 ? ['#f97316', '#facc15'] : ['#38bdf8', '#e0f2fe'], speed: 170 });
    this.fx.floatText(480, 180, bonus ? `CRIT -${dmg}!` : `-${dmg}`, bonus ? '#facc15' : '#e2e8f0', 16);
    if (f.hp <= 0) {
      this.foes.shift(); this.defeated++; this.sound?.collect?.();
      this.fx.ring(480, 240, { color: '#facc15', maxRadius: 85, life: 0.4 });
    }
  }
  update(dt) {
    this.t += dt;
    this.mana = Math.min(100, this.mana + 12 * dt);
    if (this.input.consumePress('Digit1')) this.cast(1);
    if (this.input.consumePress('Digit2')) this.cast(2);
    if (this.input.consumePress('Digit3')) this.cast(3);
    this.reportScore(this.defeated * 300 + this.hp);
    if (this.foes.length === 0) this.finishStage(3);
  }
  draw(ctx) {
    drawSky(ctx, this.W, this.H, '#0f0a2b', '#1e1b4b', '#312e81', { time: this.t, stars: 40 });
    // Arcane summoning circle
    ctx.save(); ctx.translate(480, 250); ctx.rotate(this.t * 0.45);
    ctx.strokeStyle = 'rgba(167,139,250,0.4)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 128, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 96, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 96, Math.sin(a) * 96); ctx.lineTo(Math.cos(a + Math.PI * 2 / 3) * 96, Math.sin(a + Math.PI * 2 / 3) * 96); ctx.stroke();
    }
    ctx.restore();
    if (this.foes.length > 0) {
      const f = this.foes[0];
      const bob = Math.sin(this.t * 3.5) * 8;
      if (f.type === 'FROST') drawOrb(ctx, 480, 236 + bob, 50, '#e0f2fe', '#38bdf8', '#0369a1');
      else drawOrb(ctx, 480, 236 + bob, 50, '#fef08a', '#f97316', '#9a3412');
      // Golem eyes & HP bar
      ctx.fillStyle = '#0f172a'; ctx.fillRect(462, 224 + bob, 10, 12); ctx.fillRect(488, 224 + bob, 10, 12);
      ctx.fillStyle = '#0f172a'; ctx.fillRect(420, 305, 120, 10);
      ctx.fillStyle = f.type === 'FROST' ? '#38bdf8' : '#f97316';
      ctx.fillRect(422, 307, 116 * Math.max(0, f.hp / 30), 6);
      ctx.fillStyle = '#f8fafc'; ctx.font = '800 17px Inter, sans-serif';
      ctx.fillText(`${f.type} GOLEM (HP ${f.hp})`, 392, 342);
    }
    // Spellbar cards at bottom
    const spells = [['1: FIREBALL', '#ef4444', '#991b1b'], ['2: FROSTBOLT', '#38bdf8', '#075985'], ['3: ARC SHIELD', '#a855f7', '#581c87']];
    for (let i = 0; i < 3; i++) {
      drawBevelBlock(ctx, 210 + i * 190, 412, 160, 52, spells[i][1], spells[i][2], 10);
      ctx.fillStyle = '#ffffff'; ctx.font = '800 13px Inter, sans-serif'; ctx.fillText(spells[i][0], 236 + i * 190, 443);
    }
    drawGlassHud(ctx, this.W, 'SPELLBOOK TACTICS', [
      { label: 'FOES', value: `${this.defeated}/3`, color: '#22c55e' },
      { label: 'SHIELD', value: `${this.hp}%`, color: '#c084fc' }
    ], '1: FIRE • 2: FROST • 3: SHIELD');
  }
}
export default SpellbookTactics;
