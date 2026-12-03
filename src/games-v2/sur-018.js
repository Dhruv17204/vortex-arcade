import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawCharacterSprite, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class ZombieAlleySprint extends BaseCanvas2DGame {
  getControls() {
    return 'Space: Shotgun Blast (Knockback) • W/Up: Jump • Survive Alley Sprint • P: Pause';
  }

  setupWorld() {
    this.py = 380; this.vy = 0; this.dist = 0; this.targetDist = 1400; this.hp = 100;
    this.shots = []; this.zombies = [{ x: 640, hp: 2 }, { x: 880, hp: 2 }];
  }

  update(dt) {
    if ((this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) && this.py >= 379) {
      this.vy = -440;
      this.fx.burst(144, 404, { count: 7, colors: ['#94a3b8'], speed: 70 });
    }
    this.vy += 980 * dt; this.py = Math.min(380, this.py + this.vy * dt); if (this.py === 380) this.vy = 0;
    if (this.input.consumePress('Space')) {
      this.shots.push({ x: 160, y: this.py - 14, vx: 560, life: 1.2 });
      this.fx.burst(168, this.py - 14, { count: 7, colors: ['#facc15', '#f97316'], speed: 120 });
      if (this.sound?.hit) this.sound.hit();
    }
    this.dist += 180 * dt;
    for (const s of this.shots) {
      s.life -= dt; s.x += s.vx * dt;
      for (const z of this.zombies) {
        if (Math.abs(z.x - s.x) < 26) {
          z.hp--; z.x += 55; s.life = 0; this.reportScore(this.score + 120);
          this.fx.burst(z.x, 370, { count: 12, colors: ['#22c55e', '#facc15'], speed: 150 });
        }
        if (z.hp <= 0) { z.x = 960 + Math.random() * 200; z.hp = 2; }
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
    for (const z of this.zombies) {
      z.x -= 160 * dt;
      if (z.x < 170 && this.py > 330) {
        this.hp = Math.max(0, this.hp - 25); z.x = 920;
        this.fx.shake(8, 0.2);
      }
      if (z.x < -30) z.x = 940;
    }
    if (this.dist >= this.targetDist) this.finishStage(3);
    else if (this.hp <= 0) this.failGame();
  }

  draw(ctx) {
    // Noir Neon Back-Alley Silhouettes
    drawSky(ctx, this.W, 405, '#09090b', '#18181b', '#27272a', { stars: true });
    for (let i = 0; i < 6; i++) {
      const bx = ((i * 200 - (this.dist * 0.4)) % (this.W + 200) + this.W + 200) % (this.W + 200) - 180;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bx, 140 + (i % 3) * 35, 130, 265);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(239, 68, 68, 0.35)' : 'rgba(56, 189, 248, 0.35)';
      ctx.fillRect(bx + 18, 170 + (i % 3) * 35, 22, 16);
      ctx.fillRect(bx + 68, 170 + (i % 3) * 35, 22, 16);
    }

    // Wet Urban Street Pavement
    ctx.fillStyle = '#3f3f46'; ctx.fillRect(0, 405, this.W, 135);
    ctx.fillStyle = '#52525b';
    for (let x = -((this.dist * 1.4) % 90); x < this.W; x += 90) ctx.fillRect(x, 455, 48, 6);

    // Chasing Undead Shamblers & Armored Survivor
    for (const z of this.zombies) {
      drawCharacterSprite(ctx, z.x, 405, {
        scale: 1.35, bodyCol: '#16a34a', trimCol: '#14532d', facing: -1, walkPhase: this.dist * 0.08, shadow: true
      });
    }
    for (const s of this.shots) drawOrb(ctx, s.x, s.y, 6, '#ffffff', '#facc15', '#ea580c');

    drawCharacterSprite(ctx, 144, this.py + 25, {
      scale: 1.35, bodyCol: '#0284c7', trimCol: '#facc15', facing: 1, walkPhase: this.dist * 0.12, hat: 'helmet', shadow: true
    });

    drawGlassHud(ctx, this.W, 'ZOMBIE ALLEY SPRINT', [
      { label: 'DIST', value: `${Math.round(this.dist)}/${this.targetDist}m`, color: '#38bdf8' },
      { label: 'HEALTH', value: `${Math.round(this.hp)}%`, color: this.hp > 40 ? '#4ade80' : '#ef4444' }
    ], `SCORE ${this.score}`);
  }
}

export default ZombieAlleySprint;
