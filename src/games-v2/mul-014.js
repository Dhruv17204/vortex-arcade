import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawBevelBlock, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class ReactionDuelHighNoon extends BaseCanvas2DGame {
  getControls() {
    return 'Local 2P / AI Bot Party • Wait for DRAW! then P1: Space • P2: Enter (or AI Bot) • Win 2 Duels • P: Pause';
  }
  setupWorld() {
    this.wait = 1.2; this.ready = false; this.wins = 0; this.botReact = 0.85; this.t = 0;
  }
  update(dt) {
    this.t += dt;
    if (!this.ready) {
      this.wait -= dt;
      if (this.wait <= 0) {
        this.ready = true; this.botReact = 0.85; this.sound?.score?.();
        this.fx.ring(480, 170, { color: '#22c55e', maxRadius: 85, life: 0.35 });
      }
      if (this.input.consumePress('Space')) { this.wait = 1.2; this.sound?.hit?.(); }
    } else {
      this.botReact -= dt;
      if (this.input.consumePress('Space')) {
        this.wins++; this.ready = false; this.wait = 1.0; this.sound?.collect?.();
        this.fx.burst(740, 290, { count: 24, colors: ['#facc15', '#ef4444', '#ffffff'], speed: 180 });
        this.fx.shake(7, 0.22);
        this.fx.floatText(480, 130, 'FASTEST DRAW!', '#22c55e', 18);
      } else if (this.input.consumePress('Enter') || this.botReact <= 0) {
        this.failGame('AI Bot / P2 drew faster!'); return;
      }
    }
    this.reportScore(this.wins * 500);
    if (this.wins >= 2) this.finishStage(3);
  }
  draw(ctx) {
    drawSky(ctx, this.W, 345, '#7c2d12', '#c2410c', '#fb923c', { time: this.t, sun: { x: 480, y: 120, r: 52, color: '#fef08a' }, clouds: 4 });
    drawParallaxHills(ctx, this.W, 345, this.t * 3, [
      { y: 270, amp: 24, freq: 0.008, color: '#9a3412' },
      { y: 305, amp: 16, freq: 0.014, color: '#78350f' }
    ]);
    // Dusty frontier street & saloon silhouettes
    const sand = ctx.createLinearGradient(0, 340, 0, this.H);
    sand.addColorStop(0, '#d97706'); sand.addColorStop(1, '#78350f');
    ctx.fillStyle = sand; ctx.fillRect(0, 340, this.W, this.H - 340);
    drawBevelBlock(ctx, 40, 210, 100, 132, '#451a03', '#271204', 4);
    drawBevelBlock(ctx, 820, 210, 100, 132, '#451a03', '#271204', 4);
    drawCharacterSprite(ctx, 220, 344, { scale: 1.35, bodyCol: '#0284c7', trimCol: '#facc15', skinCol: '#fde68a', facing: 1, walkPhase: 0, hat: 'cowboy' });
    drawCharacterSprite(ctx, 740, 344, { scale: 1.35, bodyCol: '#e11d48', trimCol: '#facc15', skinCol: '#fde68a', facing: -1, walkPhase: 0, hat: 'cowboy' });
    drawBevelBlock(ctx, 310, 140, 340, 62, 'rgba(15,23,42,0.82)', 'rgba(15,23,42,0.92)', 14, this.ready ? '#22c55e' : '#facc15');
    ctx.fillStyle = this.ready ? '#22c55e' : '#facc15';
    ctx.font = '900 30px Inter, sans-serif';
    ctx.fillText(this.ready ? 'DRAW! (SPACE)' : 'STEADY...', this.ready ? 355 : 405, 181);
    drawGlassHud(ctx, this.W, 'HIGH NOON DUEL (2P/AI)', [
      { label: 'WINS', value: `${this.wins}/2`, color: '#facc15' }
    ], 'SPACE: P1 DRAW • ENTER: P2');
  }
}
export default ReactionDuelHighNoon;
