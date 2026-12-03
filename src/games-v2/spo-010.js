import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawGlassHud } from '../shared/v2/visual-fx.js';

export class VelocityVelodrome extends BaseCanvas2DGame {
  getControls() {
    return 'W/Up: Pedal Sprint • A/D: Bank Inner/Outer Lane • Draft Behind Rival to Recharge Stamina • P: Pause';
  }

  setupWorld() {
    this.cx = this.W / 2;
    this.cy = this.H / 2 + 12;
    this.rx = 340;
    this.ry = 175;
    this.ang = 0;
    this.prevAng = 0;
    this.laneOffset = 0;
    this.speed = 0.7;
    this.stamina = 100;
    this.laps = 0;
    this.aiAng = 0.25;
    this.drafting = false;
  }

  update(dt) {
    const sprint = this.input.anyDown(['KeyW', 'ArrowUp', 'Space']) && this.stamina > 5;
    const bank = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);

    this.laneOffset = Math.max(-36, Math.min(36, this.laneOffset + bank * 90 * dt));

    // Drafting behind AI rider restores stamina!
    const diff = (this.aiAng - this.ang + Math.PI * 2) % (Math.PI * 2);
    this.drafting = diff > 0.05 && diff < 0.45;
    if (this.drafting) this.stamina = Math.min(100, this.stamina + 28 * dt);

    if (sprint) {
      this.speed = Math.min(1.65, this.speed + 1.2 * dt);
      if (!this.drafting) this.stamina = Math.max(0, this.stamina - 20 * dt);
    } else {
      this.speed = Math.max(0.85, this.speed - 0.6 * dt);
      this.stamina = Math.min(100, this.stamina + 10 * dt);
    }

    // Inner lane banking bonus
    const bankMult = this.laneOffset < -10 ? 1.1 : 1.0;
    this.prevAng = this.ang;
    this.ang = (this.ang + this.speed * bankMult * dt) % (Math.PI * 2);
    const px = this.cx + Math.cos(this.ang) * (this.rx + this.laneOffset);
    const py = this.cy + Math.sin(this.ang) * (this.ry + this.laneOffset);

    if (sprint || this.drafting) {
      this.fx.trail(px, py, { color: this.drafting ? 'rgba(74, 222, 128, 0.5)' : 'rgba(56, 189, 248, 0.45)', size: 7, life: 0.24 });
    }

    if (this.ang < this.prevAng) {
      this.laps++;
      this.fx.burst(px, py, { count: 16, colors: ['#facc15', '#38bdf8', '#ffffff'], speed: 150 });
      this.fx.floatText(px, py - 24, `LAP ${this.laps}!`, '#facc15', 16);
      if (this.sound?.score) this.sound.score();
    }

    this.aiAng = (this.aiAng + 1.05 * dt) % (Math.PI * 2);
    this.reportScore(this.laps * 400 + Math.round((this.ang / (Math.PI * 2)) * 300));

    if (this.laps >= 3) {
      this.finishStage(3);
    }
  }

  _drawCyclist(ctx, x, y, tangentAng, jerseyCol, helmetCol, isPlayer) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tangentAng);
    // Drop shadow on timber boards
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath(); ctx.ellipse(2, 5, 19, 6, 0, 0, Math.PI * 2); ctx.fill();
    // Wheels + carbon frame
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(16, 0); ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(14, 0, 4, 0, Math.PI * 2); ctx.fill();
    // Rider jersey shoulders & aero helmet
    ctx.fillStyle = jerseyCol;
    ctx.beginPath(); ctx.ellipse(-2, 0, 10, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = helmetCol;
    ctx.beginPath(); ctx.ellipse(6, 0, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
    if (isPlayer) {
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(0, 0, 22, 11, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  draw(ctx) {
    // Indoor Olympic Velodrome Stadium Lighting
    const bg = ctx.createRadialGradient(this.cx, this.cy, 80, this.cx, this.cy, 540);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(0.55, '#1e293b');
    bg.addColorStop(1, '#090d16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.W, this.H);

    // Outer stadium seating rim
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.ellipse(this.cx, this.cy, this.rx + 74, this.ry + 68, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Inner track apron (Olympic teal infield)
    ctx.fillStyle = '#0d9488';
    ctx.beginPath();
    ctx.ellipse(this.cx, this.cy, this.rx - 44, this.ry - 44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#14b8a6';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Multi-grain Siberian Pine Timber Track
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 94;
    ctx.beginPath(); ctx.ellipse(this.cx, this.cy, this.rx, this.ry, 0, 0, Math.PI * 2); ctx.stroke();

    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 84;
    ctx.beginPath(); ctx.ellipse(this.cx, this.cy, this.rx, this.ry, 0, 0, Math.PI * 2); ctx.stroke();

    // Official Velodrome Track Lines (Cote d'Azur, Black, Red, Blue)
    for (const [offset, col, lw] of [
      [-40, '#0284c7', 4],
      [-24, '#0f172a', 2.5],
      [0, '#dc2626', 2.5],
      [26, '#2563eb', 2.5]
    ]) {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.ellipse(this.cx, this.cy, this.rx + offset, this.ry + offset, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Start / Finish Checkered Line at angle 0 (right side)
    ctx.save();
    ctx.translate(this.cx + this.rx - 44, this.cy - 6);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#0f172a';
      ctx.fillRect(i * 11, 0, 11, 12);
    }
    ctx.restore();

    // AI Cyclist & slipstream arc
    const ax = this.cx + Math.cos(this.aiAng) * this.rx;
    const ay = this.cy + Math.sin(this.aiAng) * this.ry;
    const aiTang = Math.atan2(this.ry * Math.cos(this.aiAng), -this.rx * Math.sin(this.aiAng));
    if (this.drafting) {
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(this.cx, this.cy, this.rx, this.ry, 0, this.ang, this.aiAng);
      ctx.stroke();
    }
    this._drawCyclist(ctx, ax, ay, aiTang, '#ef4444', '#f8fafc', false);

    // Player Cyclist
    const px = this.cx + Math.cos(this.ang) * (this.rx + this.laneOffset);
    const py = this.cy + Math.sin(this.ang) * (this.ry + this.laneOffset);
    const pTang = Math.atan2((this.ry + this.laneOffset) * Math.cos(this.ang), -(this.rx + this.laneOffset) * Math.sin(this.ang));
    this._drawCyclist(ctx, px, py, pTang, '#38bdf8', '#facc15', true);

    drawGlassHud(ctx, this.W, 'VELOCITY VELODROME', [
      { label: 'LAP', value: `${Math.min(3, this.laps + 1)}/3`, color: '#facc15' },
      { label: 'STAMINA', value: `${Math.round(this.stamina)}%`, color: this.drafting ? '#4ade80' : '#38bdf8' }
    ], this.drafting ? 'DRAFTING BOOST!' : `SCORE ${this.score}`);
  }
}

export default VelocityVelodrome;
