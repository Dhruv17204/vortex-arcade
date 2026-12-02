import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class TidewaterPrivateer extends BaseCanvas2DGame {
  getControls() {
    return 'WASD: Sail Ship • Space: Broadside Cannons • Sink Rival Frigates & Claim Treasure • P: Pause';
  }

  setupWorld() {
    this.ship = { x: 480, y: 420, angle: -Math.PI / 2, speed: 0 };
    this.balls = [];
    this.frigates = [
      { x: 240, y: 150, hp: 2, alive: true },
      { x: 720, y: 160, hp: 2, alive: true },
      { x: 480, y: 100, hp: 2, alive: true }
    ];
    this.chests = [
      { x: 160, y: 320, taken: false },
      { x: 800, y: 320, taken: false }
    ];
  }

  update(dt) {
    const fwd = (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0) - (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0);
    const turn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);

    this.ship.speed = Math.max(-60, Math.min(180, this.ship.speed + fwd * 180 * dt));
    if (fwd === 0) this.ship.speed *= Math.pow(0.4, dt);
    this.ship.angle += turn * 2.4 * dt;
    this.ship.x = Math.max(30, Math.min(this.W - 30, this.ship.x + Math.cos(this.ship.angle) * this.ship.speed * dt));
    this.ship.y = Math.max(30, Math.min(this.H - 30, this.ship.y + Math.sin(this.ship.angle) * this.ship.speed * dt));

    if (this.input.consumePress('Space')) {
      // Port and starboard broadside
      for (const side of [-1, 1]) {
        const a = this.ship.angle + side * (Math.PI / 2);
        this.balls.push({ x: this.ship.x, y: this.ship.y, vx: Math.cos(a) * 320, vy: Math.sin(a) * 320, life: 1.2 });
      }
      if (this.sound?.hit) this.sound.hit();
    }

    for (const b of this.balls) {
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      for (const f of this.frigates) {
        if (f.alive && Math.hypot(f.x - b.x, f.y - b.y) < 24) {
          f.hp--;
          b.life = 0;
          if (f.hp <= 0) { f.alive = false; this.reportScore(this.score + 350); }
        }
      }
    }
    this.balls = this.balls.filter((b) => b.life > 0);

    for (const c of this.chests) {
      if (!c.taken && Math.hypot(c.x - this.ship.x, c.y - this.ship.y) < 30) {
        c.taken = true;
        this.reportScore(this.score + 250);
        if (this.sound?.score) this.sound.score();
      }
    }

    if (this.frigates.every((f) => !f.alive) && this.chests.every((c) => c.taken)) {
      this.finishStage(3);
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(0, 0, this.W, this.H);

    for (const c of this.chests) {
      if (c.taken) continue;
      ctx.fillStyle = '#facc15';
      ctx.fillRect(c.x - 10, c.y - 8, 20, 16);
    }

    for (const f of this.frigates) {
      if (!f.alive) continue;
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(f.x - 18, f.y - 12, 36, 24);
    }

    for (const b of this.balls) {
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(this.ship.x, this.ship.y);
    ctx.rotate(this.ship.angle);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-20, -10, 40, 20);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-4, -12, 8, 24);
    ctx.restore();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 15px Inter, sans-serif';
    const remF = this.frigates.filter((f) => f.alive).length;
    const remC = this.chests.filter((c) => !c.taken).length;
    ctx.fillText(`FRIGATES LEFT: ${remF} • CHESTS LEFT: ${remC} • SPACE: BROADSIDE`, 20, 30);
  }
}

export default TidewaterPrivateer;
