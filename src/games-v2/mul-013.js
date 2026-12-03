import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class TugOfWarGiants extends BaseCanvas2DGame {
  setupWorld() {
    this.time = 0;
    this.rope = 0;
    this.ropeVel = 0;
    this.aiCd = 0.28;
    this.pulls = 0;
    this.mudSplashCd = 0;
    this.strain = 0;
    this.reportScore(0);
  }

  update(dt) {
    this.time += dt;
    this.mudSplashCd = Math.max(0, this.mudSplashCd - dt);
    this.strain = Math.max(0, this.strain - dt * 2.5);

    const p1Pull = this.input.consumePress('Space') || this.input.consumePress('KeyA');
    const p2Pull = this.input.consumePress('ArrowRight') || this.input.consumePress('KeyL');

    if (p1Pull) {
      this.ropeVel -= 95;
      this.rope -= 11;
      this.pulls++;
      this.strain = 1;
      this.fx.burst(340 + this.rope, 340, { count: 8, colors: ['#fde047', '#38bdf8', '#92400e'], speed: 130, size: 4 });
      this.fx.floatText(280, 240, 'HEAVE!', '#38bdf8', 15);
      this.fx.shake(4, 0.12);
      if (this.sound?.click) this.sound.click();
    }

    if (p2Pull) {
      this.ropeVel += 95;
      this.rope += 11;
      this.fx.burst(620 + this.rope, 340, { count: 8, colors: ['#fb7185', '#facc15', '#92400e'], speed: 130, size: 4 });
    } else {
      this.aiCd -= dt;
      if (this.aiCd <= 0) {
        this.aiCd = Math.max(0.18, 0.34 - (this.level || 1) * 0.02);
        this.ropeVel += 48;
        this.rope += 4.5;
        if (this.mudSplashCd <= 0) {
          this.mudSplashCd = 0.25;
          this.fx.trail(620 + this.rope, 365, { color: '#78350f', size: 5, life: 0.3, vy: -40 });
        }
      }
    }

    this.rope += this.ropeVel * dt * 0.25;
    this.ropeVel *= Math.pow(0.08, dt);

    const pts = Math.max(0, Math.round(-this.rope * 12) + this.pulls * 15);
    this.reportScore(pts);

    if (this.rope <= -100) {
      this.fx.burst(480, 280, { count: 36, colors: ['#facc15', '#38bdf8', '#4ade80', '#ffffff'], speed: 260, size: 7, life: 0.9 });
      this.finishStage(3);
    } else if (this.rope >= 100 && this.onGameOver) {
      this.ended = true;
      this.onGameOver(pts);
    }
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    drawSky(ctx, w, h, '#0284c7', '#7dd3fc', '#fde68a', { time: this.time, sun: { x: 150, y: 110, r: 38 }, clouds: 5 });
    drawParallaxHills(ctx, w, h, this.time * 4, [
      { color: '#1e3a8a33', speed: 0.2, baseY: 310, amp: 28, freq: 0.006 },
      { color: '#166534', speed: 0.4, baseY: 360, amp: 18, freq: 0.01 },
    ]);

    // Stadium ground & turf stripes
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#15803d' : '#16a34a';
      ctx.fillRect(i * (w / 12), 360, w / 12 + 1, h - 360);
    }
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(0, 358, w, 4);

    // Arena festoon flags
    const flagCols = ['#ef4444', '#facc15', '#38bdf8', '#22c55e', '#f97316'];
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 72); ctx.quadraticCurveTo(w * 0.5, 118, w, 72); ctx.stroke();
    for (let i = 0; i < 16; i++) {
      const t = (i + 0.5) / 16;
      const fx = t * w;
      const fy = (1 - t) * (1 - t) * 72 + 2 * (1 - t) * t * 118 + t * t * 72;
      ctx.fillStyle = flagCols[i % flagCols.length];
      ctx.beginPath(); ctx.moveTo(fx - 12, fy); ctx.lineTo(fx + 12, fy); ctx.lineTo(fx + Math.sin(this.time * 4 + i) * 3, fy + 22); ctx.closePath(); ctx.fill();
    }

    // Center mud pit & win/loss boundary stakes
    const pitG = ctx.createRadialGradient(w * 0.5, 420, 12, w * 0.5, 420, 115);
    pitG.addColorStop(0, '#451a03'); pitG.addColorStop(0.75, '#78350f'); pitG.addColorStop(1, 'rgba(120,53,15,0)');
    ctx.fillStyle = pitG;
    ctx.beginPath(); ctx.ellipse(w * 0.5, 420, 118, 34, 0, 0, Math.PI * 2); ctx.fill();

    // Left win stake (-100) & Right danger stake (+100)
    [380, 580].forEach((sx, idx) => {
      ctx.fillStyle = idx === 0 ? '#38bdf8' : '#ef4444';
      ctx.fillRect(sx - 3, 336, 6, 42);
      ctx.beginPath(); ctx.arc(sx, 334, 7, 0, Math.PI * 2); ctx.fill();
    });

    const rx = this.rope * 1.1;
    // Left team (3 articulated pullers leaning back)
    const lean = -0.18 - this.strain * 0.14;
    for (let i = 0; i < 3; i++) {
      const px = 210 + i * 54 + rx;
      ctx.save();
      ctx.translate(px, 348);
      ctx.rotate(lean);
      drawCharacterSprite(ctx, 0, -14, { scale: 1.15 - i * 0.05, bodyCol: '#0ea5e9', trimCol: '#0f172a', facing: 1, walkPhase: this.time * 8 + i, hat: i === 2 ? 'bandana' : 'none', shadow: false });
      ctx.restore();
    }

    // Right team (3 articulated AI/P2 giants leaning right)
    for (let i = 0; i < 3; i++) {
      const px = 750 - i * 54 + rx;
      ctx.save();
      ctx.translate(px, 348);
      ctx.rotate(0.22);
      drawCharacterSprite(ctx, 0, -14, { scale: 1.18 - i * 0.05, bodyCol: '#f43f5e', trimCol: '#450a0a', facing: -1, walkPhase: this.time * 7 + i, hat: i === 2 ? 'helmet' : 'none', shadow: false });
      ctx.restore();
    }

    // Braided tension rope + center pennant ribbon
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(190 + rx, 332);
    ctx.quadraticCurveTo(w * 0.5 + rx, 338 + Math.sin(this.time * 18) * 2, 770 + rx, 332);
    ctx.stroke();

    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 8]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Knot & silk flag at rope center
    const knotX = w * 0.5 + rx;
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.moveTo(knotX - 6, 332); ctx.lineTo(knotX + 10, 356); ctx.lineTo(knotX - 10, 362); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b45309';
    ctx.beginPath(); ctx.arc(knotX, 332, 8, 0, Math.PI * 2); ctx.fill();

    // Tension meter bar at bottom center
    ctx.fillStyle = 'rgba(15,23,42,0.72)';
    ctx.beginPath(); ctx.roundRect(w * 0.5 - 160, h - 48, 320, 18, 9); ctx.fill();
    const prog = Math.max(0, Math.min(1, (-this.rope + 100) / 200));
    const meterG = ctx.createLinearGradient(w * 0.5 - 156, 0, w * 0.5 + 156, 0);
    meterG.addColorStop(0, '#ef4444'); meterG.addColorStop(0.5, '#facc15'); meterG.addColorStop(1, '#38bdf8');
    ctx.fillStyle = meterG;
    ctx.beginPath(); ctx.roundRect(w * 0.5 - 156, h - 44, 312 * prog, 10, 5); ctx.fill();

    drawGlassHud(ctx, w, 'Tug of War Giants', [
      { text: `Pull: ${Math.round(-this.rope)} / 100`, color: '#38bdf8' },
      { text: `Pulls: ${this.pulls}`, color: '#facc15' },
    ], 'Mash SPACE / A to Pull • L / → for 2P');
  }
}

export default TugOfWarGiants;
