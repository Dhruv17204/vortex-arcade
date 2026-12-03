import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawOrb, drawCharacterSprite, drawGlassHud } from '../shared/v2/visual-fx.js';

export class PenaltyAce extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Aim Shot / Dive • Q/E: Swerve Curve • Space: Kick / Dive • Best of 5 • P: Pause';
  }

  setupWorld() {
    this.aimX = 480;
    this.curve = 0;
    this.keeperX = 480;
    this.myGoals = 0;
    this.kicksLeft = 5;
    this.msg = 'Aim (A/D) + Curve (Q/E) and press Space to shoot!';
    this.animT = 0;
  }

  update(dt) {
    this.animT += dt;
    const move = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.aimX = Math.max(260, Math.min(700, this.aimX + move * 260 * dt));
    if (this.input.consumePress('KeyQ')) this.curve = -45;
    if (this.input.consumePress('KeyE')) this.curve = 45;

    if (this.input.consumePress('Space') && this.kicksLeft > 0) {
      this.kicksLeft--;
      const finalX = Math.max(250, Math.min(710, this.aimX + this.curve));
      this.keeperX = 280 + Math.random() * 400;
      if (Math.abs(finalX - this.keeperX) > 58) {
        this.myGoals++;
        this.msg = 'GOAL! Top corner!';
        this.reportScore(this.myGoals * 300);
        this.fx.burst(finalX, 200, { count: 22, colors: ['#4ade80', '#facc15', '#ffffff'], speed: 200 });
        this.fx.floatText(finalX, 170, 'GOAL!', '#4ade80', 22);
        if (this.sound?.score) this.sound.score();
      } else {
        this.msg = 'SAVED by the keeper!';
        this.fx.burst(this.keeperX, 210, { count: 12, colors: ['#ef4444', '#f8fafc'], speed: 140 });
        this.fx.floatText(this.keeperX, 175, 'SAVED!', '#f87171', 18);
        if (this.sound?.hit) this.sound.hit();
      }
      this.curve = 0;

      if (this.myGoals >= 3) this.finishStage(3);
      else if (this.kicksLeft <= 0) this.failGame();
    }
  }

  draw(ctx) {
    // Night stadium backdrop + floodlight haze
    drawSky(ctx, this.W, 300, '#020617', '#0f172a', '#1e293b', { stars: true, time: this.animT });
    for (const fx of [150, 810]) {
      const fl = ctx.createRadialGradient(fx, 80, 10, fx, 80, 150);
      fl.addColorStop(0, 'rgba(254, 249, 195, 0.5)');
      fl.addColorStop(1, 'rgba(254, 249, 195, 0)');
      ctx.fillStyle = fl;
      ctx.fillRect(0, 0, this.W, 300);
    }

    // Mowed Striped Pitch Lawn & Penalty Spot
    const pitch = ctx.createLinearGradient(0, 300, 0, this.H);
    pitch.addColorStop(0, '#166534');
    pitch.addColorStop(1, '#15803d');
    ctx.fillStyle = pitch;
    ctx.fillRect(0, 300, this.W, 240);
    ctx.fillStyle = 'rgba(74, 222, 128, 0.14)';
    for (let y = 300; y < this.H; y += 44) ctx.fillRect(0, y, this.W, 22);
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.65)';
    ctx.lineWidth = 4;
    ctx.strokeRect(120, 300, 720, 200);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(480, 444, 7, 3, 0, 0, Math.PI * 2); ctx.fill();

    // Stadium Goal Mesh & Post Frame
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.fillRect(240, 110, 480, 190);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
    ctx.lineWidth = 1.5;
    for (let gx = 264; gx < 720; gx += 24) {
      ctx.beginPath(); ctx.moveTo(gx, 110); ctx.lineTo(gx, 300); ctx.stroke();
    }
    for (let gy = 134; gy < 300; gy += 24) {
      ctx.beginPath(); ctx.moveTo(240, gy); ctx.lineTo(720, gy); ctx.stroke();
    }
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 10;
    ctx.strokeRect(240, 110, 480, 190);

    // Articulated Diving Goalkeeper
    drawCharacterSprite(ctx, this.keeperX, 294, {
      scale: 1.5, bodyCol: '#eab308', trimCol: '#0f172a', facing: 1, walkPhase: this.animT * 6, shadow: true
    });

    // Swerve Trajectory Preview & Reticle
    const targetX = this.aimX + this.curve;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(480, 440);
    ctx.quadraticCurveTo(this.aimX, 310, targetX, 200);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(targetX, 200, 19, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(targetX - 24, 200); ctx.lineTo(targetX + 24, 200);
    ctx.moveTo(targetX, 176); ctx.lineTo(targetX, 224);
    ctx.stroke();

    // Soccer Ball on Penalty Spot
    drawOrb(ctx, 480, 440, 18, '#ffffff', '#e2e8f0', '#475569');

    drawGlassHud(ctx, this.W, 'PENALTY ACE', [
      { label: 'GOALS', value: `${this.myGoals}/3`, color: '#4ade80' },
      { label: 'KICKS', value: `${this.kicksLeft}`, color: '#facc15' },
      { label: 'SWERVE', value: this.curve === 0 ? 'STRAIGHT' : (this.curve > 0 ? 'RIGHT' : 'LEFT'), color: '#38bdf8' }
    ], this.msg);
  }
}

export default PenaltyAce;
