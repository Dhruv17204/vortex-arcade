import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

export class TidewaterPrivateer extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Sail Ship • Space: Broadside Cannons • Sink Rival Frigates & Claim Treasure • P: Pause';
  }

  setupWorld() {
    this.time = 0;
    this.ship = { x: 480, y: 420, angle: -Math.PI / 2, speed: 0 };
    this.balls = [];
    this.frigates = [
      { x: 240, y: 150, hp: 2, maxHp: 2, alive: true },
      { x: 720, y: 160, hp: 2, maxHp: 2, alive: true },
      { x: 480, y: 100, hp: 2, maxHp: 2, alive: true }
    ];
    this.chests = [
      { x: 160, y: 320, taken: false },
      { x: 800, y: 320, taken: false }
    ];
  }

  update(dt) {
    this.time += dt;
    const fwd = (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0) - (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0);
    const turn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);

    this.ship.speed = Math.max(-60, Math.min(180, this.ship.speed + fwd * 180 * dt));
    if (fwd === 0) this.ship.speed *= Math.pow(0.4, dt);
    this.ship.angle += turn * 2.4 * dt;
    this.ship.x = Math.max(30, Math.min(this.W - 30, this.ship.x + Math.cos(this.ship.angle) * this.ship.speed * dt));
    this.ship.y = Math.max(30, Math.min(this.H - 30, this.ship.y + Math.sin(this.ship.angle) * this.ship.speed * dt));

    if (Math.abs(this.ship.speed) > 25 && Math.random() < 0.45) {
      this.fx.trail(this.ship.x - Math.cos(this.ship.angle) * 22, this.ship.y - Math.sin(this.ship.angle) * 22, { color: '#bae6fd', size: 5, life: 0.35 });
    }

    if (this.input.consumePress('Space')) {
      for (const side of [-1, 1]) {
        const a = this.ship.angle + side * (Math.PI / 2);
        this.balls.push({ x: this.ship.x, y: this.ship.y, vx: Math.cos(a) * 320, vy: Math.sin(a) * 320, life: 1.2 });
        this.fx.burst(this.ship.x + Math.cos(a) * 14, this.ship.y + Math.sin(a) * 14, { count: 8, colors: ['#fde047', '#e2e8f0'], speed: 120, size: 4 });
      }
      this.fx.shake(4, 0.14);
      if (this.sound?.hit) this.sound.hit();
    }

    for (const b of this.balls) {
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      for (const f of this.frigates) {
        if (f.alive && Math.hypot(f.x - b.x, f.y - b.y) < 26) {
          f.hp--;
          b.life = 0;
          this.fx.burst(f.x, f.y, { count: 16, colors: ['#f97316', '#facc15', '#fff'], speed: 190 });
          this.fx.ring(f.x, f.y, { color: '#f97316', maxRadius: 44 });
          if (f.hp <= 0) {
            f.alive = false;
            this.fx.floatText(f.x, f.y - 26, 'SUNK! +350', '#facc15', 17);
            this.reportScore(this.score + 350);
          }
        }
      }
    }
    this.balls = this.balls.filter((b) => b.life > 0);

    for (const c of this.chests) {
      if (!c.taken && Math.hypot(c.x - this.ship.x, c.y - this.ship.y) < 30) {
        c.taken = true;
        this.fx.burst(c.x, c.y, { count: 18, colors: ['#facc15', '#fef08a', '#fff'], speed: 170 });
        this.fx.floatText(c.x, c.y - 20, '+250 GOLD!', '#facc15', 16);
        this.reportScore(this.score + 250);
        if (this.sound?.score) this.sound.score();
      }
    }

    if (this.frigates.every((f) => !f.alive) && this.chests.every((c) => c.taken)) {
      this.finishStage(3);
    }
  }

  _drawGalleon(ctx, x, y, ang, hullCol, sailCol, isPlayer = false) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.fillStyle = 'rgba(0,0,0,0.32)'; ctx.beginPath(); ctx.ellipse(2, 4, 24, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = hullCol;
    ctx.beginPath(); ctx.moveTo(26, 0); ctx.quadraticCurveTo(10, -14, -22, -10); ctx.lineTo(-22, 10); ctx.quadraticCurveTo(10, 14, 26, 0); ctx.fill();
    ctx.fillStyle = sailCol;
    ctx.beginPath(); ctx.roundRect(-6, -15, 11, 30, 4); ctx.fill();
    if (isPlayer) { ctx.fillStyle = '#facc15'; ctx.fillRect(14, -3, 6, 6); }
    ctx.restore();
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    const sea = ctx.createLinearGradient(0, 0, 0, h);
    sea.addColorStop(0, '#0c4a6e'); sea.addColorStop(0.55, '#0284c7'); sea.addColorStop(1, '#0369a1');
    ctx.fillStyle = sea; ctx.fillRect(0, 0, w, h);

    // Animated tropical ocean wave crests & reefs
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.2)'; ctx.lineWidth = 2;
    for (let y = 70; y < h; y += 58) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 24) ctx.lineTo(x, y + Math.sin(x * 0.03 + this.time * 2 + y) * 5);
      ctx.stroke();
    }

    // Treasure Chests with golden halo
    for (const c of this.chests) {
      if (c.taken) continue;
      ctx.fillStyle = 'rgba(250, 204, 21, 0.25)'; ctx.beginPath(); ctx.arc(c.x, c.y, 20 + Math.sin(this.time * 4) * 3, 0, Math.PI * 2); ctx.fill();
      drawBevelBlock(ctx, c.x - 12, c.y - 9, 24, 18, '#facc15', '#b45309', 4, '#fef08a');
    }

    for (const f of this.frigates) {
      if (!f.alive) continue;
      this._drawGalleon(ctx, f.x, f.y, Math.PI / 2, '#7f1d1d', '#ef4444', false);
    }

    for (const b of this.balls) {
      drawOrb(ctx, b.x, b.y, 5, '#e2e8f0', '#334155', '#090d16');
    }

    this._drawGalleon(ctx, this.ship.x, this.ship.y, this.ship.angle, '#92400e', '#f8fafc', true);

    const remF = this.frigates.filter((f) => f.alive).length;
    const remC = this.chests.filter((c) => !c.taken).length;
    drawGlassHud(ctx, w, 'Tidewater Privateer', [
      { text: `Frigates: ${remF}`, color: '#ef4444' },
      { text: `Chests: ${remC}`, color: '#facc15' },
    ], '[WASD] Sail • [SPACE] Port & Starboard Broadsides');
  }
}

export default TidewaterPrivateer;
