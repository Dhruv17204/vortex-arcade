import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

export class StuntFlipGarage extends BaseCanvas2DGame {
  getControls() {
    return 'W/Up: Accelerate • A/D: Mid-Air Flip Torque • Land Flat for Flip Combo • P: Pause';
  }

  setupWorld() {
    this.time = 0;
    this.x = 120;
    this.y = 400;
    this.vx = 0;
    this.vy = 0;
    this.ang = 0;
    this.airRot = 0;
    this.flips = 0;
    this.grounded = true;
    this.timeLeft = 65;
    this.targetScore = 1500 + this.level * 300;
    this.hoopX = 480;
    this.hoopY = 230;
  }

  groundY(x) {
    const rx = ((x % 480) + 480) % 480;
    if (rx > 180 && rx < 300) return 400 - (rx - 180) * 0.9;
    return 400;
  }

  update(dt) {
    this.time += dt;
    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']);
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']);
    const rot = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);

    if (this.grounded) {
      if (throttle) this.vx = Math.min(420, this.vx + 280 * dt);
      else if (brake) this.vx = Math.max(0, this.vx - 340 * dt);
      else this.vx = Math.max(0, this.vx - 90 * dt);
    } else {
      this.ang += rot * 5.6 * dt;
      this.airRot += Math.abs(rot * 5.6 * dt);
      this.fx.trail(240, this.y - 12, { color: '#f97316', size: 4, life: 0.25 });
    }

    const prevX = this.x;
    this.x += this.vx * dt;
    this.vy += 520 * dt;
    this.y += this.vy * dt;

    const gy = this.groundY(this.x);
    const prevRx = ((prevX % 480) + 480) % 480;
    const currRx = ((this.x % 480) + 480) % 480;
    if (this.grounded && prevRx <= 300 && currRx > 300 && this.vx > 180) {
      this.grounded = false;
      this.vy = -this.vx * 0.85;
      this.airRot = 0;
      this.fx.burst(240, gy, { count: 14, colors: ['#f97316', '#facc15'], speed: 150 });
    }

    if (!this.grounded && this.y >= gy) {
      this.y = gy;
      this.vy = 0;
      this.grounded = true;
      const normAng = Math.abs(((this.ang % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2));
      const flat = normAng < 0.75 || normAng > Math.PI * 2 - 0.75;
      const doneFlips = Math.floor(this.airRot / (Math.PI * 1.6));
      if (flat && doneFlips >= 1) {
        this.flips += doneFlips;
        const pts = doneFlips * 450;
        this.reportScore(this.score + pts);
        this.fx.burst(240, gy, { count: 22, colors: ['#4ade80', '#facc15', '#fff'], speed: 210 });
        this.fx.floatText(240, gy - 45, `${doneFlips}x FLIP +${pts}!`, '#4ade80', 18);
        this.fx.shake(6, 0.16);
        if (this.sound?.score) this.sound.score();
      } else if (!flat) {
        this.vx *= 0.35;
        this.fx.burst(240, gy, { count: 16, colors: ['#ef4444', '#facc15'], speed: 160 });
        this.fx.shake(7, 0.18);
        if (this.sound?.hit) this.sound.hit();
      }
      this.ang = 0;
    } else if (this.grounded) {
      this.y = gy;
    }

    this.timeLeft -= dt;
    if (this.score >= this.targetScore) {
      this.finishStage(this.timeLeft > 20 ? 3 : 2);
    } else if (this.timeLeft <= 0) {
      this.failGame();
    }
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    drawSky(ctx, w, h, '#1e1b4b', '#7c2d12', '#f59e0b', { time: this.time, sun: { x: 780, y: 120, r: 44 }, clouds: 4 });
    drawParallaxHills(ctx, w, h, this.x * 0.15, [
      { color: '#292524', speed: 0.4, baseY: 360, amp: 24, freq: 0.008 },
      { color: '#44403c', speed: 0.7, baseY: 405, amp: 14, freq: 0.015 },
    ]);

    const camX = this.x - 240;
    ctx.save();
    ctx.translate(-camX, 0);

    // Scrapyard textured earth & steel ramps
    const gGrad = ctx.createLinearGradient(0, 320, 0, h);
    gGrad.addColorStop(0, '#78350f'); gGrad.addColorStop(1, '#292524');
    ctx.fillStyle = gGrad;
    ctx.beginPath();
    ctx.moveTo(camX, h);
    for (let wx = Math.floor(camX / 20) * 20; wx <= camX + w + 40; wx += 20) {
      ctx.lineTo(wx, this.groundY(wx));
    }
    ctx.lineTo(camX + w + 40, h);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 4; ctx.stroke();

    // Detailed Stunt Truggy with roll-cage & spring tires
    ctx.save();
    ctx.translate(this.x, this.y - 14);
    ctx.rotate(this.ang);
    drawBevelBlock(ctx, -24, -12, 48, 20, '#f97316', '#9a3412', 6, '#fed7aa');
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(-8, -20, 20, 10, 4); ctx.fill();
    for (const wx of [-15, 15]) {
      ctx.fillStyle = '#090d16'; ctx.beginPath(); ctx.arc(wx, 10, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.arc(wx, 10, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.restore();

    drawGlassHud(ctx, w, 'Stunt Flip Garage', [
      { text: `${this.score} / ${this.targetScore}`, color: '#4ade80' },
      { text: `Flips: ${this.flips}`, color: '#facc15' },
      { text: `${Math.max(0, this.timeLeft).toFixed(1)}s`, color: '#38bdf8' },
    ], '[W] Ramp Launch • [A/D] Mid-Air Flip Torque');
  }
}

export default StuntFlipGarage;
