import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class PaperKnight extends BaseCanvas2DGame {
  setupWorld() {
    this.time = 0;
    this.px = 110;
    this.py = 385;
    this.vy = 0;
    this.flat = false;
    this.gates = [
      { x: 310, gapBottom: 392, w: 68, passed: false },
      { x: 540, gapBottom: 392, w: 68, passed: false },
      { x: 750, gapBottom: 392, w: 68, passed: false },
    ];
    this.petals = Array.from({ length: 18 }, (_, i) => ({
      x: (i * 83) % 960, y: (i * 47) % 420, vx: -28 - (i % 4) * 9, vy: 22 + (i % 3) * 8, r: i
    }));
    this.reportScore(110);
  }

  update(dt) {
    this.time += dt;
    this.flat = this.input.isDown('KeyS') || this.input.isDown('ArrowDown');
    const moveRight = this.input.isDown('KeyD') || this.input.isDown('ArrowRight');
    const moveLeft = this.input.isDown('KeyA') || this.input.isDown('ArrowLeft');

    const speed = (moveRight ? 245 : 135) - (moveLeft ? 190 : 0);
    this.px = Math.max(40, this.px + speed * dt);

    if ((this.input.consumePress('Space') || this.input.consumePress('KeyW')) && this.py >= 384 && !this.flat) {
      this.vy = -420;
      this.fx.burst(this.px, 412, { count: 10, colors: ['#fef3c7', '#fb7185'], speed: 120, size: 4 });
      if (this.sound?.jump) this.sound.jump();
    }

    this.vy += 1050 * dt;
    this.py += this.vy * dt;
    if (this.py >= 385) { this.py = 385; this.vy = 0; }

    if (this.flat) {
      this.fx.trail(this.px - 22, 405, { color: '#fb7185', size: 3.5, life: 0.22 });
    }

    for (const g of this.gates) {
      const hitHoriz = this.px + 14 > g.x && this.px - 14 < g.x + g.w;
      if (hitHoriz && !this.flat && this.py > 350) {
        this.px = g.x - 16;
        this.fx.shake(3, 0.1);
      }
      if (!g.passed && this.px > g.x + g.w) {
        g.passed = true;
        this.fx.burst(this.px, 390, { count: 14, colors: ['#fb7185', '#fef3c7'], speed: 150 });
        this.fx.floatText(this.px, 338, 'SLIP THROUGH!', '#991b1b', 15);
      }
    }

    for (const pt of this.petals) {
      pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      if (pt.x < -10) pt.x = this.W + 10;
      if (pt.y > 420) pt.y = -10;
    }

    this.reportScore(Math.round(this.px));
    if (this.px >= 870) {
      this.fx.burst(this.px, this.py, { count: 32, colors: ['#fb7185', '#f59e0b', '#fef3c7'], speed: 240 });
      this.finishStage(3);
    }
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    // Warm traditional Japanese rice-paper parchment backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#fef3c7');
    bg.addColorStop(0.7, '#fde68a');
    bg.addColorStop(1, '#d6b88c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle sumi-e ink mountain silhouette & crimson sun
    ctx.fillStyle = 'rgba(220, 38, 38, 0.72)';
    ctx.beginPath(); ctx.arc(760, 155, 58, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(120, 53, 15, 0.16)';
    ctx.beginPath(); ctx.moveTo(0, 415); ctx.lineTo(220, 220); ctx.lineTo(440, 340); ctx.lineTo(680, 195); ctx.lineTo(960, 360); ctx.lineTo(960, 415); ctx.fill();

    // Lacquered timber dojo floor
    drawBevelBlock(ctx, 0, 415, w, h - 415, '#78350f', '#451a03', 0, '#b45309');

    // Drifting sakura petals
    ctx.fillStyle = '#fb7185';
    for (const pt of this.petals) {
      ctx.save(); ctx.translate(pt.x, pt.y); ctx.rotate(this.time * 2 + pt.r);
      ctx.beginPath(); ctx.ellipse(0, 0, 5, 2.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Sliding bamboo shoji gate obstacles (must hold S to fold flat underneath)
    for (const g of this.gates) {
      drawBevelBlock(ctx, g.x, 90, g.w, 300, '#991b1b', '#450a0a', 6, '#fde68a');
      ctx.strokeStyle = '#fde68a44'; ctx.lineWidth = 2;
      for (let sy = 120; sy < 375; sy += 42) ctx.strokeRect(g.x + 8, sy, g.w - 16, 30);
    }

    // Origami Knight polygonal paper silhouette (folds razor flat when S held!)
    ctx.save();
    ctx.translate(this.px, this.py + (this.flat ? 22 : 0));
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(0, this.flat ? 6 : 28, this.flat ? 26 : 16, 4, 0, 0, Math.PI * 2); ctx.fill();
    if (this.flat) {
      // Folded origami paper plane dart
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(28, 0); ctx.lineTo(-24, -10); ctx.lineTo(-14, 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath(); ctx.moveTo(28, 0); ctx.lineTo(-14, 2); ctx.lineTo(-22, 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-16, -4, 18, 3);
    } else {
      // Upright folded origami samurai knight
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(18, 22); ctx.lineTo(-18, 22); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(18, 22); ctx.lineTo(0, 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath(); ctx.moveTo(-12, -18); ctx.lineTo(-28 - Math.sin(this.time * 12) * 5, -14); ctx.lineTo(-12, -10); ctx.fill();
    }
    ctx.restore();

    drawGlassHud(ctx, w, 'Paper Knight Fold', [
      { text: `${Math.round(this.px)} / 870m`, color: '#fbbf24' },
      { text: this.flat ? 'FOLDED FLAT!' : 'UPRIGHT', color: this.flat ? '#4ade80' : '#f8fafc' },
    ], '[Hold S] Fold Under Shoji Gates • [D] Advance');
  }
}

export default PaperKnight;
