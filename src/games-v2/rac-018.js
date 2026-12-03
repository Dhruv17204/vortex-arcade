import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class HillClimbHeroes extends BaseCanvas2DGame {
  getControls() {
    return 'W/D or Up/Right: Gas • S/A or Down/Left: Brake/Pitch • Collect Fuel Cans • P: Pause';
  }

  setupWorld() {
    this.time = 0;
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
    this.time += dt;
    const gas = this.input.anyDown(['KeyW', 'ArrowUp', 'KeyD', 'ArrowRight']);
    const brake = this.input.anyDown(['KeyS', 'ArrowDown', 'KeyA', 'ArrowLeft']);

    if (gas && this.fuel > 0) {
      this.vx = Math.min(280, this.vx + 220 * dt);
      this.fuel = Math.max(0, this.fuel - 7.5 * dt);
      if (Math.random() < 0.45) this.fx.trail(200, this.hillY(this.x), { color: '#a8a29e', size: 4, life: 0.25 });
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
        this.fx.burst(220, this.hillY(this.x) - 20, { count: 16, colors: ['#ef4444', '#facc15', '#4ade80'], speed: 160 });
        this.fx.floatText(220, this.hillY(this.x) - 55, '+FUEL!', '#4ade80', 17);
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
    const w = this.W, h = this.H;
    drawSky(ctx, w, h, '#0284c7', '#7dd3fc', '#bae6fd', { time: this.time, sun: { x: 760, y: 110, r: 42 }, clouds: 5 });
    drawParallaxHills(ctx, w, h, this.x * 0.25, [
      { color: '#1e3a8a33', speed: 0.2, baseY: 310, amp: 32, freq: 0.005 },
      { color: '#16653455', speed: 0.5, baseY: 350, amp: 24, freq: 0.007 },
    ]);

    const camX = this.x - 220;
    ctx.save();
    ctx.translate(-camX, 0);

    // Rich brown earth hill + bright meadow turf top crust
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.moveTo(camX, h);
    for (let wx = Math.floor(camX / 15) * 15; wx <= camX + w + 30; wx += 15) {
      ctx.lineTo(wx, this.hillY(wx));
    }
    ctx.lineTo(camX + w + 30, h);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 10; ctx.stroke();

    // Jerrycan Fuel Pickups
    for (const c of this.cans) {
      if (c.collected) continue;
      const cy = this.hillY(c.x) - 30 + Math.sin(this.time * 4 + c.x) * 3;
      drawBevelBlock(ctx, c.x - 12, cy, 24, 28, '#ef4444', '#991b1b', 4, '#fecaca');
      ctx.fillStyle = '#fde047'; ctx.fillRect(c.x - 6, cy + 8, 12, 12);
    }

    // Articulated Offroad Rally Jeep with roll cage & chunky treaded tires
    const py = this.hillY(this.x);
    const slope = Math.atan2(this.hillY(this.x + 12) - this.hillY(this.x - 12), 24);
    ctx.save();
    ctx.translate(this.x, py - 16);
    ctx.rotate(slope);
    drawBevelBlock(ctx, -22, -12, 44, 20, '#facc15', '#ca8a04', 6, '#fef08a');
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(-8, -22, 18, 12, 4); ctx.fill();
    for (const wx of [-14, 14]) {
      ctx.fillStyle = '#090d16'; ctx.beginPath(); ctx.arc(wx, 10, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.arc(wx, 10, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.restore();

    drawGlassHud(ctx, w, 'Hill Climb Heroes', [
      { text: `${Math.round(this.x)}/${this.targetX}m`, color: '#38bdf8' },
      { text: `Fuel ${Math.round(this.fuel)}%`, color: this.fuel > 30 ? '#4ade80' : '#ef4444' },
    ], '[W/D] Climb Gas • Collect Red Fuel Cans');
  }
}

export default HillClimbHeroes;
