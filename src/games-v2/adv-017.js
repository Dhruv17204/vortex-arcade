import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class MeteorSalvager extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Thrusters • Space: Tether-Line Pull Nearest Pod • Dodge Meteors • P: Pause';
  }

  setupWorld() {
    this.px = 480;
    this.py = 270;
    this.vx = 0;
    this.vy = 0;
    this.hull = 100;
    this.pods = [
      { x: 180, y: 120, salvaged: false },
      { x: 780, y: 140, salvaged: false },
      { x: 200, y: 420, salvaged: false },
      { x: 760, y: 400, salvaged: false }
    ];
    this.meteors = [
      { x: 320, y: 80, vx: 65, vy: 55, r: 20 },
      { x: 640, y: 460, vx: -70, vy: -50, r: 22 }
    ];
    this.salvaged = 0;
    this.tetherTarget = null;
  }

  update(dt) {
    const ax = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const ay = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);

    this.vx = (this.vx + ax * 260 * dt) * Math.pow(0.65, dt);
    this.vy = (this.vy + ay * 260 * dt) * Math.pow(0.65, dt);
    this.px = Math.max(25, Math.min(this.W - 25, this.px + this.vx * dt));
    this.py = Math.max(25, Math.min(this.H - 25, this.py + this.vy * dt));

    this.tetherTarget = null;
    if (this.input.anyDown(['Space'])) {
      let best = null;
      let bestD = 260;
      for (const p of this.pods) {
        if (p.salvaged) continue;
        const d = Math.hypot(p.x - this.px, p.y - this.py);
        if (d < bestD) { bestD = d; best = p; }
      }
      if (best) {
        this.tetherTarget = best;
        best.x += ((this.px - best.x) / bestD) * 240 * dt;
        best.y += ((this.py - best.y) / bestD) * 240 * dt;
      }
    }

    for (const p of this.pods) {
      if (!p.salvaged && Math.hypot(p.x - this.px, p.y - this.py) < 28) {
        p.salvaged = true;
        this.salvaged++;
        this.reportScore(this.score + 300);
        if (this.sound?.score) this.sound.score();
      }
    }

    for (const m of this.meteors) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.x < m.r || m.x > this.W - m.r) m.vx *= -1;
      if (m.y < m.r || m.y > this.H - m.r) m.vy *= -1;
      if (Math.hypot(m.x - this.px, m.y - this.py) < m.r + 14) {
        this.hull = Math.max(0, this.hull - 38 * dt);
      }
    }

    if (this.salvaged >= this.pods.length) {
      this.finishStage(this.hull >= 70 ? 3 : 2);
    } else if (this.hull <= 0) {
      this.failGame();
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, this.W, this.H);

    if (this.tetherTarget) {
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(this.px, this.py);
      ctx.lineTo(this.tetherTarget.x, this.tetherTarget.y);
      ctx.stroke();
    }

    for (const p of this.pods) {
      if (p.salvaged) continue;
      ctx.fillStyle = '#facc15';
      ctx.fillRect(p.x - 10, p.y - 10, 20, 20);
    }

    for (const m of this.meteors) {
      ctx.fillStyle = '#78716c';
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(this.px, this.py, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 15px Inter, sans-serif';
    ctx.fillText(`PODS: ${this.salvaged}/${this.pods.length} • HULL: ${Math.round(this.hull)}% • SPACE: TETHER PULL`, 20, 30);
  }
}

export default MeteorSalvager;
