import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class MedBayDirector extends BaseCanvas2DGame {
  getControls() {
    return '1: Route to Triage • 2: Route to Diagnostics • 3: Route to Isolation (Outbreak) • Space: Dispatch Staff • P: Pause';
  }
  setupWorld() {
    this.patients = [
      { id: 1, need: 1, hp: 100 },
      { id: 2, need: 2, hp: 100 },
      { id: 3, need: 3, hp: 100 },
      { id: 4, need: 1, hp: 100 }
    ];
    this.treated = 0; this.staffBoost = 0; this.score = 0;
  }
  route(bay) {
    if (this.patients.length === 0) return;
    const p = this.patients[0];
    if (p.need === bay) {
      this.patients.shift();
      this.treated++; this.score += 150 + (this.staffBoost > 0 ? 50 : 0);
      this.fx.burst(215 + (bay - 1) * 260, 340, { count: 16, colors: ['#4ade80', '#38bdf8', '#ffffff'], speed: 150 });
      this.fx.floatText(215 + (bay - 1) * 260, 270, 'TREATED!', '#4ade80', 18);
      this.sound?.collect?.();
    } else {
      p.hp -= 20; this.sound?.hit?.();
      this.fx.burst(480, 170, { count: 10, colors: ['#ef4444'], speed: 110 });
    }
  }
  update(dt) {
    if (this.input.consumePress('Digit1')) this.route(1);
    if (this.input.consumePress('Digit2')) this.route(2);
    if (this.input.consumePress('Digit3')) this.route(3);
    if (this.input.consumePress('Space')) {
      this.staffBoost = 4; this.sound?.score?.();
      this.fx.ring(480, 270, { color: '#38bdf8', maxRadius: 220, life: 0.45 });
    }
    if (this.staffBoost > 0) this.staffBoost -= dt;
    for (const p of this.patients) {
      p.hp -= (this.staffBoost > 0 ? 2.5 : 5.5) * dt;
      if (p.hp <= 0) { this.failGame('Patient critical overload!'); return; }
    }
    this.reportScore(this.score);
    if (this.patients.length === 0) this.finishStage(3);
  }
  draw(ctx) {
    // High-Tech Clinical MedBay Floor
    ctx.fillStyle = '#071324'; ctx.fillRect(0, 0, this.W, this.H);
    drawNeonGrid(ctx, this.W, this.H, 60, 'rgba(56, 189, 248, 0.14)', 0);

    const bays = ['1: TRIAGE', '2: DIAGNOSTICS', '3: ISOLATION'];
    const cols = ['#22c55e', '#38bdf8', '#f59e0b'];
    const need = this.patients[0]?.need || 0;
    for (let i = 0; i < 3; i++) {
      const bx = 110 + i * 260;
      const active = need === i + 1;
      drawBevelBlock(ctx, bx, 285, 210, 130, '#334155', '#0f172a', 12, active ? '#4ade80' : cols[i]);
      drawOrb(ctx, bx + 105, 368, 16, '#ffffff', cols[i], '#0f172a');
      ctx.fillStyle = '#f8fafc'; ctx.font = '800 16px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(bays[i], bx + 105, 326);
    }
    ctx.textAlign = 'left';

    if (this.patients.length > 0) {
      const p = this.patients[0];
      const lbl = ['TRIAGE', 'DIAGNOSTICS', 'ISOLATION'][p.need - 1];
      drawBevelBlock(ctx, 190, 120, 580, 92, '#1e293b', '#0f172a', 12, '#4ade80');
      ctx.fillStyle = '#4ade80'; ctx.font = '800 22px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`PATIENT NEEDS: ${lbl}  •  VITALS ${Math.round(p.hp)}%`, 480, 173);
      ctx.textAlign = 'left';
    }

    drawGlassHud(ctx, this.W, 'MEDBAY DIRECTOR', [
      { label: 'TREATED', value: `${this.treated}/4`, color: '#4ade80' },
      { label: 'STAFF', value: this.staffBoost > 0 ? 'BOOSTED!' : 'SPACE: BOOST', color: '#38bdf8' }
    ], `SCORE ${this.score}`);
  }
}
export default MedBayDirector;
