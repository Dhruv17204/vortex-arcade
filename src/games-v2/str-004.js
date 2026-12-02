import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class MechaBastionGrid extends BaseCanvas2DGame {
  getControls() {
    return '1/2/3: Deploy Mecha Unit on Lane 1/2/3 • Space: Overcharge Salvo • Stop Kaiju Wave • P: Pause';
  }
  setupWorld() {
    this.mechs = [false, false, false];
    this.energy = 150; this.kills = 0; this.cd = 0;
    this.kaiju = [
      { lane: 0, x: 860, hp: 40, dead: false },
      { lane: 1, x: 920, hp: 40, dead: false },
      { lane: 2, x: 880, hp: 40, dead: false }
    ];
  }
  deploy(lane) {
    if (!this.mechs[lane] && this.energy >= 40) {
      this.energy -= 40; this.mechs[lane] = true; this.sound?.collect?.();
    }
  }
  update(dt) {
    if (this.input.consumePress('Digit1')) this.deploy(0);
    if (this.input.consumePress('Digit2')) this.deploy(1);
    if (this.input.consumePress('Digit3')) this.deploy(2);
    if (this.input.consumePress('Space')) {
      for (const k of this.kaiju) if (!k.dead) k.hp -= 15;
      this.sound?.score?.();
    }
    this.cd -= dt;
    if (this.cd <= 0) {
      this.cd = 0.5;
      for (const k of this.kaiju) {
        if (!k.dead && this.mechs[k.lane]) k.hp -= 14;
      }
    }
    for (const k of this.kaiju) {
      if (k.dead) continue;
      if (k.hp <= 0) { k.dead = true; this.kills++; this.sound?.collect?.(); continue; }
      k.x -= 48 * dt;
      if (k.x < 100) { this.failGame('Kaiju breached the grid!'); return; }
    }
    this.reportScore(this.kills * 250 + this.energy);
    if (this.kills >= 3) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, this.W, this.H);
    const ys = [170, 280, 390];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = '#1e293b'; ctx.fillRect(80, ys[i] - 32, 800, 64);
      if (this.mechs[i]) { ctx.fillStyle = '#38bdf8'; ctx.fillRect(130, ys[i] - 20, 40, 40); }
    }
    for (const k of this.kaiju) {
      if (k.dead) continue;
      ctx.fillStyle = '#ef4444'; ctx.fillRect(k.x - 18, ys[k.lane] - 22, 36, 44);
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`MECHA BASTION GRID • KILLS: ${this.kills}/3 • ENERGY: ${this.energy} • 1/2/3: DEPLOY • SPACE: OVERCHARGE`, 20, 30);
  }
}
export default MechaBastionGrid;
