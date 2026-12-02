import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class OrchardMergeCrate extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Aim Drop • Space: Drop Fruit into Crate & Merge Matching Pairs • Reach 600 Pts • P: Pause';
  }
  setupWorld() {
    this.dropX = 480; this.fruits = [{ x: 480, tier: 1 }]; this.pts = 0;
  }
  update(dt) {
    const dir = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.dropX = Math.max(300, Math.min(660, this.dropX + dir * 260 * dt));
    if (this.input.consumePress('Space')) {
      const match = this.fruits.find(f => Math.abs(f.x - this.dropX) < 50);
      if (match) { match.tier++; this.pts += match.tier * 100; this.sound?.collect?.(); }
      else { this.fruits.push({ x: this.dropX, tier: 1 }); this.pts += 50; this.sound?.score?.(); }
    }
    this.reportScore(this.pts);
    if (this.pts >= 600) this.finishStage(3);
  }
  draw(ctx) {
    ctx.fillStyle = '#1e1b4b'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.strokeStyle = '#b45309'; ctx.lineWidth = 6; ctx.strokeRect(270, 220, 420, 240);
    for (const f of this.fruits) {
      ctx.fillStyle = f.tier > 1 ? '#facc15' : '#ef4444';
      ctx.beginPath(); ctx.arc(f.x, 420, 16 + f.tier * 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.arc(this.dropX, 150, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`ORCHARD MERGE CRATE • SCORE: ${this.pts}/600 • A/D: AIM • SPACE: DROP`, 20, 30);
  }
}
export default OrchardMergeCrate;
