import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawBevelBlock, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class TrenchLine1918 extends BaseCanvas2DGame {
  getControls() {
    return '1: Deploy Rifle Squad • Space: Artillery Barrage • Capture Enemy Trench • P: Pause';
  }
  setupWorld() {
    this.squads = []; this.supply = 100; this.artCd = 0; this.t = 0;
    this.foes = [{ x: 640, hp: 30 }, { x: 740, hp: 30 }, { x: 820, hp: 40 }];
    this.kills = 0;
  }
  update(dt) {
    this.t += dt;
    this.supply = Math.min(100, this.supply + 15 * dt);
    if (this.artCd > 0) this.artCd -= dt;
    if (this.input.consumePress('Digit1') && this.supply >= 30) {
      this.supply -= 30; this.squads.push({ x: 140 }); this.sound?.click?.();
      this.fx.burst(140, 305, { count: 10, colors: ['#38bdf8', '#d6d3d1'], speed: 90 });
    }
    if (this.input.consumePress('Space') && this.artCd <= 0) {
      this.artCd = 1.5;
      const f = this.foes.find(x => x.hp > 0);
      if (f) {
        f.hp -= 35; this.sound?.score?.();
        this.fx.burst(f.x, 295, { count: 28, colors: ['#f97316', '#facc15', '#78716c'], speed: 200, gravity: 240 });
        this.fx.ring(f.x, 300, { color: '#fb923c', maxRadius: 56, life: 0.35 });
        this.fx.shake(8, 0.25);
        if (f.hp <= 0) { this.kills++; this.sound?.collect?.(); }
      }
    }
    for (const s of this.squads) {
      s.x += 120 * dt;
      const f = this.foes.find(x => x.hp > 0 && Math.abs(x.x - s.x) < 28);
      if (f) {
        f.hp -= 30; s.x = 9999;
        this.fx.burst(f.x, 300, { count: 14, colors: ['#facc15', '#ef4444'], speed: 130 });
        if (f.hp <= 0) { this.kills++; this.sound?.collect?.(); }
      }
    }
    this.reportScore(this.kills * 300);
    if (this.kills >= 3) this.finishStage(3);
  }
  draw(ctx) {
    drawSky(ctx, this.W, 320, '#1c1917', '#44403c', '#78350f', { time: this.t, clouds: 4 });
    drawParallaxHills(ctx, this.W, 320, this.t * 4, [
      { y: 240, amp: 20, freq: 0.01, color: '#292524' },
      { y: 280, amp: 14, freq: 0.018, color: '#3f3a36' }
    ]);
    // Mud & sandbag trenches
    const ground = ctx.createLinearGradient(0, 318, 0, this.H);
    ground.addColorStop(0, '#57534e'); ground.addColorStop(1, '#292524');
    ctx.fillStyle = ground; ctx.fillRect(0, 318, this.W, this.H - 318);
    for (let x = 90; x <= 140; x += 22) drawBevelBlock(ctx, x, 304, 24, 16, '#a8a29e', '#57534e', 6);
    for (let x = 605; x <= 845; x += 36) drawBevelBlock(ctx, x, 302, 32, 18, '#78716c', '#44403c', 6);
    // Barbed wire posts
    ctx.strokeStyle = '#9ca3af'; ctx.lineWidth = 1.5;
    for (let x = 320; x <= 540; x += 55) {
      ctx.beginPath(); ctx.moveTo(x - 10, 320); ctx.lineTo(x + 10, 298); ctx.moveTo(x + 10, 320); ctx.lineTo(x - 10, 298); ctx.stroke();
    }
    for (const s of this.squads) if (s.x < 960) {
      drawCharacterSprite(ctx, s.x, 318, { scale: 0.95, bodyCol: '#0284c7', trimCol: '#7dd3fc', skinCol: '#fde68a', facing: 1, walkPhase: this.t * 10, hat: 'helmet' });
    }
    for (const f of this.foes) if (f.hp > 0) {
      drawCharacterSprite(ctx, f.x, 318, { scale: 1.0, bodyCol: '#b91c1c', trimCol: '#fca5a5', skinCol: '#fde68a', facing: -1, walkPhase: this.t * 2, hat: 'helmet' });
      ctx.fillStyle = '#1c1917'; ctx.fillRect(f.x - 14, 246, 28, 5);
      ctx.fillStyle = '#ef4444'; ctx.fillRect(f.x - 13, 247, 26 * (f.hp / 40), 3);
    }
    drawGlassHud(ctx, this.W, 'TRENCH LINE 1918', [
      { label: 'CLEARED', value: `${this.kills}/3`, color: '#22c55e' },
      { label: 'SUPPLY', value: `${Math.round(this.supply)}`, color: '#38bdf8' },
      { label: 'ARTILLERY', value: this.artCd <= 0 ? 'READY' : `${this.artCd.toFixed(1)}S`, color: '#f97316' }
    ], '1: SQUAD • SPACE: ARTILLERY');
  }
}
export default TrenchLine1918;
