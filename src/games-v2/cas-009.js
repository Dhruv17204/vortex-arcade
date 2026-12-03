import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawCharacterSprite, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class PinataSmash extends BaseCanvas2DGame {
  setupWorld() {
    this.time = 0;
    this.hits = 0;
    this.angle = 0;
    this.angVel = 0;
    this.swing = 0;
    this.combo = 0;
    this.candies = [];
    this.reportScore(0);
  }

  update(dt) {
    this.time += dt;
    this.swing = Math.max(0, this.swing - dt * 5);

    // Damped pendulum swing of pinata
    const spring = -18 * this.angle;
    this.angVel = (this.angVel + spring * dt) * Math.pow(0.25, dt);
    this.angle += this.angVel * dt;

    for (let i = this.candies.length - 1; i >= 0; i--) {
      const c = this.candies[i];
      c.vy += 620 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vr * dt;
      if (c.y >= 468) {
        c.y = 468;
        c.vy *= -0.35;
        c.vx *= 0.72;
        c.life -= dt * 0.4;
      }
      if (c.life <= 0) this.candies.splice(i, 1);
    }

    if (this.input.consumePress('Space') || this.input.consumePress('KeyJ')) {
      this.hits++;
      this.swing = 1;
      const sweetSpot = Math.abs(this.angle) < 0.25;
      this.combo = sweetSpot ? this.combo + 1 : 1;
      this.angVel += (Math.random() > 0.35 ? 1 : -1) * (4.2 + Math.min(3, this.combo));

      const px = 480 + Math.sin(this.angle) * 145;
      const py = 72 + Math.cos(this.angle) * 155;
      const cols = ['#ec4899', '#facc15', '#38bdf8', '#4ade80', '#f97316'];
      this.fx.burst(px, py, { count: 22, colors: cols, speed: 240, size: 6, shape: 'square' });
      this.fx.ring(px, py, { color: sweetSpot ? '#facc15' : '#ec4899', maxRadius: 68 });
      this.fx.floatText(px, py - 24, sweetSpot ? `SWEET SMASH x${this.combo}!` : '+150 CANDY!', '#fef08a', 17);
      this.fx.shake(7, 0.18);

      for (let i = 0; i < 6; i++) {
        this.candies.push({
          x: px, y: py,
          vx: (Math.random() - 0.5) * 290,
          vy: -120 - Math.random() * 140,
          rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10,
          col: cols[(this.hits + i) % cols.length],
          life: 2.5,
        });
      }
      if (this.sound?.hit) this.sound.hit();
    }

    this.reportScore(this.hits * 150 + this.combo * 25);
    if (this.hits >= 8) {
      this.fx.burst(480, 220, { count: 44, colors: ['#ec4899', '#facc15', '#38bdf8', '#4ade80'], speed: 300, size: 7 });
      this.finishStage(3);
    }
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    drawSky(ctx, w, h, '#27121b', '#581c87', '#c2410c', { time: this.time, stars: 26, sun: { x: 820, y: 120, r: 40 } });

    // Festive courtyard floor tiles
    drawBevelBlock(ctx, 0, 466, w, h - 466, '#78350f', '#451a03', 0, '#d97706');

    // Overhead triangle carnival bunting flags
    const bCols = ['#ec4899', '#facc15', '#38bdf8', '#4ade80', '#f97316'];
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 62); ctx.quadraticCurveTo(w * 0.5, 92, w, 62); ctx.stroke();
    for (let i = 0; i < 18; i++) {
      const t = (i + 0.5) / 18;
      const fx = t * w;
      const fy = (1 - t) * (1 - t) * 62 + 2 * (1 - t) * t * 92 + t * t * 62;
      ctx.fillStyle = bCols[i % bCols.length];
      ctx.beginPath(); ctx.moveTo(fx - 12, fy); ctx.lineTo(fx + 12, fy); ctx.lineTo(fx + Math.sin(this.time * 5 + i) * 3, fy + 22); ctx.closePath(); ctx.fill();
    }

    // Swinging braided rope + colorful papier-mache pinata
    const px = 480 + Math.sin(this.angle) * 145;
    const py = 72 + Math.cos(this.angle) * 155;
    ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(480, 72); ctx.lineTo(px, py); ctx.stroke();

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-this.angle * 0.8);
    // Star/Donkey pinata body stripes
    const stripes = ['#ec4899', '#facc15', '#38bdf8', '#4ade80', '#f97316'];
    for (let s = 0; s < 5; s++) {
      ctx.fillStyle = stripes[s];
      ctx.beginPath(); ctx.roundRect(-36, -30 + s * 12, 72, 13, 4); ctx.fill();
    }
    // Pinata horns / tassels
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.moveTo(-26, -30); ctx.lineTo(-36, -50); ctx.lineTo(-14, -30); ctx.fill();
    ctx.beginPath(); ctx.moveTo(26, -30); ctx.lineTo(36, -50); ctx.lineTo(14, -30); ctx.fill();
    // Expressive eyes
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(-12, -8, 4, 0, Math.PI * 2); ctx.arc(12, -8, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Scattered wrapped candies on floor
    for (const c of this.candies) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.col;
      ctx.beginPath(); ctx.roundRect(-8, -5, 16, 10, 4); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(-3, -5, 6, 10);
      ctx.restore();
    }

    // Articulated batter sprite + wooden bat swing arc
    drawCharacterSprite(ctx, 355, 434, { scale: 1.3, bodyCol: '#38bdf8', trimCol: '#1e293b', facing: 1, walkPhase: this.swing * 3, hat: 'bandana' });
    ctx.save();
    ctx.translate(375, 405);
    ctx.rotate(this.swing > 0 ? -0.9 : 0.7);
    if (this.swing > 0.2) {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(0, 0, 82, -1.6, -0.2); ctx.stroke();
    }
    drawBevelBlock(ctx, 0, -7, 94, 14, '#f59e0b', '#92400e', 6, '#fde68a');
    ctx.restore();

    drawGlassHud(ctx, w, 'Pinata Smash Fiesta', [
      { text: `Hits: ${this.hits}/8`, color: '#ec4899' },
      { text: `Combo x${this.combo}`, color: '#facc15' },
    ], '[SPACE] Swing Bat • Sweet Spot = Bonus!');
  }
}

export default PinataSmash;
