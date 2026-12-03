import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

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
    this.laserTarget = null;
    this.laserTimer = 0;
  }

  update(dt) {
    if (this.flareLight > 0) this.flareLight -= dt;
    if (this.laserTimer > 0) this.laserTimer -= dt;
    const mx = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);
    this.px = Math.max(30, Math.min(this.W - 30, this.px + mx * 200 * dt));
    this.py = Math.max(30, Math.min(this.H - 30, this.py + my * 200 * dt));

    if (this.input.consumePress('KeyF') && this.flares > 0) {
      this.flares--; this.flareLight = 4.0;
      this.fx.ring(this.px, this.py, { color: '#facc15', maxRadius: 120, life: 0.45 });
      if (this.sound?.click) this.sound.click();
    }
    if (this.input.consumePress('Space')) {
      for (const r of this.rocks) {
        if (r.hp > 0 && Math.hypot(r.x - this.px, r.y - this.py) < 95) {
          r.hp--;
          this.laserTarget = { x: r.x, y: r.y };
          this.laserTimer = 0.16;
          this.fx.burst(r.x, r.y, { count: 14, colors: ['#facc15', '#f97316', '#ffffff'], speed: 150 });
          if (r.hp <= 0) {
            this.ore++;
            this.reportScore(this.score + 300);
            this.fx.floatText(r.x, r.y - 20, '+1 GOLD ORE', '#facc15', 16);
            if (this.sound?.score) this.sound.score();
          }
        }
      }
    }
    if (this.input.consumePress('KeyE')) {
      this.fx.ring(this.px, this.py, { color: '#f97316', maxRadius: 130, life: 0.3 });
      for (const c of this.crawlers) {
        if (c.alive && Math.hypot(c.x - this.px, c.y - this.py) < 130) {
          c.hp--;
          this.fx.burst(c.x, c.y, { count: 14, colors: ['#ef4444', '#facc15'], speed: 140 });
          if (c.hp <= 0) { c.alive = false; this.reportScore(this.score + 200); }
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
    // Deep Subterranean Basalt Cavern with Ambient Headlamp & Crystal Clusters
    const bg = ctx.createRadialGradient(this.px, this.py, 24, this.px, this.py, this.flareLight > 0 ? 340 : 210);
    bg.addColorStop(0, '#3f3f46');
    bg.addColorStop(0.65, '#18181b');
    bg.addColorStop(1, '#09090b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.W, this.H);

    // Rock Strata Borders
    ctx.fillStyle = '#27272a';
    ctx.fillRect(0, 0, this.W, 24);
    ctx.fillRect(0, this.H - 24, this.W, 24);

    if (this.flareLight > 0) {
      const fl = ctx.createRadialGradient(this.px, this.py, 20, this.px, this.py, 240);
      fl.addColorStop(0, 'rgba(250, 204, 21, 0.25)');
      fl.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = fl;
      ctx.beginPath(); ctx.arc(this.px, this.py, 240, 0, Math.PI * 2); ctx.fill();
    }

    // Gold Ore Veins inside Crystalline Rock Formations
    for (const r of this.rocks) {
      if (r.hp <= 0) continue;
      drawBevelBlock(ctx, r.x - 19, r.y - 19, 38, 38, '#52525b', '#27272a', 8, '#a16207');
      drawOrb(ctx, r.x, r.y, 9, '#fef9c3', '#facc15', '#b45309');
    }

    // Mining Laser Beam Flash
    if (this.laserTimer > 0 && this.laserTarget) {
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(this.px, this.py); ctx.lineTo(this.laserTarget.x, this.laserTarget.y); ctx.stroke();
    }

    // Subterranean Cave Crawlers
    for (const c of this.crawlers) {
      if (!c.alive) continue;
      ctx.strokeStyle = '#991b1b'; ctx.lineWidth = 2.5;
      for (const a of [-0.6, 0, 0.6]) {
        ctx.beginPath(); ctx.moveTo(c.x - 18, c.y + a * 18); ctx.lineTo(c.x + 18, c.y - a * 18); ctx.stroke();
      }
      drawOrb(ctx, c.x, c.y, 13, '#fca5a5', '#ef4444', '#7f1d1d');
    }

    // Articulated Deep-Core Dwarf/Miner with Glowing Helmet Headlamp
    drawOrb(ctx, this.px, this.py, 15, '#93c5fd', '#0284c7', '#1e3a8a');
    drawOrb(ctx, this.px + 6, this.py - 5, 5, '#ffffff', '#fef08a', '#f59e0b');

    drawGlassHud(ctx, this.W, 'DEEP CORE MINERS', [
      { label: 'GOLD ORE', value: `${this.ore}/4`, color: '#facc15' },
      { label: 'FLARES', value: `${this.flares} (F)`, color: '#fb923c' },
      { label: 'SUIT HP', value: `${Math.round(this.hp)}%`, color: this.hp > 35 ? '#4ade80' : '#ef4444' }
    ], `SCORE ${this.score}`);
  }
}

export default DeepCoreMiners;
