import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawBevelBlock, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class TowerRush60s extends BaseCanvas2DGame {
  getControls() {
    return '1: Fast Runner • 2: Heavy Knight • Space: Warcry Speedup • Destroy Rival Tower in 60s • P: Pause';
  }
  setupWorld() {
    this.elixir = 100; this.units = []; this.towerHp = 100; this.timer = 60; this.t = 0;
  }
  update(dt) {
    this.t += dt;
    this.timer -= dt;
    this.elixir = Math.min(100, this.elixir + 20 * dt);
    if (this.input.consumePress('Digit1') && this.elixir >= 25) {
      this.elixir -= 25; this.units.push({ x: 140, spd: 160, dmg: 18 }); this.sound?.click?.();
      this.fx.burst(140, 305, { count: 8, colors: ['#38bdf8', '#ffffff'], speed: 95 });
    }
    if (this.input.consumePress('Digit2') && this.elixir >= 40) {
      this.elixir -= 40; this.units.push({ x: 140, spd: 105, dmg: 35 }); this.sound?.score?.();
      this.fx.burst(140, 305, { count: 12, colors: ['#facc15', '#f97316'], speed: 110 });
    }
    if (this.input.consumePress('Space')) {
      for (const u of this.units) u.spd += 50;
      this.sound?.score?.();
      this.fx.ring(450, 295, { color: '#facc15', maxRadius: 90, life: 0.35 });
    }
    for (const u of this.units) {
      if (u.x > 900) continue;
      u.x += u.spd * dt;
      if (u.x >= 790) {
        u.x = 999; this.towerHp = Math.max(0, this.towerHp - u.dmg); this.sound?.collect?.();
        this.fx.burst(800, 280, { count: 20, colors: ['#ef4444', '#facc15', '#ffffff'], speed: 170 });
        this.fx.floatText(805, 195, `-${u.dmg}%`, '#facc15', 15);
        this.fx.shake(5, 0.2);
      }
    }
    this.reportScore((100 - this.towerHp) * 12);
    if (this.timer <= 0) { this.failGame('60 seconds expired!'); return; }
    if (this.towerHp <= 0) this.finishStage(3);
  }
  draw(ctx) {
    drawSky(ctx, this.W, 330, '#0f172a', '#312e81', '#6d28d9', { time: this.t, stars: 30, clouds: 4 });
    drawParallaxHills(ctx, this.W, 330, this.t * 8, [
      { y: 245, amp: 24, freq: 0.009, color: '#1e1b4b' },
      { y: 285, amp: 16, freq: 0.015, color: '#2e1065' }
    ]);
    // Arena bridge & grass banks
    const grass = ctx.createLinearGradient(0, 325, 0, this.H);
    grass.addColorStop(0, '#166534'); grass.addColorStop(1, '#052e16');
    ctx.fillStyle = grass; ctx.fillRect(0, 325, this.W, this.H - 325);
    drawBevelBlock(ctx, 110, 314, 710, 26, '#78716c', '#44403c', 6);
    // Allied spawn keep & Rival crown tower
    drawBevelBlock(ctx, 88, 224, 54, 114, '#0284c7', '#0369a1', 6, '#7dd3fc');
    drawBevelBlock(ctx, 788, 196, 62, 146, '#dc2626', '#7f1d1d', 8, '#fca5a5');
    ctx.fillStyle = '#0f172a'; ctx.fillRect(775, 174, 88, 9);
    ctx.fillStyle = '#ef4444'; ctx.fillRect(777, 176, 84 * (this.towerHp / 100), 5);
    for (const u of this.units) {
      if (u.x > 900) continue;
      const heavy = u.dmg > 20;
      drawCharacterSprite(ctx, u.x, 316, { scale: heavy ? 1.15 : 0.9, bodyCol: heavy ? '#eab308' : '#0284c7', trimCol: heavy ? '#fef08a' : '#7dd3fc', skinCol: '#fde68a', facing: 1, walkPhase: this.t * (heavy ? 8 : 13), hat: heavy ? 'helmet' : undefined });
    }
    drawGlassHud(ctx, this.W, 'TOWER RUSH: 60S', [
      { label: 'RIVAL HP', value: `${this.towerHp}%`, color: '#ef4444' },
      { label: 'ELIXIR', value: `${Math.round(this.elixir)}`, color: '#c084fc' },
      { label: 'TIME', value: `${Math.ceil(this.timer)}S`, color: '#facc15' }
    ], '1: RUNNER • 2: KNIGHT • SPACE: WARCRY');
  }
}
export default TowerRush60s;
