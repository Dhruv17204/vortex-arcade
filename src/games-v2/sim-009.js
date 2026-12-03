import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class BioDomeBotanist extends BaseCanvas2DGame {
  getControls() {
    return '1: Mist Humidity • 2: UV Grow Lamps • 3: Release Pollinators • Space: Harvest Bloom • P: Pause';
  }
  setupWorld() {
    this.humidity = 62; this.uv = 70; this.pollen = 40;
    this.blooms = 0; this.growth = 25;
  }
  update(dt) {
    if (this.input.consumePress('Digit1')) { this.humidity = Math.min(100, this.humidity + 22); this.fx.burst(480, 200, { count: 12, colors: ['#38bdf8', '#bae6fd'], speed: 120 }); this.sound?.click?.(); }
    if (this.input.consumePress('Digit2')) { this.uv = Math.min(100, this.uv + 22); this.fx.burst(480, 150, { count: 12, colors: ['#facc15', '#fef08a'], speed: 120 }); this.sound?.click?.(); }
    if (this.input.consumePress('Digit3')) { this.pollen = Math.min(100, this.pollen + 28); this.fx.burst(480, 300, { count: 14, colors: ['#f472b6', '#facc15'], speed: 140 }); this.sound?.score?.(); }
    if (this.input.consumePress('Space') && this.growth >= 100) {
      this.growth = 20; this.blooms++; this.sound?.collect?.();
      this.fx.burst(480, 210, { count: 22, colors: ['#4ade80', '#facc15', '#f472b6'], speed: 180 });
      this.fx.floatText(480, 175, 'BLOOM HARVESTED!', '#4ade80', 18);
    }
    this.humidity = Math.max(0, this.humidity - 3.5 * dt);
    this.uv = Math.max(0, this.uv - 3.0 * dt);
    this.pollen = Math.max(0, this.pollen - 2.5 * dt);
    const rate = (this.humidity > 40 && this.uv > 40) ? 18 : 6;
    this.growth = Math.min(100, this.growth + rate * dt);
    this.reportScore(this.blooms * 200 + Math.round(this.growth));
    if (this.blooms >= 3) this.finishStage(3);
  }
  draw(ctx) {
    // Starry Exoplanet Conservatory Backdrop
    drawSky(ctx, this.W, this.H, '#022c22', '#052e16', '#064e3b', { stars: true });

    // Glass Geodesic Biome Dome Arch
    ctx.strokeStyle = 'rgba(134, 239, 172, 0.35)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(480, 420, 260, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = 'rgba(20, 83, 45, 0.45)'; ctx.fill();

    // UV Sun Lamp Beam Glow
    const uvAlpha = Math.max(0.05, this.uv / 320);
    ctx.fillStyle = `rgba(250, 204, 21, ${uvAlpha})`;
    ctx.beginPath(); ctx.moveTo(410, 145); ctx.lineTo(550, 145); ctx.lineTo(640, 400); ctx.lineTo(320, 400); ctx.fill();

    // Rich Soil Planter Bed & Growing Stem + Blossom Crown
    drawBevelBlock(ctx, 290, 390, 380, 36, '#78350f', '#451a03', 8, '#d97706');
    const h = this.growth * 1.9;
    drawBevelBlock(ctx, 466, 390 - h, 28, h, '#4ade80', '#15803d', 8, '#bbf7d0');
    drawOrb(ctx, 480, 390 - h, 14 + (this.growth / 100) * 14, '#ffffff', this.growth >= 100 ? '#facc15' : '#f472b6', '#15803d');

    drawGlassHud(ctx, this.W, 'BIODOME BOTANIST', [
      { label: 'BLOOMS', value: `${this.blooms}/3`, color: '#facc15' },
      { label: 'GROWTH', value: `${Math.round(this.growth)}%`, color: '#4ade80' },
      { label: 'HUM/UV', value: `${Math.round(this.humidity)}% / ${Math.round(this.uv)}%`, color: '#38bdf8' }
    ], '1: MIST • 2: UV • SPACE: HARVEST');
  }
}
export default BioDomeBotanist;
