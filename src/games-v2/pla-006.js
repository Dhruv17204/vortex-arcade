import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawBevelBlock, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class MossAndStone extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Push Statue & Walk • Space/W: Jump • Push Statue Onto Weight Switch to Open Exit • P: Pause';
  }
  setupWorld() {
    this.px = 100; this.py = 380; this.vy = 0; this.statueX = 240; this.switchX = 460; this.gateOpen = false;
  }
  update(dt) {
    const move = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    let nx = Math.max(30, Math.min(this.W - 30, this.px + move * 200 * dt));
    if (Math.abs(nx - this.statueX) < 32 && this.py > 340) {
      this.statueX = Math.max(80, Math.min(620, this.statueX + move * 140 * dt));
      nx = this.statueX - Math.sign(move || 1) * 32;
    }
    if (!this.gateOpen && nx > 670) nx = 670;
    this.px = nx;
    if ((this.input.consumePress('Space') || this.input.consumePress('KeyW')) && this.py >= 379) { this.vy = -420; if (this.sound?.jump) this.sound.jump(); }
    this.vy += 900 * dt; this.py = Math.min(380, this.py + this.vy * dt); if (this.py === 380) this.vy = 0;
    if (!this.gateOpen && Math.abs(this.statueX - this.switchX) < 28) {
      this.gateOpen = true; this.reportScore(400);
      this.fx.burst(this.switchX, 390, { count: 16, colors: ['#4ade80', '#facc15'], speed: 150 });
      this.fx.floatText(680, 260, 'GATE UNLOCKED!', '#4ade80', 18);
      if (this.sound?.score) this.sound.score();
    }
    if (this.gateOpen && this.px >= 840) { this.reportScore(1000); this.finishStage(3); }
  }
  draw(ctx) {
    // Ancient Overgrown Mossy Jungle Temple Ruins
    drawSky(ctx, this.W, 400, '#022c22', '#064e3b', '#065f46', { stars: true });
    ctx.fillStyle = '#047857';
    for (const vx of [140, 320, 560, 780]) ctx.fillRect(vx, 0, 8, 120 + (vx % 70));

    // Mossy Stone Floor & Rune Weight Switch
    drawBevelBlock(ctx, 0, 400, this.W, 140, '#15803d', '#052e16', 0, '#4ade80');
    drawBevelBlock(ctx, this.switchX - 24, 392, 48, 10, this.gateOpen ? '#4ade80' : '#facc15', '#a16207', 4);

    if (!this.gateOpen) drawBevelBlock(ctx, 678, 255, 26, 145, '#a8a29e', '#57534e', 4, '#d6d3d1');

    // Carved Ancient Stone Golem Statue & Emerald Portal
    drawBevelBlock(ctx, this.statueX - 18, 352, 36, 48, '#cbd5e1', '#64748b', 6, '#e2e8f0');
    drawBevelBlock(ctx, 836, 316, 38, 84, '#4ade80', '#15803d', 8, '#bbf7d0');

    drawCharacterSprite(ctx, this.px, this.py + 20, {
      scale: 1.25, bodyCol: '#38bdf8', trimCol: '#facc15', facing: 1, hat: 'helmet', shadow: true
    });

    drawGlassHud(ctx, this.W, 'MOSS & STONE', [
      { label: 'TEMPLE GATE', value: this.gateOpen ? 'OPEN' : 'LOCKED', color: this.gateOpen ? '#4ade80' : '#facc15' }
    ], `SCORE ${this.score}`);
  }
}
export default MossAndStone;
