import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class TidecallerCoralKingdom extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Move/Swim • E: Raise/Lower Tide Level • Space: Bubble-Shield Dash • Collect 3 Pearls • P: Pause';
  }
  setupWorld() {
    this.px = 100; this.py = 400; this.vy = 0; this.tideHigh = false; this.pearls = 0; this.animT = 0;
    this.pearlList = [{ x: 340, y: 180, taken: false }, { x: 600, y: 380, taken: false }, { x: 820, y: 160, taken: false }];
  }
  update(dt) {
    this.animT += dt;
    if (this.input.consumePress('KeyE')) {
      this.tideHigh = !this.tideHigh;
      this.fx.ring(this.px, this.py, { color: '#38bdf8', maxRadius: 110, life: 0.45 });
      if (this.sound?.click) this.sound.click();
    }
    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    this.px = Math.max(30, Math.min(this.W - 30, this.px + mx * 220 * dt));
    if (this.input.consumePress('Space')) {
      this.px = Math.min(this.W - 30, this.px + (mx >= 0 ? 90 : -90));
      this.fx.burst(this.px, this.py, { count: 10, colors: ['#7dd3fc', '#ffffff'], speed: 100 });
      if (this.sound?.jump) this.sound.jump();
    }
    if (this.tideHigh) {
      this.py = Math.max(80, Math.min(420, this.py + my * 200 * dt));
    } else {
      this.vy += 800 * dt; this.py = Math.min(420, this.py + this.vy * dt);
      if (this.py === 420) this.vy = 0;
      if (this.input.isDown('KeyW') && this.py >= 419) this.vy = -420;
    }
    for (const p of this.pearlList) {
      if (!p.taken && Math.hypot(p.x - this.px, p.y - this.py) < 32) {
        p.taken = true; this.pearls++; this.reportScore(this.score + 400);
        this.fx.burst(p.x, p.y, { count: 16, colors: ['#fef08a', '#f472b6', '#ffffff'], speed: 150 });
        this.fx.floatText(p.x, p.y - 22, 'PEARL +400!', '#fef08a', 16);
        if (this.sound?.score) this.sound.score();
      }
    }
    if (this.pearls >= 3) this.finishStage(3);
  }
  draw(ctx) {
    // Sunlit Coral Grotto Sky & Reef Lagoon Floor
    drawSky(ctx, this.W, 435, '#075985', '#0284c7', '#7dd3fc', { time: this.animT, sun: { x: 740, y: 110, r: 42, color: '#fef9c3' } });
    drawParallaxHills(ctx, this.W, 445, this.animT * 6, [{ yBase: 410, amp: 24, freq: 0.01, speed: 0.2, color: '#0f766e' }]);

    // Sandy Ocean Seabed & Coral Fans
    ctx.fillStyle = '#fde68a'; ctx.fillRect(0, 435, this.W, 105);
    for (const [cx, col] of [[180, '#f43f5e'], [420, '#ec4899'], [690, '#a855f7'], [860, '#f97316']]) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(cx, 432, 18, 34, 0, Math.PI, Math.PI * 2); ctx.fill();
    }

    // Translucent Tidal Water Volume with Rippling Surface
    const tideTop = this.tideHigh ? 80 : 380;
    ctx.fillStyle = this.tideHigh ? 'rgba(14, 165, 233, 0.42)' : 'rgba(14, 165, 233, 0.25)';
    ctx.fillRect(0, tideTop, this.W, this.H - tideTop);
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.7)'; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= this.W; x += 24) {
      const y = tideTop + Math.sin(x * 0.03 + this.animT * 3) * 4;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Luminous Clamshell Sea Pearls
    for (const p of this.pearlList) {
      if (!p.taken) drawOrb(ctx, p.x, p.y, 14, '#ffffff', '#fef08a', '#f472b6');
    }

    // Bubble-Shield Sea Diver
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(this.px, this.py, 21, 0, Math.PI * 2); ctx.stroke();
    drawOrb(ctx, this.px, this.py, 14, '#a5f3fc', '#22d3ee', '#0284c7');

    drawGlassHud(ctx, this.W, 'TIDECALLER CORAL KINGDOM', [
      { label: 'PEARLS', value: `${this.pearls}/3`, color: '#fef08a' },
      { label: 'TIDE', value: this.tideHigh ? 'HIGH (SWIM)' : 'LOW (WALK)', color: '#38bdf8' }
    ], 'E: TOGGLE TIDE');
  }
}
export default TidecallerCoralKingdom;
