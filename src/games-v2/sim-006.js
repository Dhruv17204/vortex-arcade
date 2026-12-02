import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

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
      this.sound?.collect?.();
    } else {
      p.hp -= 20; this.sound?.hit?.();
    }
  }
  update(dt) {
    if (this.input.consumePress('Digit1')) this.route(1);
    if (this.input.consumePress('Digit2')) this.route(2);
    if (this.input.consumePress('Digit3')) this.route(3);
    if (this.input.consumePress('Space')) { this.staffBoost = 4; this.sound?.score?.(); }
    if (this.staffBoost > 0) this.staffBoost -= dt;
    for (const p of this.patients) {
      p.hp -= (this.staffBoost > 0 ? 2.5 : 5.5) * dt;
      if (p.hp <= 0) { this.failGame('Patient critical overload!'); return; }
    }
    this.reportScore(this.score);
    if (this.patients.length === 0) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, this.W, this.H);
    const bays = ['1: TRIAGE', '2: DIAGNOSTICS', '3: ISOLATION'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = '#1e293b'; ctx.fillRect(110 + i * 260, 290, 210, 120);
      ctx.fillStyle = '#38bdf8'; ctx.font = '800 16px Inter, sans-serif';
      ctx.fillText(bays[i], 130 + i * 260, 345);
    }
    if (this.patients.length > 0) {
      const p = this.patients[0];
      const lbl = ['TRIAGE', 'DIAGNOSTICS', 'ISOLATION'][p.need - 1];
      ctx.fillStyle = '#22c55e'; ctx.font = '800 22px Inter, sans-serif';
      ctx.fillText(`NEXT PATIENT NEEDS: ${lbl} (HP ${Math.round(p.hp)}%)`, 230, 170);
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`MEDBAY DIRECTOR • TREATED: ${this.treated}/4 • SCORE: ${this.score}${this.staffBoost > 0 ? ' • STAFF BOOST' : ''}`, 20, 30);
  }
}
export default MedBayDirector;
