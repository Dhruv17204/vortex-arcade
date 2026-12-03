import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawCharacterSprite, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class DojoClashKumite extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Footsies • Space: High Kick • F: Low Sweep • E: Throw Counter • First to 3 Points Wins • P: Pause';
  }

  setupWorld() {
    this.px = 320;
    this.ax = 640;
    this.myPts = 0;
    this.aiPts = 0;
    this.cd = 0;
    this.aiTimer = 1.1;
    this.lastCall = 'HAJIME!';
    this.animT = 0;
  }

  update(dt) {
    this.animT += dt;
    if (this.cd > 0) this.cd -= dt;
    const move = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.px = Math.max(120, Math.min(this.ax - 44, this.px + move * 230 * dt));

    const dist = this.ax - this.px;
    if (this.cd <= 0 && dist < 96) {
      if (this.input.consumePress('Space') || this.input.consumePress('KeyF') || this.input.consumePress('KeyE')) {
        this.cd = 0.45;
        this.myPts++;
        this.lastCall = 'IPPON! POINT!';
        this.reportScore(this.myPts * 400);
        this.fx.burst((this.px + this.ax) / 2, 340, { count: 18, colors: ['#facc15', '#f97316', '#ffffff'], speed: 190 });
        this.fx.ring((this.px + this.ax) / 2, 340, { color: '#facc15', maxRadius: 70 });
        this.fx.floatText((this.px + this.ax) / 2, 275, 'IPPON!', '#facc15', 20);
        this.px = 320; this.ax = 640;
        if (this.sound?.score) this.sound.score();
      }
    }

    this.aiTimer -= dt;
    if (this.aiTimer <= 0) {
      this.aiTimer = 1.2;
      if (dist < 80) {
        this.aiPts++;
        this.lastCall = 'CPU POINT!';
        this.fx.burst((this.px + this.ax) / 2, 340, { count: 14, colors: ['#ef4444', '#38bdf8'], speed: 150 });
        this.px = 320; this.ax = 640;
        if (this.sound?.hit) this.sound.hit();
      }
    }
    this.ax = Math.min(840, Math.max(this.px + 52, this.ax - 90 * dt));

    if (this.myPts >= 3) this.finishStage(this.aiPts === 0 ? 3 : 2);
    else if (this.aiPts >= 3) this.failGame();
  }

  draw(ctx) {
    // Traditional Wooden Dojo Interior with Shoji Screen Backdrop
    const wall = ctx.createLinearGradient(0, 0, 0, 390);
    wall.addColorStop(0, '#1c1917');
    wall.addColorStop(1, '#44403c');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, this.W, 390);

    // Shoji lattice panels + red Dojo banner
    for (let sx = 60; sx < 900; sx += 220) {
      ctx.fillStyle = 'rgba(254, 243, 199, 0.14)';
      ctx.fillRect(sx, 84, 180, 260);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 4;
      ctx.strokeRect(sx, 84, 180, 260);
      for (let gx = sx + 45; gx < sx + 180; gx += 45) {
        ctx.beginPath(); ctx.moveTo(gx, 84); ctx.lineTo(gx, 344); ctx.stroke();
      }
      for (let gy = 136; gy < 344; gy += 52) {
        ctx.beginPath(); ctx.moveTo(sx, gy); ctx.lineTo(sx + 180, gy); ctx.stroke();
      }
    }

    // Timber Floor + Beveled Red Tatami Tournament Mat
    ctx.fillStyle = '#451a03';
    ctx.fillRect(0, 390, this.W, 150);
    drawBevelBlock(ctx, 100, 386, 760, 28, '#dc2626', '#991b1b', 4, '#facc15');
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(360, 388, 6, 22);
    ctx.fillRect(594, 388, 6, 22);

    // Distance Strike Indicator
    if (this.ax - this.px < 96) {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(this.px + 22, 340); ctx.lineTo(this.ax - 22, 340); ctx.stroke();
      ctx.setLineDash([]);
    }

    // Martial Artists in Karate Gi & Black Belt
    drawCharacterSprite(ctx, this.px, 388, {
      scale: 1.45, bodyCol: '#f8fafc', trimCol: '#ef4444', facing: 1,
      walkPhase: this.animT * 5, hat: 'band', shadow: true
    });
    drawCharacterSprite(ctx, this.ax, 388, {
      scale: 1.45, bodyCol: '#38bdf8', trimCol: '#0f172a', facing: -1,
      walkPhase: this.animT * 5, hat: 'band', shadow: true
    });

    drawGlassHud(ctx, this.W, 'DOJO CLASH: KUMITE', [
      { label: 'SCORE', value: `YOU ${this.myPts} - ${this.aiPts} CPU`, color: '#facc15' },
      { label: 'CALL', value: this.lastCall, color: '#4ade80' }
    ], `PTS ${this.score}`);
  }
}

export default DojoClashKumite;
