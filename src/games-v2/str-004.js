import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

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
      this.fx.burst(150, [170, 280, 390][lane], { count: 14, colors: ['#38bdf8', '#facc15'], speed: 140 });
    }
  }
  update(dt) {
    if (this.input.consumePress('Digit1')) this.deploy(0);
    if (this.input.consumePress('Digit2')) this.deploy(1);
    if (this.input.consumePress('Digit3')) this.deploy(2);
    if (this.input.consumePress('Space')) {
      for (const k of this.kaiju) {
        if (!k.dead) {
          k.hp -= 15;
          this.fx.burst(k.x, [170, 280, 390][k.lane], { count: 10, colors: ['#facc15', '#38bdf8'], speed: 120 });
        }
      }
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
      if (k.hp <= 0) {
        k.dead = true; this.kills++; this.sound?.collect?.();
        this.fx.burst(k.x, [170, 280, 390][k.lane], { count: 18, colors: ['#ef4444', '#facc15'], speed: 170 });
        continue;
      }
      k.x -= 48 * dt;
      if (k.x < 100) { this.failGame('Kaiju breached the grid!'); return; }
    }
    this.reportScore(this.kills * 250 + this.energy);
    if (this.kills >= 3) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#060913'; ctx.fillRect(0, 0, this.W, this.H);
    drawNeonGrid(ctx, this.W, this.H, 60, 'rgba(56, 189, 248, 0.14)', 0);

    const ys = [170, 280, 390];
    for (let i = 0; i < 3; i++) {
      drawBevelBlock(ctx, 80, ys[i] - 32, 800, 64, '#1e293b', '#0f172a', 8, '#334155');
      if (this.mechs[i]) {
        drawBevelBlock(ctx, 128, ys[i] - 22, 44, 44, '#38bdf8', '#0284c7', 8, '#bae6fd');
        drawOrb(ctx, 150, ys[i], 8, '#ffffff', '#facc15', '#ea580c');
      }
    }
    for (const k of this.kaiju) {
      if (k.dead) continue;
      drawBevelBlock(ctx, k.x - 20, ys[k.lane] - 24, 40, 48, '#ef4444', '#7f1d1d', 8, '#fca5a5');
    }

    drawGlassHud(ctx, this.W, 'MECHA BASTION GRID', [
      { label: 'KILLS', value: `${this.kills}/3`, color: '#ef4444' },
      { label: 'ENERGY', value: `${this.energy}`, color: '#38bdf8' }
    ], '1/2/3: DEPLOY MECH • SPACE: SALVO');
  }
}
export default MechaBastionGrid;
