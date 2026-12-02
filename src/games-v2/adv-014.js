import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class GrappleSpire extends BaseCanvas2DGame {
  getControls() {
    return 'Space / W: Grapple Latch & Swing Up • A/D: Air Steer • Reach the Summit Before Crumbling Floor! • P: Pause';
  }

  setupWorld() {
    this.px = 480;
    this.py = 450;
    this.vx = 0;
    this.vy = 0;
    this.anchor = null;
    this.lavaY = 560;
    this.summitY = -650;
    this.pegs = [];
    for (let y = 340; y >= this.summitY + 60; y -= 140) {
      this.pegs.push({ x: 280 + ((Math.abs(y) / 140) % 2) * 400, y });
    }
  }

  update(dt) {
    const steer = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    const latching = this.input.anyDown(['Space', 'KeyW', 'ArrowUp']);

    if (latching && !this.anchor) {
      let best = null;
      let bestDist = 320;
      for (const p of this.pegs) {
        const d = Math.hypot(p.x - this.px, p.y - this.py);
        if (p.y < this.py + 40 && d < bestDist) {
          bestDist = d;
          best = p;
        }
      }
      if (best) {
        this.anchor = best;
        this.vy = -340;
        if (this.sound?.jump) this.sound.jump();
      }
    } else if (!latching) {
      this.anchor = null;
    }

    if (this.anchor) {
      const dx = this.anchor.x - this.px;
      const dy = this.anchor.y - this.py;
      this.vx += dx * 4.5 * dt + steer * 180 * dt;
      this.vy += dy * 4.5 * dt;
    } else if (this.py < 450 || this.vx !== 0) {
      this.vx += steer * 260 * dt;
      this.vy += 420 * dt;
    }

    this.vx *= Math.pow(0.75, dt);
    this.px += this.vx * dt;
    this.py += this.vy * dt;
    // Starting stone ledge safety before first grapple
    if (this.py > 450 && this.lavaY > 470 && Math.abs(this.px - 480) < 160 && !this.anchor && this.vy >= 0 && this.py < 475) {
      this.py = 450;
      this.vy = 0;
    }

    // Wall-kick bounce off spire walls
    if (this.px < 120) { this.px = 120; this.vx = Math.abs(this.vx) + 120; }
    if (this.px > 840) { this.px = 840; this.vx = -Math.abs(this.vx) - 120; }

    this.lavaY -= (26 + this.level * 2) * dt;
    const heightClimbed = Math.max(0, Math.round(450 - this.py));
    this.reportScore(heightClimbed);

    if (this.py <= this.summitY) {
      this.finishStage(3);
    } else if (this.py >= this.lavaY) {
      this.failGame();
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, this.W, this.H);

    const camY = this.py - 320;
    ctx.save();
    ctx.translate(0, -camY);

    // Tower walls
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, this.summitY - 200, 100, 1600);
    ctx.fillRect(860, this.summitY - 200, 100, 1600);

    // Summit gate
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(360, this.summitY - 20, 240, 24);

    for (const p of this.pegs) {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.anchor) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(this.px, this.py);
      ctx.lineTo(this.anchor.x, this.anchor.y);
      ctx.stroke();
    }

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(this.px, this.py, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ea580c';
    ctx.fillRect(100, this.lavaY, 760, 300);

    ctx.restore();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 15px Inter, sans-serif';
    ctx.fillText(`ALTITUDE: ${Math.max(0, Math.round(450 - this.py))} / ${450 - this.summitY}m`, 20, 30);
  }
}

export default GrappleSpire;
