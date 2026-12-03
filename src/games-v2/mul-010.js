import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawBevelBlock, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class CastleBuildersDuel extends BaseCanvas2DGame {
  setupWorld() {
    this.time = 0;
    this.p1H = 1;
    this.aiH = 1;
    this.aiCd = 0.72;
    this.p1Bounce = 0;
    this.aiBounce = 0;
    this.reportScore(150);
  }

  update(dt) {
    this.time += dt;
    this.p1Bounce = Math.max(0, this.p1Bounce - dt * 5);
    this.aiBounce = Math.max(0, this.aiBounce - dt * 5);

    if (this.input.consumePress('Space') || this.input.consumePress('KeyW')) {
      this.p1H++;
      this.p1Bounce = 1;
      const topY = 448 - this.p1H * 36;
      this.fx.burst(235, topY, { count: 16, colors: ['#38bdf8', '#e2e8f0', '#facc15'], speed: 160, size: 5 });
      this.fx.ring(235, topY, { color: '#38bdf8', maxRadius: 48 });
      this.fx.floatText(235, topY - 26, '+1 FLOOR', '#38bdf8', 15);
      this.fx.shake(4, 0.14);
      if (this.sound?.click) this.sound.click();
    }

    if (this.input.consumePress('ArrowUp')) {
      this.aiH++;
      this.aiBounce = 1;
      this.fx.burst(725, 448 - this.aiH * 36, { count: 14, colors: ['#f43f5e', '#facc15'], speed: 150 });
    } else {
      this.aiCd -= dt;
      if (this.aiCd <= 0) {
        this.aiCd = Math.max(0.45, 0.78 - (this.level || 1) * 0.04);
        this.aiH++;
        this.aiBounce = 1;
        this.fx.burst(725, 448 - this.aiH * 36, { count: 10, colors: ['#fb7185', '#cbd5e1'], speed: 120, size: 4 });
      }
    }

    const pts = this.p1H * 150;
    this.reportScore(pts);
    if (this.p1H >= 8) {
      this.fx.burst(235, 160, { count: 40, colors: ['#facc15', '#38bdf8', '#ffffff'], speed: 260 });
      this.finishStage(3);
    } else if (this.aiH >= 10 && this.onGameOver) {
      this.ended = true;
      this.onGameOver(pts);
    }
  }

  _drawTower(ctx, x, floors, colTop, colBot, trim, bounce, time, crownSide) {
    const bw = 152;
    for (let i = 0; i < floors; i++) {
      const lift = i === floors - 1 ? bounce * 6 : 0;
      const y = 450 - (i + 1) * 36 - lift;
      drawBevelBlock(ctx, x - bw / 2, y, bw, 33, colTop, colBot, 5, trim);
      // Illuminated arched castle windows
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.arc(x - 36, y + 14, 6, Math.PI, 0); ctx.fillRect(x - 42, y + 14, 12, 12); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 36, y + 14, 6, Math.PI, 0); ctx.fillRect(x + 30, y + 14, 12, 12); ctx.fill();
    }
    // Roof battlements & animated silk banner
    const roofY = 450 - floors * 36 - bounce * 6;
    for (let b = -2; b <= 2; b++) {
      drawBevelBlock(ctx, x + b * 30 - 11, roofY - 14, 22, 16, colTop, colBot, 3, trim);
    }
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, roofY - 14); ctx.lineTo(x, roofY - 58); ctx.stroke();
    ctx.fillStyle = trim;
    const wave = Math.sin(time * 5 + crownSide) * 5;
    ctx.beginPath();
    ctx.moveTo(x + 2, roofY - 56);
    ctx.quadraticCurveTo(x + 26, roofY - 52 + wave, x + 48, roofY - 46 + wave);
    ctx.lineTo(x + 2, roofY - 34);
    ctx.closePath();
    ctx.fill();
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    drawSky(ctx, w, h, '#1e3a8a', '#0284c7', '#fbbf24', { time: this.time, sun: { x: 480, y: 150, r: 46 }, clouds: 5 });
    drawParallaxHills(ctx, w, h, this.time * 3, [
      { color: '#1e293b55', speed: 0.2, baseY: 360, amp: 34, freq: 0.007 },
      { color: '#166534', speed: 0.35, baseY: 430, amp: 14, freq: 0.012 },
    ]);

    // Stone courtyard meadow
    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, 448, w, h - 448);
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 444, w, 12);

    // Crane rigging ropes dropping from top
    ctx.strokeStyle = 'rgba(255,255,255,0.24)'; ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(235, 56); ctx.lineTo(235, 450 - this.p1H * 36); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(725, 56); ctx.lineTo(725, 450 - this.aiH * 36); ctx.stroke();
    ctx.setLineDash([]);

    // Player & Rival Towers
    this._drawTower(ctx, 235, this.p1H, '#475569', '#1e293b', '#38bdf8', this.p1Bounce, this.time, 0);
    this._drawTower(ctx, 725, this.aiH, '#57534e', '#292524', '#f43f5e', this.aiBounce, this.time, 2);

    // Animated Builder Guild Mascots at base
    drawCharacterSprite(ctx, 115, 430, { scale: 1.15, bodyCol: '#38bdf8', trimCol: '#0f172a', facing: 1, walkPhase: this.time * 7, hat: 'crown' });
    drawCharacterSprite(ctx, 845, 430, { scale: 1.15, bodyCol: '#f43f5e', trimCol: '#450a0a', facing: -1, walkPhase: this.time * 7, hat: 'helmet' });

    drawGlassHud(ctx, w, 'Castle Builders Duel', [
      { text: `You: ${this.p1H}/8`, color: '#38bdf8' },
      { text: `Rival: ${this.aiH}/10`, color: '#fb7185' },
    ], '[SPACE] Drop Stone Floor • [↑] P2');
  }
}

export default CastleBuildersDuel;
