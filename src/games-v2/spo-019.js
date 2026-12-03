import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class StrikeLane10 extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Position Ball • Q/E: Hook Spin • Space: Release Bowl • Knock 10+ Pins in 3 Frames • P: Pause';
  }

  setupWorld() {
    this.bx = 480; this.by = 450;
    this.rolling = false;
    this.spin = 0;
    this.framesLeft = 3;
    this.pinsKnocked = 0;
    this.resetPins();
  }

  resetPins() {
    this.pins = [];
    const rows = [110, 138, 166, 194];
    rows.forEach((y, r) => {
      for (let c = 0; c <= r; c++) {
        this.pins.push({ x: 480 + (c - r / 2) * 32, y, down: false });
      }
    });
  }

  update(dt) {
    if (!this.rolling) {
      const move = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
      this.bx = Math.max(360, Math.min(600, this.bx + move * 220 * dt));
      if (this.input.consumePress('KeyQ')) this.spin = -60;
      if (this.input.consumePress('KeyE')) this.spin = 60;
      if (this.input.consumePress('Space') && this.framesLeft > 0) {
        this.rolling = true;
        if (this.sound?.hit) this.sound.hit();
      }
    } else {
      this.by -= 440 * dt;
      this.bx += this.spin * dt;
      this.fx.trail(this.bx, this.by, { color: 'rgba(56, 189, 248, 0.5)', size: 9, life: 0.22 });
      for (const p of this.pins) {
        if (!p.down && Math.hypot(p.x - this.bx, p.y - this.by) < 34) {
          p.down = true;
          this.pinsKnocked++;
          this.reportScore(this.pinsKnocked * 100);
          this.fx.burst(p.x, p.y, { count: 12, colors: ['#f8fafc', '#ef4444', '#facc15'], speed: 150 });
          if (this.sound?.score) this.sound.score();
        }
      }
      if (this.by < 70) {
        this.rolling = false;
        this.framesLeft--;
        this.bx = 480; this.by = 450; this.spin = 0;
        if (this.pinsKnocked >= 10) this.finishStage(3);
        else if (this.framesLeft <= 0) this.failGame();
      }
    }
  }

  draw(ctx) {
    // Neon Luxury Bowling Alley Hall
    const bg = ctx.createRadialGradient(480, 260, 80, 480, 260, 560);
    bg.addColorStop(0, '#1e1b4b');
    bg.addColorStop(1, '#090d16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.W, this.H);

    // Side Gutters + Neon Rail Strips
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(318, 52, 324, 444);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(315, 52, 4, 444);
    ctx.fillRect(641, 52, 4, 444);

    // Oiled Maple Wood Bowling Lane + Board Grain + Chevron Aim Arrows
    drawBevelBlock(ctx, 340, 56, 280, 436, '#f59e0b', '#b45309', 6, '#fde68a');
    ctx.fillStyle = 'rgba(120, 53, 15, 0.2)';
    for (let x = 354; x < 610; x += 28) ctx.fillRect(x, 56, 2, 436);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(340, 405, 280, 4);
    for (const ax of [416, 448, 480, 512, 544]) {
      ctx.fillStyle = '#78350f';
      ctx.beginPath(); ctx.moveTo(ax, 300); ctx.lineTo(ax - 5, 314); ctx.lineTo(ax + 5, 314); ctx.fill();
    }

    // Hook trajectory line when aiming
    if (!this.rolling) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(this.bx, this.by);
      ctx.quadraticCurveTo(this.bx, 280, this.bx + this.spin * 0.85, 110);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Red-neck Standing Bowling Pins
    for (const p of this.pins) {
      if (p.down) continue;
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath(); ctx.ellipse(p.x + 2, p.y + 4, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
      drawOrb(ctx, p.x, p.y, 10, '#ffffff', '#f1f5f9', '#94a3b8');
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, Math.PI * 2); ctx.stroke();
    }

    // Marbled Blue Bowling Ball
    drawOrb(ctx, this.bx, this.by, 17, '#93c5fd', '#2563eb', '#1e3a8a');

    drawGlassHud(ctx, this.W, 'STRIKE LANE 10', [
      { label: 'PINS', value: `${this.pinsKnocked}/10`, color: '#4ade80' },
      { label: 'FRAMES', value: `${this.framesLeft}`, color: '#facc15' },
      { label: 'HOOK', value: this.spin === 0 ? 'STRAIGHT' : (this.spin > 0 ? 'RIGHT' : 'LEFT'), color: '#38bdf8' }
    ], `SCORE ${this.score}`);
  }
}

export default StrikeLane10;
