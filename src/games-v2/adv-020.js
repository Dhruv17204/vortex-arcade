import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class ShieldbreakerDuel extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Coliseum Footwork • Space: Shield Charge Bash • Knock Rival Out of Ring! • P: Pause';
  }

  setupWorld() {
    this.time = 0;
    this.cx = this.W / 2;
    this.cy = this.H / 2;
    this.ringR = 210;
    this.p = { x: this.cx - 90, y: this.cy, vx: 0, vy: 0 };
    this.ai = { x: this.cx + 90, y: this.cy, vx: 0, vy: 0, guard: 100 };
    this.bashCd = 0;
  }

  update(dt) {
    this.time += dt;
    if (this.bashCd > 0) this.bashCd -= dt;
    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);

    this.p.vx = (this.p.vx + mx * 620 * dt) * Math.pow(0.15, dt);
    this.p.vy = (this.p.vy + my * 620 * dt) * Math.pow(0.15, dt);

    if (this.input.consumePress('Space') && this.bashCd <= 0) {
      this.bashCd = 0.5;
      const dx = this.ai.x - this.p.x;
      const dy = this.ai.y - this.p.y;
      const d = Math.hypot(dx, dy) || 1;
      this.p.vx += (dx / d) * 380;
      this.p.vy += (dy / d) * 380;
      this.fx.trail(this.p.x, this.p.y, { color: '#38bdf8', size: 6, life: 0.25 });
      if (d < 110) {
        this.ai.guard = Math.max(0, this.ai.guard - 35);
        const kb = this.ai.guard <= 0 ? 480 : 280;
        this.ai.vx += (dx / d) * kb;
        this.ai.vy += (dy / d) * kb;
        this.fx.burst(this.ai.x, this.ai.y, { count: 22, colors: ['#facc15', '#38bdf8', '#fff'], speed: 220 });
        this.fx.ring(this.ai.x, this.ai.y, { color: '#facc15', maxRadius: 68 });
        this.fx.floatText(this.ai.x, this.ai.y - 26, 'SHIELD BASH +200!', '#facc15', 17);
        this.fx.shake(7, 0.18);
        this.reportScore(this.score + 200);
        if (this.sound?.hit) this.sound.hit();
      }
    }

    this.p.x += this.p.vx * dt;
    this.p.y += this.p.vy * dt;

    const adx = this.p.x - this.ai.x;
    const ady = this.p.y - this.ai.y;
    const ad = Math.hypot(adx, ady) || 1;
    this.ai.vx = (this.ai.vx + (adx / ad) * 260 * dt) * Math.pow(0.2, dt);
    this.ai.vy = (this.ai.vy + (ady / ad) * 260 * dt) * Math.pow(0.2, dt);
    this.ai.x += this.ai.vx * dt;
    this.ai.y += this.ai.vy * dt;

    if (ad < 36) {
      this.p.vx -= (adx / ad) * 140 * dt;
      this.p.vy -= (ady / ad) * 140 * dt;
    }

    if (Math.hypot(this.ai.x - this.cx, this.ai.y - this.cy) > this.ringR) {
      this.fx.burst(this.ai.x, this.ai.y, { count: 32, colors: ['#4ade80', '#facc15', '#fff'], speed: 250 });
      this.reportScore(this.score + 600);
      this.finishStage(3);
    } else if (Math.hypot(this.p.x - this.cx, this.p.y - this.cy) > this.ringR) {
      this.failGame();
    }
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    drawSky(ctx, w, h, '#27120b', '#451a03', '#78350f', { time: this.time });

    // Coliseum Sand Ring Platform with outer drop shadow & carved gold trim
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.arc(this.cx, this.cy + 10, this.ringR + 8, 0, Math.PI * 2); ctx.fill();
    const sandG = ctx.createRadialGradient(this.cx, this.cy, 20, this.cx, this.cy, this.ringR);
    sandG.addColorStop(0, '#fbbf24'); sandG.addColorStop(0.75, '#d97706'); sandG.addColorStop(1, '#92400e');
    ctx.fillStyle = sandG; ctx.beginPath(); ctx.arc(this.cx, this.cy, this.ringR, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 6; ctx.stroke();
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(this.cx, this.cy, 95, 0, Math.PI * 2); ctx.stroke();

    drawCharacterSprite(ctx, this.p.x, this.p.y, { scale: 1.25, bodyCol: '#38bdf8', trimCol: '#0f172a', facing: this.ai.x >= this.p.x ? 1 : -1, hat: 'helmet' });
    drawCharacterSprite(ctx, this.ai.x, this.ai.y, { scale: 1.28, bodyCol: this.ai.guard <= 0 ? '#facc15' : '#ef4444', trimCol: '#450a0a', facing: this.p.x >= this.ai.x ? 1 : -1, hat: 'crown' });

    drawGlassHud(ctx, w, 'Shieldbreaker Duel', [
      { text: `Rival Guard: ${Math.round(this.ai.guard)}%`, color: this.ai.guard > 35 ? '#ef4444' : '#facc15' },
      { text: `Score ${this.score}`, color: '#38bdf8' },
    ], '[WASD] Footwork • [SPACE] Shield Charge Ring-Out');
  }
}

export default ShieldbreakerDuel;
