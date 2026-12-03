import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawOrb, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class GrappleSpire extends BaseCanvas2DGame {
  getControls() {
    return 'Space / W: Grapple Latch & Swing Up • A/D: Air Steer • Reach the Summit Before Crumbling Floor! • P: Pause';
  }

  setupWorld() {
    this.time = 0;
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
    this.time += dt;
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
        const screenY = this.py - (this.py - 320);
        this.fx.burst(this.px, screenY, { count: 12, colors: ['#38bdf8', '#facc15'], speed: 150 });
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
    if (this.py > 450 && this.lavaY > 470 && Math.abs(this.px - 480) < 160 && !this.anchor && this.vy >= 0 && this.py < 475) {
      this.py = 450;
      this.vy = 0;
    }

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
    const w = this.W, h = this.H;
    drawSky(ctx, w, h, '#090d1a', '#1e1b4b', '#7c2d12', { time: this.time, stars: 36 });

    const camY = this.py - 320;
    ctx.save();
    ctx.translate(0, -camY);

    // Chiseled Stone Masonry Spire Walls
    drawBevelBlock(ctx, 0, this.summitY - 200, 102, 1600, '#475569', '#1e293b', 0, '#64748b');
    drawBevelBlock(ctx, 858, this.summitY - 200, 102, 1600, '#475569', '#1e293b', 0, '#64748b');

    // Summit Extraction Arch
    drawBevelBlock(ctx, 360, this.summitY - 24, 240, 28, '#4ade80', '#15803d', 8, '#bbf7d0');

    // Golden Hook Pegs
    for (const p of this.pegs) {
      drawOrb(ctx, p.x, p.y, 11, '#fef08a', '#facc15', '#b45309');
    }

    // Energy Tether Cable
    if (this.anchor) {
      ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(this.px, this.py); ctx.lineTo(this.anchor.x, this.anchor.y); ctx.stroke();
    }

    drawCharacterSprite(ctx, this.px, this.py, { scale: 1.05, bodyCol: '#38bdf8', trimCol: '#0f172a', hat: 'bandana', shadow: false });

    // Glowing Molten Magma Rising Floor
    const lavaG = ctx.createLinearGradient(0, this.lavaY, 0, this.lavaY + 260);
    lavaG.addColorStop(0, '#fde047'); lavaG.addColorStop(0.18, '#f97316'); lavaG.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = lavaG;
    ctx.fillRect(102, this.lavaY, 756, 320);

    ctx.restore();

    drawGlassHud(ctx, w, 'Grapple Spire', [
      { text: `${Math.max(0, Math.round(450 - this.py))} / ${450 - this.summitY}m`, color: '#38bdf8' },
      { text: this.anchor ? 'LATCHED!' : 'FREEFALL', color: '#facc15' },
    ], '[SPACE/W] Grapple Hook • [A/D] Swing');
  }
}

export default GrappleSpire;
