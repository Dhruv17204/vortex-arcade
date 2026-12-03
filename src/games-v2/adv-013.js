import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawCharacterSprite, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class LanternBearer extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Move • Q/E or Left/Right: Aim Lantern Beam • Collect Oil Flasks & Banish Wisps • P: Pause';
  }

  setupWorld() {
    this.time = 0;
    this.px = 480;
    this.py = 270;
    this.beamAngle = 0;
    this.fuel = 100;
    this.banished = 0;
    this.targetBanish = 6 + this.level;
    this.wisps = [
      { x: 160, y: 120, hp: 100 },
      { x: 800, y: 140, hp: 100 },
      { x: 180, y: 420, hp: 100 },
      { x: 780, y: 410, hp: 100 }
    ];
    this.flasks = [
      { x: 300, y: 270, taken: false },
      { x: 660, y: 270, taken: false }
    ];
  }

  update(dt) {
    this.time += dt;
    const mx = (this.input.anyDown(['KeyD']) ? 1 : 0) - (this.input.anyDown(['KeyA']) ? 1 : 0);
    const my = (this.input.anyDown(['KeyS']) ? 1 : 0) - (this.input.anyDown(['KeyW']) ? 1 : 0);
    this.px = Math.max(30, Math.min(this.W - 30, this.px + mx * 190 * dt));
    this.py = Math.max(30, Math.min(this.H - 30, this.py + my * 190 * dt));

    const rot = (this.input.anyDown(['KeyE', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyQ', 'ArrowLeft']) ? 1 : 0);
    this.beamAngle += rot * 3.0 * dt;

    this.fuel = Math.max(0, this.fuel - 3.2 * dt);

    for (const f of this.flasks) {
      if (!f.taken && Math.hypot(f.x - this.px, f.y - this.py) < 28) {
        f.taken = true;
        this.fuel = Math.min(100, this.fuel + 40);
        this.fx.burst(f.x, f.y, { count: 16, colors: ['#4ade80', '#facc15'], speed: 150 });
        this.fx.floatText(f.x, f.y - 20, '+40% OIL', '#4ade80', 15);
        if (this.sound?.score) this.sound.score();
      }
    }

    for (const w of this.wisps) {
      const dx = w.x - this.px;
      const dy = w.y - this.py;
      const dist = Math.hypot(dx, dy) || 1;
      const ang = Math.atan2(dy, dx);
      const diff = Math.abs(Math.atan2(Math.sin(ang - this.beamAngle), Math.cos(ang - this.beamAngle)));

      if (dist < 220 && diff < 0.45 && this.fuel > 0) {
        w.hp -= 115 * dt;
        if (Math.random() < 0.35) this.fx.trail(w.x, w.y, { color: '#fef08a', size: 4, life: 0.25 });
        if (w.hp <= 0) {
          this.banished++;
          this.fx.burst(w.x, w.y, { count: 20, colors: ['#a855f7', '#fde047', '#fff'], speed: 190 });
          this.fx.floatText(w.x, w.y - 24, 'BANISHED +180', '#e879f9', 16);
          this.reportScore(this.score + 180);
          w.x = Math.random() < 0.5 ? 60 : this.W - 60;
          w.y = 80 + Math.random() * 380;
          w.hp = 100;
          if (this.sound?.score) this.sound.score();
        }
      } else {
        w.x -= (dx / dist) * 52 * dt;
        w.y -= (dy / dist) * 52 * dt;
        if (dist < 22) {
          this.fuel = Math.max(0, this.fuel - 25 * dt);
        }
      }
    }

    if (this.banished >= this.targetBanish) {
      this.finishStage(this.fuel >= 45 ? 3 : 2);
    } else if (this.fuel <= 0) {
      this.failGame();
    }
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    const bg = ctx.createRadialGradient(this.px, this.py, 20, w * 0.5, h * 0.5, 580);
    bg.addColorStop(0, '#1e1b4b'); bg.addColorStop(1, '#020617');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

    // Directional golden lantern beam cone
    const cone = ctx.createRadialGradient(this.px, this.py, 10, this.px, this.py, 235);
    cone.addColorStop(0, 'rgba(254, 240, 138, 0.48)');
    cone.addColorStop(0.6, 'rgba(250, 204, 21, 0.22)');
    cone.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath(); ctx.moveTo(this.px, this.py); ctx.arc(this.px, this.py, 230, this.beamAngle - 0.44, this.beamAngle + 0.44); ctx.closePath(); ctx.fill();

    for (const f of this.flasks) {
      if (f.taken) continue;
      drawBevelBlock(ctx, f.x - 10, f.y - 12, 20, 24, '#4ade80', '#15803d', 5, '#bbf7d0');
    }

    for (const sp of this.wisps) {
      drawOrb(ctx, sp.x, sp.y + Math.sin(this.time * 5 + sp.x) * 4, 15, '#f3e8ff', '#a855f7', '#581c87');
    }

    drawCharacterSprite(ctx, this.px, this.py, { scale: 1.05, bodyCol: '#f59e0b', trimCol: '#1e293b', facing: Math.cos(this.beamAngle) >= 0 ? 1 : -1, hat: 'helmet' });

    drawGlassHud(ctx, w, 'Lantern Bearer', [
      { text: `Wisps: ${this.banished}/${this.targetBanish}`, color: '#e879f9' },
      { text: `Oil ${Math.round(this.fuel)}%`, color: this.fuel > 30 ? '#facc15' : '#ef4444' },
    ], '[WASD] Move • [Q/E] Aim Lantern Beam');
  }
}

export default LanternBearer;
