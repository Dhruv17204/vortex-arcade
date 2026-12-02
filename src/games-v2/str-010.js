import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class SpellbookTactics extends BaseCanvas2DGame {
  getControls() {
    return '1: Fireball (Beats Frost) • 2: Frostbolt (Beats Flame) • 3: Arc Shield • Defeat 3 Elemental Foes • P: Pause';
  }
  setupWorld() {
    this.foes = [{ type: 'FROST', hp: 30 }, { type: 'FLAME', hp: 30 }, { type: 'FROST', hp: 30 }];
    this.mana = 100; this.hp = 100; this.defeated = 0;
  }
  cast(spell) {
    if (this.foes.length === 0) return;
    if (spell === 3) { this.hp = Math.min(100, this.hp + 20); this.sound?.score?.(); return; }
    const f = this.foes[0];
    const bonus = (spell === 1 && f.type === 'FROST') || (spell === 2 && f.type === 'FLAME');
    f.hp -= bonus ? 30 : 15;
    this.sound?.score?.();
    if (f.hp <= 0) { this.foes.shift(); this.defeated++; this.sound?.collect?.(); }
  }
  update(dt) {
    this.mana = Math.min(100, this.mana + 12 * dt);
    if (this.input.consumePress('Digit1')) this.cast(1);
    if (this.input.consumePress('Digit2')) this.cast(2);
    if (this.input.consumePress('Digit3')) this.cast(3);
    this.reportScore(this.defeated * 300 + this.hp);
    if (this.foes.length === 0) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#1e1b4b'; ctx.fillRect(0, 0, this.W, this.H);
    if (this.foes.length > 0) {
      const f = this.foes[0];
      ctx.fillStyle = f.type === 'FROST' ? '#38bdf8' : '#f97316';
      ctx.beginPath(); ctx.arc(480, 240, 48, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f8fafc'; ctx.font = '800 18px Inter, sans-serif';
      ctx.fillText(`${f.type} GOLEM (HP ${f.hp})`, 390, 325);
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`SPELLBOOK TACTICS • FOES: ${this.defeated}/3 • 1: FIRE • 2: FROST • 3: SHIELD`, 20, 30);
  }
}
export default SpellbookTactics;
