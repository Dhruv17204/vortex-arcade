import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class SushiSliceDojo extends BaseCanvas2DGame {
  getControls() {
    return 'Space/Click: Katana Slice Flying Sushi • Avoid Bombs • Slice 6 Pieces • P: Pause';
  }
  setupWorld() {
    this.items = [
      { x: 260, y: 260, vy: -120, bomb: false, sliced: false },
      { x: 480, y: 240, vy: -140, bomb: false, sliced: false },
      { x: 700, y: 270, vy: -110, bomb: false, sliced: false },
      { x: 370, y: 310, vy: -150, bomb: false, sliced: false }
    ];
    this.sliced = 0; this.slash = 0; this.t = 0;
  }
  update(dt) {
    this.t += dt;
    if (this.slash > 0) this.slash -= dt;
    if (this.input.consumePress('Space')) {
      this.slash = 0.25;
      const t = this.items.find(i => !i.sliced && !i.bomb);
      if (t) {
        t.sliced = true; this.sliced++; this.sound?.collect?.();
        this.fx.burst(t.x, t.y, { count: 22, colors: ['#fb7185', '#f8fafc', '#4ade80', '#f97316'], speed: 170 });
        this.fx.ring(t.x, t.y, { color: '#38bdf8', maxRadius: 52, life: 0.3 });
        this.fx.floatText(t.x, t.y - 26, '+250 CLEAN CUT!', '#facc15', 14);
      }
    }
    for (const it of this.items) {
      if (it.sliced) continue;
      it.vy += 260 * dt; it.y += it.vy * dt;
      if (it.y > 460) { it.y = 460; it.vy = -240; }
    }
    this.reportScore(this.sliced * 250);
    if (this.sliced >= 4) this.finishStage(3);
  }
  draw(ctx) {
    // Timber sushi dojo wall & shoji screens
    const wall = ctx.createLinearGradient(0, 0, 0, this.H);
    wall.addColorStop(0, '#291c14'); wall.addColorStop(1, '#140c08');
    ctx.fillStyle = wall; ctx.fillRect(0, 0, this.W, this.H);
    for (let x = 70; x < 900; x += 280) {
      drawBevelBlock(ctx, x, 75, 220, 320, '#fde68a', '#f5deb3', 8, '#78350f');
      ctx.strokeStyle = 'rgba(120,53,15,0.35)'; ctx.lineWidth = 3;
      for (let gy = 135; gy < 380; gy += 65) { ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + 220, gy); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(x + 110, 75); ctx.lineTo(x + 110, 395); ctx.stroke();
    }
    drawBevelBlock(ctx, 0, 468, this.W, 72, '#78350f', '#451a03', 0);
    for (const it of this.items) {
      if (it.sliced) continue;
      if (it.bomb) {
        drawOrb(ctx, it.x, it.y, 24, '#fca5a5', '#ef4444', '#7f1d1d');
      } else {
        // Detailed maki sushi roll (nori rim, vinegared rice, salmon center, cucumber)
        drawOrb(ctx, it.x, it.y, 25, '#334155', '#1e293b', '#0f172a');
        ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(it.x, it.y, 20, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fb7185'; ctx.beginPath(); ctx.arc(it.x, it.y, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#4ade80'; ctx.fillRect(it.x + 6, it.y - 4, 6, 8);
      }
    }
    if (this.slash > 0) {
      ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(150, 330); ctx.lineTo(810, 170); ctx.stroke();
    }
    drawGlassHud(ctx, this.W, 'SUSHI SLICE DOJO', [
      { label: 'SLICED', value: `${this.sliced}/4`, color: '#4ade80' }
    ], 'SPACE / CLICK: KATANA SLICE');
  }
}
export default SushiSliceDojo;
