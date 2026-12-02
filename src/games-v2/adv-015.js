import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class RelicDashSunkenVault extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Run • Space: Dodge Roll (Evade Darts) • Step on Plates, Grab Gold Relic & Escape Boulder! • P: Pause';
  }

  setupWorld() {
    this.px = 140;
    this.py = 360;
    this.rollTimer = 0;
    this.boulderX = -110;
    this.started = false;
    this.relicGrabbed = false;
    this.gateOpen = false;
    this.plate = { x: 420 };
    this.relic = { x: 640 };
    this.exit = { x: 890 };
    this.darts = [{ x: 320, y: 120, vy: 220 }, { x: 540, y: 200, vy: 240 }];
  }

  update(dt) {
    if (this.rollTimer > 0) this.rollTimer -= dt;
    if (this.input.consumePress('Space') && this.rollTimer <= 0) {
      this.rollTimer = 0.4;
      if (this.sound?.jump) this.sound.jump();
    }

    const move = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    if (move !== 0) this.started = true;
    const spd = this.rollTimer > 0 ? 310 : 210;
    this.px = Math.max(20, Math.min(this.W - 20, this.px + move * spd * dt));

    if (!this.gateOpen && Math.abs(this.px - this.plate.x) < 28) {
      this.gateOpen = true;
      this.reportScore(this.score + 200);
      if (this.sound?.click) this.sound.click();
    }

    if (!this.relicGrabbed && this.gateOpen && Math.abs(this.px - this.relic.x) < 28) {
      this.relicGrabbed = true;
      this.reportScore(this.score + 500);
      if (this.sound?.score) this.sound.score();
    }

    if (this.started) {
      this.boulderX += (78 + this.level * 5) * dt;
    }
    if (this.boulderX + 34 >= this.px - 10) {
      this.failGame();
      return;
    }

    for (const d of this.darts) {
      d.y += d.vy * dt;
      if (d.y > 410) d.y = 80;
      if (this.rollTimer <= 0 && Math.abs(d.x - this.px) < 18 && Math.abs(d.y - this.py) < 22) {
        this.failGame();
        return;
      }
    }

    if (this.relicGrabbed && this.px >= this.exit.x) {
      this.finishStage(3);
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(0, 0, this.W, this.H);

    ctx.fillStyle = '#44403c';
    ctx.fillRect(0, 385, this.W, 155);

    // Pressure plate
    ctx.fillStyle = this.gateOpen ? '#22c55e' : '#eab308';
    ctx.fillRect(this.plate.x - 20, 380, 40, 6);

    // Vault gate
    if (!this.gateOpen) {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(510, 260, 14, 125);
    }

    // Relic
    if (!this.relicGrabbed) {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(this.relic.x - 12, 350, 24, 24);
    }

    // Exit
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(this.exit.x, 300, 30, 85);

    for (const d of this.darts) {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(d.x - 4, d.y - 10, 8, 20);
    }

    // Rolling boulder
    ctx.fillStyle = '#78716c';
    ctx.beginPath();
    ctx.arc(this.boulderX, 345, 40, 0, Math.PI * 2);
    ctx.fill();

    // Player
    ctx.fillStyle = this.rollTimer > 0 ? '#38bdf8' : '#f8fafc';
    ctx.fillRect(this.px - 12, this.py - 20, 24, 44);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 15px Inter, sans-serif';
    ctx.fillText(`PLATE: ${this.gateOpen ? 'OPEN' : 'LOCKED'} • RELIC: ${this.relicGrabbed ? 'YES' : 'NO'} • SPACE: ROLL`, 20, 30);
  }
}

export default RelicDashSunkenVault;
