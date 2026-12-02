import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class LanternBearer extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Move • Q/E or Left/Right: Aim Lantern Beam • Collect Oil Flasks & Banish Wisps • P: Pause';
  }

  setupWorld() {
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
        if (w.hp <= 0) {
          this.banished++;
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
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, this.W, this.H);

    // Directional lantern cone
    ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
    ctx.beginPath();
    ctx.moveTo(this.px, this.py);
    ctx.arc(this.px, this.py, 220, this.beamAngle - 0.42, this.beamAngle + 0.42);
    ctx.closePath();
    ctx.fill();

    for (const f of this.flasks) {
      if (f.taken) continue;
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(f.x - 8, f.y - 10, 16, 20);
    }

    for (const w of this.wisps) {
      ctx.fillStyle = '#a855f7';
      ctx.beginPath();
      ctx.arc(w.x, w.y, 13, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(this.px, this.py, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 15px Inter, sans-serif';
    ctx.fillText(`WISPS BANISHED: ${this.banished}/${this.targetBanish} • LANTERN OIL: ${Math.round(this.fuel)}%`, 20, 30);
  }
}

export default LanternBearer;
