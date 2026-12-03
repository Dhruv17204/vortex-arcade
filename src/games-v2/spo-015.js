import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class BullseyeBar extends BaseCanvas2DGame {
  getControls() {
    return 'Space: Lock X-Axis -> Lock Y-Axis & Throw Dart • Reach 150+ Points in 6 Darts • P: Pause';
  }

  setupWorld() {
    this.cx = 480;
    this.cy = 282;
    this.phase = 'X'; // X -> Y
    this.aimX = 480;
    this.aimY = 282;
    this.t = 0;
    this.dartsLeft = 6;
    this.targetPts = 150;
    this.lastHit = 'Lock X then Y with Space!';
    this.pins = [];
  }

  update(dt) {
    this.t += dt * 2.8;
    if (this.phase === 'X') {
      this.aimX = this.cx + Math.sin(this.t) * 140;
    } else {
      this.aimY = this.cy + Math.cos(this.t * 1.15) * 140;
    }

    if (this.input.consumePress('Space') && this.dartsLeft > 0) {
      if (this.phase === 'X') {
        this.phase = 'Y';
      } else {
        this.phase = 'X';
        this.dartsLeft--;
        const r = Math.hypot(this.aimX - this.cx, this.aimY - this.cy);
        const pts = r < 22 ? 50 : (r < 60 ? 30 : (r < 110 ? 20 : 10));
        this.lastHit = r < 22 ? 'BULLSEYE (+50)!' : `RING HIT (+${pts})`;
        this.pins.push({ x: this.aimX, y: this.aimY });
        this.reportScore(this.score + pts);
        this.fx.burst(this.aimX, this.aimY, { count: r < 22 ? 18 : 9, colors: ['#facc15', '#ef4444', '#ffffff'], speed: 140 });
        this.fx.floatText(this.aimX, this.aimY - 18, `+${pts}`, '#facc15', 16);
        if (this.sound?.score) this.sound.score();
        if (this.score >= this.targetPts) this.finishStage(this.dartsLeft >= 2 ? 3 : 2);
        else if (this.dartsLeft <= 0) this.failGame();
      }
    }
  }

  draw(ctx) {
    // Cozy Oak Pub Cabinet & Warm Spotlight
    const bg = ctx.createRadialGradient(this.cx, this.cy, 60, this.cx, this.cy, 460);
    bg.addColorStop(0, '#44403c');
    bg.addColorStop(1, '#1c1917');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.W, this.H);

    // Hardwood Surround Backboard
    drawBevelBlock(ctx, this.cx - 210, this.cy - 185, 420, 370, '#78350f', '#451a03', 16, '#d97706');

    // Brass-ringed Dartboard Backring + Concentric Sisal Scoring Zones
    ctx.fillStyle = '#090d16';
    ctx.beginPath(); ctx.arc(this.cx, this.cy, 162, 0, Math.PI * 2); ctx.fill();

    const rings = [[140, '#1e293b'], [110, '#22c55e'], [60, '#f8fafc'], [22, '#ef4444']];
    for (const [rad, col] of rings) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(this.cx, this.cy, rad, 0, Math.PI * 2); ctx.fill();
    }

    // Wire Sector Dividers
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(this.cx + Math.cos(a) * 22, this.cy + Math.sin(a) * 22);
      ctx.lineTo(this.cx + Math.cos(a) * 140, this.cy + Math.sin(a) * 140);
      ctx.stroke();
    }

    // Landed Darts in Board
    for (const p of this.pins) {
      drawOrb(ctx, p.x, p.y, 6, '#ffffff', '#38bdf8', '#0369a1');
    }

    // Aim Guide Axis Bar + Glowing Brass Crosshair
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.aimX, this.cy - 155); ctx.lineTo(this.aimX, this.cy + 155);
    ctx.moveTo(this.cx - 155, this.aimY); ctx.lineTo(this.cx + 155, this.aimY);
    ctx.stroke();

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(this.aimX, this.aimY, 13, 0, Math.PI * 2);
    ctx.moveTo(this.aimX - 18, this.aimY); ctx.lineTo(this.aimX + 18, this.aimY);
    ctx.moveTo(this.aimX, this.aimY - 18); ctx.lineTo(this.aimX, this.aimY + 18);
    ctx.stroke();

    drawGlassHud(ctx, this.W, 'BULLSEYE BAR', [
      { label: 'SCORE', value: `${this.score}/${this.targetPts}`, color: '#facc15' },
      { label: 'DARTS', value: `${this.dartsLeft}`, color: '#38bdf8' },
      { label: 'PHASE', value: `LOCK ${this.phase}`, color: '#4ade80' }
    ], this.lastHit);
  }
}

export default BullseyeBar;
