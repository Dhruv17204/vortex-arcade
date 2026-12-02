import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class HillClimbHeroes extends BaseCanvas2DGame {
  getControls() {
    return 'W/D or Up/Right: Gas • S/A or Down/Left: Brake/Pitch • Collect Fuel Cans • P: Pause';
  }

  setupWorld() {
    this.x = 80;
    this.vx = 0;
    this.fuel = 100;
    this.targetX = 3200 + this.level * 300;
    this.cans = [];
    for (let x = 450; x < this.targetX; x += 480) {
      this.cans.push({ x, collected: false });
    }
  }

  hillY(x) {
    return 370 - Math.sin(x * 0.008) * 55 - Math.cos(x * 0.019) * 28;
  }

  update(dt) {
    const gas = this.input.anyDown(['KeyW', 'ArrowUp', 'KeyD', 'ArrowRight']);
    const brake = this.input.anyDown(['KeyS', 'ArrowDown', 'KeyA', 'ArrowLeft']);

    if (gas && this.fuel > 0) {
      this.vx = Math.min(280, this.vx + 220 * dt);
      this.fuel = Math.max(0, this.fuel - 7.5 * dt);
    } else if (brake) {
      this.vx = Math.max(-80, this.vx - 260 * dt);
    } else {
      this.vx *= Math.pow(0.4, dt);
      this.fuel = Math.max(0, this.fuel - 1.5 * dt);
    }

    const slope = (this.hillY(this.x + 8) - this.hillY(this.x - 8)) / 16;
    this.vx += slope * 95 * dt;
    this.x = Math.max(20, this.x + this.vx * dt);

    for (const c of this.cans) {
      if (!c.collected && Math.abs(c.x - this.x) < 35) {
        c.collected = true;
        this.fuel = Math.min(100, this.fuel + 42);
        if (this.sound?.score) this.sound.score();
      }
    }

    this.reportScore(this.x * 0.4);
    if (this.x >= this.targetX) {
      this.finishStage(this.fuel >= 35 ? 3 : 2);
    } else if (this.fuel <= 0 && Math.abs(this.vx) < 8) {
      this.failGame();
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(0, 0, this.W, this.H);

    const camX = this.x - 220;
    ctx.save();
    ctx.translate(-camX, 0);

    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.moveTo(camX, this.H);
    for (let wx = Math.floor(camX / 15) * 15; wx <= camX + this.W + 30; wx += 15) {
      ctx.lineTo(wx, this.hillY(wx));
    }
    ctx.lineTo(camX + this.W + 30, this.H);
    ctx.closePath();
    ctx.fill();

    for (const c of this.cans) {
      if (c.collected) continue;
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(c.x - 10, this.hillY(c.x) - 28, 20, 24);
    }

    const py = this.hillY(this.x);
    const slope = Math.atan2(this.hillY(this.x + 12) - this.hillY(this.x - 12), 24);
    ctx.save();
    ctx.translate(this.x, py - 14);
    ctx.rotate(slope);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-20, -10, 40, 18);
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(-12, 10, 7, 0, Math.PI * 2);
    ctx.arc(12, 10, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 15px Inter, sans-serif';
    ctx.fillText(`DISTANCE: ${Math.round(this.x)}/${this.targetX}m • FUEL: ${Math.round(this.fuel)}%`, 20, 30);
  }
}

export default HillClimbHeroes;
