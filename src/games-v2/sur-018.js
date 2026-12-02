import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class ZombieAlleySprint extends BaseCanvas2DGame {
  getControls() {
    return 'Space: Shotgun Blast (Knockback) • W/Up: Jump • Survive Alley Sprint • P: Pause';
  }

  setupWorld() {
    this.py = 380; this.vy = 0; this.dist = 0; this.targetDist = 1400; this.hp = 100;
    this.shots = []; this.zombies = [{ x: 640, hp: 2 }, { x: 880, hp: 2 }];
  }

  update(dt) {
    if (this.input.consumePress('KeyW') && this.py >= 379) this.vy = -440;
    this.vy += 980 * dt; this.py = Math.min(380, this.py + this.vy * dt); if (this.py === 380) this.vy = 0;
    if (this.input.consumePress('Space')) {
      this.shots.push({ x: 160, y: this.py - 14, vx: 560, life: 1.2 });
      if (this.sound?.hit) this.sound.hit();
    }
    this.dist += 180 * dt;
    for (const s of this.shots) {
      s.life -= dt; s.x += s.vx * dt;
      for (const z of this.zombies) {
        if (Math.abs(z.x - s.x) < 26) { z.hp--; z.x += 55; s.life = 0; this.reportScore(this.score + 120); }
        if (z.hp <= 0) { z.x = 960 + Math.random() * 200; z.hp = 2; }
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
    for (const z of this.zombies) {
      z.x -= 160 * dt;
      if (z.x < 170 && this.py > 330) { this.hp = Math.max(0, this.hp - 25); z.x = 920; }
      if (z.x < -30) z.x = 940;
    }
    if (this.dist >= this.targetDist) this.finishStage(3);
    else if (this.hp <= 0) this.failGame();
  }

  draw(ctx) {
    ctx.fillStyle = '#18181b'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#3f3f46'; ctx.fillRect(0, 405, this.W, 135);
    for (const z of this.zombies) { ctx.fillStyle = '#22c55e'; ctx.fillRect(z.x - 14, 345, 28, 60); }
    for (const s of this.shots) { ctx.fillStyle = '#facc15'; ctx.fillRect(s.x - 6, s.y - 3, 12, 6); }
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(130, this.py - 35, 28, 60);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`ZOMBIE ALLEY • DIST: ${Math.round(this.dist)}/${this.targetDist}M • HP: ${Math.round(this.hp)}%`, 20, 30);
  }
}

export default ZombieAlleySprint;
