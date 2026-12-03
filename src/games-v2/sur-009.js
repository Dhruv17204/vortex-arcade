import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class WastelandConvoy extends BaseCanvas2DGame {
  getControls() {
    return 'A/D: Aim 360° Roof Turret • Space: Fire Cannon • Shift: Nitro Ram • E: Scrap Repair • P: Pause';
  }

  setupWorld() {
    this.turretAng = 0;
    this.hull = 100; this.scrap = 3; this.nitro = 100;
    this.shots = [];
    this.raiders = [{ x: 740, y: 180, hp: 2, alive: true }, { x: 800, y: 360, hp: 2, alive: true }, { x: 680, y: 270, hp: 2, alive: true }];
    this.roadScroll = 0;
  }

  update(dt) {
    this.roadScroll = (this.roadScroll + 260 * dt) % 80;
    const turn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.turretAng += turn * 3.0 * dt;

    if (this.input.consumePress('KeyE') && this.scrap > 0 && this.hull < 100) {
      this.scrap--; this.hull = Math.min(100, this.hull + 30);
      this.fx.burst(170, 270, { count: 12, colors: ['#4ade80', '#38bdf8'], speed: 110 });
      if (this.sound?.score) this.sound.score();
    }
    if (this.input.consumePress('ShiftLeft') && this.nitro >= 30) {
      this.nitro -= 30;
      this.fx.burst(120, 270, { count: 16, colors: ['#f97316', '#facc15'], speed: 160 });
      for (const r of this.raiders) if (r.alive && r.x < 320) { r.alive = false; this.reportScore(this.score + 300); }
    }
    if (this.input.consumePress('Space')) {
      this.shots.push({ x: 180, y: 270, vx: Math.cos(this.turretAng) * 480, vy: Math.sin(this.turretAng) * 480, life: 1.8 });
      this.fx.burst(180 + Math.cos(this.turretAng) * 46, 270 + Math.sin(this.turretAng) * 46, { count: 6, colors: ['#facc15', '#ffffff'], speed: 90 });
      if (this.sound?.hit) this.sound.hit();
    }

    for (const s of this.shots) {
      s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
      this.fx.trail(s.x, s.y, { color: 'rgba(250, 204, 21, 0.5)', size: 5, life: 0.16 });
      for (const r of this.raiders) {
        if (r.alive && Math.hypot(r.x - s.x, r.y - s.y) < 28) {
          r.hp--; s.life = 0;
          this.fx.burst(r.x, r.y, { count: 14, colors: ['#f97316', '#ef4444', '#facc15'], speed: 160 });
          if (r.hp <= 0) {
            r.alive = false;
            this.reportScore(this.score + 350);
            this.fx.floatText(r.x, r.y - 22, 'WRECKED +350', '#facc15', 15);
            if (this.sound?.score) this.sound.score();
          }
        }
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
    for (const r of this.raiders) {
      if (!r.alive) continue;
      r.x -= 45 * dt;
      if (r.x < 210) { this.hull = Math.max(0, this.hull - 15 * dt); }
    }

    if (this.raiders.every((r) => !r.alive)) this.finishStage(3);
    else if (this.hull <= 0) this.failGame();
  }

  draw(ctx) {
    // Scorched Desert Wasteland Sky & Mesas
    drawSky(ctx, this.W, 130, '#451a03', '#9a3412', '#f59e0b', {
      sun: { x: 760, y: 72, r: 36, color: '#fef08a' }
    });
    drawParallaxHills(ctx, this.W, 150, this.roadScroll * 1.5, [
      { yBase: 118, amp: 18, freq: 0.008, speed: 0.3, color: '#78350f' }
    ]);

    // Sand Terrain & Scrolling Wasteland Highway
    ctx.fillStyle = '#92400e';
    ctx.fillRect(0, 125, this.W, 415);
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 155, this.W, 250);
    ctx.fillStyle = '#facc15';
    for (let x = -this.roadScroll; x < this.W; x += 80) {
      ctx.fillRect(x, 277, 42, 6);
    }

    // Armored War-Rig Convoy Truck with Wheels & 360° Roof Cannon
    drawBevelBlock(ctx, 118, 236, 108, 68, '#94a3b8', '#475569', 8, '#cbd5e1');
    drawBevelBlock(ctx, 200, 242, 28, 56, '#475569', '#1e293b', 4, '#f59e0b');
    ctx.fillStyle = '#0f172a';
    for (const [wx, wy] of [[132, 232], [188, 232], [132, 304], [188, 304]]) ctx.fillRect(wx - 8, wy - 4, 16, 8);
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(180, 270); ctx.lineTo(180 + Math.cos(this.turretAng) * 48, 270 + Math.sin(this.turretAng) * 48); ctx.stroke();
    drawOrb(ctx, 180, 270, 12, '#fde047', '#ca8a04', '#78350f');

    // Raider Buggies
    for (const r of this.raiders) {
      if (!r.alive) continue;
      drawBevelBlock(ctx, r.x - 20, r.y - 15, 40, 30, '#ef4444', '#7f1d1d', 6, '#fca5a5');
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(r.x - 14, r.y - 19, 10, 5);
      ctx.fillRect(r.x - 14, r.y + 14, 10, 5);
    }

    for (const s of this.shots) drawOrb(ctx, s.x, s.y, 6, '#ffffff', '#facc15', '#ea580c');

    drawGlassHud(ctx, this.W, 'WASTELAND CONVOY', [
      { label: 'RAIDERS', value: `${this.raiders.filter((r) => r.alive).length}/3`, color: '#ef4444' },
      { label: 'HULL', value: `${Math.round(this.hull)}%`, color: '#4ade80' },
      { label: 'SCRAP', value: `${this.scrap} (E)`, color: '#facc15' }
    ], `SCORE ${this.score}`);
  }
}

export default WastelandConvoy;
