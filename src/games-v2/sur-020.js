import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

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
      if (this.sound?.hit) this.sound.hit();
    }
    for (const s of this.shots) {
      s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.y < 30 || s.y > this.H - 30) s.vy *= -1;
      if (s.x < 30 || s.x > this.W - 30) s.vx *= -1;
      if (s.x > this.cover.x && s.x < this.cover.x + this.cover.w && s.y > this.cover.y && s.y < this.cover.y + this.cover.h) s.vx *= -1;
      for (const o of this.outlaws) {
        if (o.alive && Math.hypot(o.x - s.x, o.y - s.y) < 26) { o.alive = false; s.life = 0; this.reportScore(this.score + 500); if (this.sound?.score) this.sound.score(); }
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
    if (this.outlaws.every((o) => !o.alive)) this.finishStage(3);
    else if (this.bullets <= 0 && this.shots.length === 0) this.failGame();
  }

  draw(ctx) {
    ctx.fillStyle = '#451a03'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#78350f'; ctx.fillRect(this.cover.x, this.cover.y, this.cover.w, this.cover.h);
    for (const o of this.outlaws) if (o.alive) { ctx.fillStyle = '#ef4444'; ctx.fillRect(o.x - 14, o.y - 22, 28, 44); }
    for (const s of this.shots) { ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#facc15'; ctx.beginPath(); ctx.moveTo(160, 300); ctx.lineTo(160 + Math.cos(this.ang) * 80, 300 + Math.sin(this.ang) * 80); ctx.stroke();
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(146, 278, 28, 44);
    ctx.fillStyle = '#f8fafc'; ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`RICOCHET COWBOY • OUTLAWS: ${this.outlaws.filter((o) => o.alive).length}/2 • BULLETS: ${this.bullets}`, 20, 30);
  }
}

export default RicochetCowboy;
