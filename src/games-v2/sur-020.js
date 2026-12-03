import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawBevelBlock, drawOrb, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class RicochetCowboy extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Aim Revolver • Space: Fire Trick-Shot Bank Bullet • Hit Outlaws Behind Cover • P: Pause';
  }

  setupWorld() {
    this.ang = -0.35; this.bullets = 6; this.shots = [];
    this.cover = { x: 460, y: 180, w: 36, h: 200 };
    this.outlaws = [{ x: 740, y: 260, alive: true }, { x: 740, y: 360, alive: true }];
  }

  update(dt) {
    const turn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.ang += turn * 2.2 * dt;
    if (this.input.consumePress('Space') && this.bullets > 0) {
      this.bullets--;
      this.shots.push({ x: 160, y: 300, vx: Math.cos(this.ang) * 540, vy: Math.sin(this.ang) * 540, life: 2.2 });
      this.fx.burst(160, 300, { count: 6, colors: ['#facc15', '#ffffff'], speed: 90 });
      if (this.sound?.hit) this.sound.hit();
    }
    for (const s of this.shots) {
      s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
      this.fx.trail(s.x, s.y, { color: 'rgba(250, 204, 21, 0.5)', size: 4, life: 0.16 });
      if (s.y < 30 || s.y > this.H - 30) { s.vy *= -1; this.fx.burst(s.x, s.y, { count: 5, colors: ['#facc15'], speed: 70 }); }
      if (s.x < 30 || s.x > this.W - 30) { s.vx *= -1; this.fx.burst(s.x, s.y, { count: 5, colors: ['#facc15'], speed: 70 }); }
      if (s.x > this.cover.x && s.x < this.cover.x + this.cover.w && s.y > this.cover.y && s.y < this.cover.y + this.cover.h) {
        s.vx *= -1;
        this.fx.burst(s.x, s.y, { count: 8, colors: ['#d97706', '#facc15'], speed: 95 });
      }
      for (const o of this.outlaws) {
        if (o.alive && Math.hypot(o.x - s.x, o.y - s.y) < 26) {
          o.alive = false; s.life = 0; this.reportScore(this.score + 500);
          this.fx.burst(o.x, o.y, { count: 16, colors: ['#facc15', '#ef4444', '#ffffff'], speed: 160 });
          this.fx.floatText(o.x, o.y - 26, 'OUTLAW +500', '#facc15', 16);
          if (this.sound?.score) this.sound.score();
        }
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
    if (this.outlaws.every((o) => !o.alive)) this.finishStage(3);
    else if (this.bullets <= 0 && this.shots.length === 0) this.failGame();
  }

  draw(ctx) {
    // Sunset Frontier Canyon Sky & Saloon Dust Arena
    drawSky(ctx, this.W, 120, '#451a03', '#9a3412', '#f59e0b', { sun: { x: 740, y: 74, r: 34, color: '#fef08a' } });
    drawParallaxHills(ctx, this.W, 130, 0, [{ yBase: 108, amp: 16, freq: 0.008, speed: 0, color: '#78350f' }]);
    ctx.fillStyle = '#92400e'; ctx.fillRect(0, 120, this.W, 420);
    ctx.strokeStyle = '#d97706'; ctx.lineWidth = 4; ctx.strokeRect(26, 28, this.W - 52, this.H - 56);

    // Timber Saloon Cover Barricade
    drawBevelBlock(ctx, this.cover.x, this.cover.y, this.cover.w, this.cover.h, '#b45309', '#451a03', 6, '#f59e0b');

    // Outlaws & Cowboy Hero
    for (const o of this.outlaws) {
      if (!o.alive) continue;
      drawCharacterSprite(ctx, o.x, o.y + 22, { scale: 1.25, bodyCol: '#ef4444', trimCol: '#1e293b', facing: -1, hat: 'crown', shadow: true });
    }
    for (const s of this.shots) drawOrb(ctx, s.x, s.y, 5.5, '#ffffff', '#facc15', '#ea580c');

    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(160, 300); ctx.lineTo(160 + Math.cos(this.ang) * 95, 300 + Math.sin(this.ang) * 95); ctx.stroke();
    ctx.setLineDash([]);
    drawCharacterSprite(ctx, 160, 322, { scale: 1.25, bodyCol: '#0284c7', trimCol: '#facc15', facing: 1, hat: 'crown', shadow: true });

    drawGlassHud(ctx, this.W, 'RICOCHET COWBOY', [
      { label: 'OUTLAWS', value: `${this.outlaws.filter((o) => o.alive).length}/2`, color: '#ef4444' },
      { label: 'BULLETS', value: `${this.bullets}`, color: '#facc15' }
    ], `SCORE ${this.score}`);
  }
}

export default RicochetCowboy;
