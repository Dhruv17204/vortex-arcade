import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class AntColonyWars extends BaseCanvas2DGame {
  getControls() {
    return '1: Spawn Worker Ant • 2: Spawn Soldier Ant • Space: Pheromone Surge • Raid Rival Anthill • P: Pause';
  }
  setupWorld() {
    this.food = 120; this.ants = []; this.rivalHp = 100; this.surge = 0; this.t = 0;
  }
  update(dt) {
    this.t += dt;
    this.food = Math.min(200, this.food + 16 * dt);
    if (this.surge > 0) this.surge -= dt;
    if (this.input.consumePress('Digit1') && this.food >= 20) {
      this.food -= 20; this.ants.push({ x: 140, soldier: false }); this.sound?.click?.();
      this.fx.burst(140, 300, { count: 8, colors: ['#4ade80', '#86efac'], speed: 80 });
    }
    if (this.input.consumePress('Digit2') && this.food >= 35) {
      this.food -= 35; this.ants.push({ x: 140, soldier: true }); this.sound?.score?.();
      this.fx.burst(140, 300, { count: 10, colors: ['#facc15', '#fde047'], speed: 100 });
    }
    if (this.input.consumePress('Space')) {
      this.surge = 3; this.sound?.collect?.();
      this.fx.ring(460, 300, { color: '#4ade80', maxRadius: 120, life: 0.45 });
    }
    for (const a of this.ants) {
      if (a.x > 900) continue;
      a.x += (this.surge > 0 ? 170 : 110) * dt;
      if (a.x >= 780) {
        a.x = 999;
        const dmg = a.soldier ? 25 : 12;
        this.rivalHp = Math.max(0, this.rivalHp - dmg);
        this.sound?.collect?.();
        this.fx.burst(795, 295, { count: 16, colors: ['#ef4444', '#facc15'], speed: 140 });
        this.fx.floatText(795, 250, `-${dmg}%`, '#facc15', 14);
      }
    }
    this.reportScore((100 - this.rivalHp) * 10);
    if (this.rivalHp <= 0) this.finishStage(3);
  }
  draw(ctx) {
    // Subterranean soil & carved tunnel
    const soil = ctx.createLinearGradient(0, 0, 0, this.H);
    soil.addColorStop(0, '#292018'); soil.addColorStop(0.5, '#1f1610'); soil.addColorStop(1, '#120c08');
    ctx.fillStyle = soil; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#453224'; ctx.beginPath(); ctx.roundRect(70, 236, 790, 128, 56); ctx.fill();
    ctx.fillStyle = '#2d1f15'; ctx.beginPath(); ctx.roundRect(80, 248, 770, 104, 48); ctx.fill();
    if (this.surge > 0) {
      ctx.strokeStyle = 'rgba(74,222,128,0.45)'; ctx.lineWidth = 4; ctx.setLineDash([12, 8]);
      ctx.beginPath(); ctx.moveTo(150, 300); ctx.lineTo(770, 300); ctx.stroke(); ctx.setLineDash([]);
    }
    // Colonies
    drawOrb(ctx, 120, 300, 38, '#bae6fd', '#0284c7', '#0c4a6e');
    drawOrb(ctx, 800, 300, 42, '#fecaca', '#dc2626', '#7f1d1d');
    ctx.fillStyle = '#0f172a'; ctx.fillRect(755, 242, 90, 8);
    ctx.fillStyle = '#ef4444'; ctx.fillRect(757, 244, 86 * (this.rivalHp / 100), 4);
    for (const a of this.ants) {
      if (a.x > 900) continue;
      const col = a.soldier ? '#facc15' : '#4ade80';
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(a.x - 7, 300, 5, 0, Math.PI * 2); ctx.arc(a.x + 1, 300, 4, 0, Math.PI * 2); ctx.arc(a.x + 8, 298, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 1.5;
      const leg = Math.sin(this.t * 18 + a.x) * 3;
      ctx.beginPath(); ctx.moveTo(a.x - 4, 300); ctx.lineTo(a.x - 6, 308 + leg); ctx.moveTo(a.x + 2, 300); ctx.lineTo(a.x + 4, 308 - leg); ctx.stroke();
    }
    drawGlassHud(ctx, this.W, 'ANT COLONY WARS', [
      { label: 'RIVAL HILL', value: `${this.rivalHp}%`, color: '#ef4444' },
      { label: 'FOOD', value: `${Math.round(this.food)}`, color: '#4ade80' },
      { label: 'SURGE', value: this.surge > 0 ? 'ACTIVE' : 'SPACE', color: '#facc15' }
    ], '1: WORKER • 2: SOLDIER • SPACE: SURGE');
  }
}
export default AntColonyWars;
