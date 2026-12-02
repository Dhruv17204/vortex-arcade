import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class DeepCoreMiners extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Move • Space: Mining Laser • E: Shotgun Blast • F: Drop Flare • Mine 4 Gold Ore • P: Pause';
  }

  setupWorld() {
    this.px = 120; this.py = 270;
    this.ore = 0; this.hp = 100; this.flares = 3;
    this.rocks = [{ x: 320, y: 270, hp: 2 }, { x: 520, y: 200, hp: 2 }, { x: 680, y: 340, hp: 2 }, { x: 800, y: 270, hp: 2 }];
    this.crawlers = [{ x: 480, y: 360, hp: 2, alive: true }, { x: 720, y: 160, hp: 2, alive: true }];
    this.flareLight = 0;
  }

  update(dt) {
    if (this.flareLight > 0) this.flareLight -= dt;
    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    this.px = Math.max(30, Math.min(this.W - 30, this.px + mx * 200 * dt));
    this.py = Math.max(30, Math.min(this.H - 30, this.py + my * 200 * dt));

    if (this.input.consumePress('KeyF') && this.flares > 0) {
      this.flares--; this.flareLight = 4.0;
      if (this.sound?.click) this.sound.click();
    }
    if (this.input.consumePress('Space')) {
      for (const r of this.rocks) {
        if (r.hp > 0 && Math.hypot(r.x - this.px, r.y - this.py) < 95) {
          r.hp--; if (r.hp <= 0) { this.ore++; this.reportScore(this.score + 300); if (this.sound?.score) this.sound.score(); }
        }
      }
    }
    if (this.input.consumePress('KeyE')) {
      for (const c of this.crawlers) {
        if (c.alive && Math.hypot(c.x - this.px, c.y - this.py) < 130) {
          c.hp--; if (c.hp <= 0) { c.alive = false; this.reportScore(this.score + 200); }
          if (this.sound?.hit) this.sound.hit();
        }
      }
    }

    for (const c of this.crawlers) {
      if (!c.alive) continue;
      const d = Math.hypot(this.px - c.x, this.py - c.y) || 1;
      c.x += ((this.px - c.x) / d) * 65 * dt;
      c.y += ((this.py - c.y) / d) * 65 * dt;
      if (d < 22) this.hp = Math.max(0, this.hp - 20 * dt);
    }

    if (this.ore >= 4) this.finishStage(3);
    else if (this.hp <= 0) this.failGame();
  }

  draw(ctx) {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, this.W, this.H);
    if (this.flareLight > 0) {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
      ctx.beginPath(); ctx.arc(this.px, this.py, 220, 0, Math.PI * 2); ctx.fill();
    }
    for (const r of this.rocks) {
      if (r.hp <= 0) continue;
      ctx.fillStyle = '#facc15';
      ctx.fillRect(r.x - 16, r.y - 16, 32, 32);
    }
    for (const c of this.crawlers) {
      if (!c.alive) continue;
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(c.x, c.y, 13, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(this.px, this.py, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`DEEP CORE MINERS • ORE: ${this.ore}/4 • FLARES: ${this.flares} (F) • HP: ${Math.round(this.hp)}%`, 20, 30);
  }
}

export default DeepCoreMiners;
