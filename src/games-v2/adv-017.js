import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class MeteorSalvager extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Thrusters • Space: Tether-Line Pull Nearest Pod • Dodge Meteors • P: Pause';
  }

  setupWorld() {
    this.time = 0;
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
    this.time += dt;
    const ax = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const ay = (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0) - (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0);

    this.vx = (this.vx + ax * 260 * dt) * Math.pow(0.65, dt);
    this.vy = (this.vy + ay * 260 * dt) * Math.pow(0.65, dt);
    this.px = Math.max(25, Math.min(this.W - 25, this.px + this.vx * dt));
    this.py = Math.max(25, Math.min(this.H - 25, this.py + this.vy * dt));
    if (ax || ay) this.fx.trail(this.px - ax * 12, this.py - ay * 12, { color: '#38bdf8', size: 4, life: 0.22 });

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
        this.fx.burst(p.x, p.y, { count: 20, colors: ['#facc15', '#38bdf8', '#fff'], speed: 180 });
        this.fx.floatText(p.x, p.y - 22, '+300 SALVAGE', '#facc15', 16);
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
        if (Math.random() < 0.4) this.fx.burst(this.px, this.py, { count: 6, colors: ['#ef4444', '#facc15'], speed: 130 });
      }
    }

    if (this.salvaged >= this.pods.length) {
      this.finishStage(this.hull >= 70 ? 3 : 2);
    } else if (this.hull <= 0) {
      this.failGame();
    }
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    drawSky(ctx, w, h, '#020617', '#0f172a', '#1e1b4b', { time: this.time, stars: 65 });

    // Energy Tether Tractor Beam
    if (this.tetherTarget) {
      ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(this.px, this.py); ctx.lineTo(this.tetherTarget.x, this.tetherTarget.y); ctx.stroke();
      ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 1.5; ctx.setLineDash([8, 6]); ctx.stroke(); ctx.setLineDash([]);
    }

    // Salvage Pods
    for (const p of this.pods) {
      if (p.salvaged) continue;
      drawBevelBlock(ctx, p.x - 12, p.y - 12, 24, 24, '#facc15', '#b45309', 6, '#fef08a');
    }

    // Rocky Shaded Meteors
    for (const m of this.meteors) {
      drawOrb(ctx, m.x, m.y, m.r, '#a8a29e', '#57534e', '#1c1917');
    }

    // Spacecraft Cruiser
    const ang = Math.atan2(this.vy, this.vx) || 0;
    ctx.save(); ctx.translate(this.px, this.py); ctx.rotate(ang);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-14, -12); ctx.lineTo(-8, 0); ctx.lineTo(-14, 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(3, 0, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    drawGlassHud(ctx, w, 'Meteor Salvager', [
      { text: `Pods ${this.salvaged}/${this.pods.length}`, color: '#facc15' },
      { text: `Hull ${Math.round(this.hull)}%`, color: this.hull > 45 ? '#38bdf8' : '#ef4444' },
    ], '[WASD] Thrusters • [SPACE] Tractor Tether Pull');
  }
}

export default MeteorSalvager;
