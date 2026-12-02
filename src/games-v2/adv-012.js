import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';

export class SunstoneCaravan extends BaseCanvas2DGame {
  getControls() {
    return 'W/S: Caravan Pace • A/D: Aim Crossbow • Space: Fire Bolt • E: Ration Water (Heal Wagon) • P: Pause';
  }

  setupWorld() {
    this.progress = 0;
    this.goal = 100;
    this.pace = 8;
    this.wagonHp = 100;
    this.water = 3;
    this.aimAngle = -0.3;
    this.bolts = [];
    this.bandits = [
      { x: 640, y: 340, hp: 2, alive: true },
      { x: 760, y: 260, hp: 2, alive: true },
      { x: 860, y: 360, hp: 2, alive: true }
    ];
    this.spawnTimer = 2.8;
  }

  update(dt) {
    const paceIn = (this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0) - (this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0);
    this.pace = Math.max(4, Math.min(14, this.pace + paceIn * 8 * dt));

    const aimIn = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.aimAngle = Math.max(-1.1, Math.min(0.4, this.aimAngle + aimIn * 2.2 * dt));

    if (this.input.consumePress('KeyE') && this.water > 0 && this.wagonHp < 100) {
      this.water--;
      this.wagonHp = Math.min(100, this.wagonHp + 35);
      if (this.sound?.score) this.sound.score();
    }

    if (this.input.consumePress('Space')) {
      this.bolts.push({ x: 185, y: 375, vx: Math.cos(this.aimAngle) * 520, vy: Math.sin(this.aimAngle) * 520, life: 1.6 });
      if (this.sound?.hit) this.sound.hit();
    }

    for (const b of this.bolts) {
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      for (const bd of this.bandits) {
        if (bd.alive && Math.hypot(bd.x - b.x, bd.y - b.y) < 26) {
          bd.hp--;
          b.life = 0;
          if (bd.hp <= 0) {
            bd.alive = false;
            this.reportScore(this.score + 200);
          }
        }
      }
    }
    this.bolts = this.bolts.filter((b) => b.life > 0);

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.progress < 90) {
      this.spawnTimer = Math.max(2.0, 3.6 - this.level * 0.2);
      this.bandits.push({ x: 920, y: 240 + Math.random() * 140, hp: 2, alive: true });
    }

    for (const bd of this.bandits) {
      if (!bd.alive) continue;
      bd.x -= (75 + this.level * 4) * dt;
      if (bd.x < 210) {
        this.wagonHp = Math.max(0, this.wagonHp - 18);
        bd.alive = false;
        if (this.sound?.hit) this.sound.hit();
      }
    }

    this.progress = Math.min(this.goal, this.progress + this.pace * dt * 0.55);
    this.reportScore(this.score + this.pace * dt * 3);

    if (this.progress >= this.goal) {
      this.finishStage(this.wagonHp >= 70 ? 3 : 2);
    } else if (this.wagonHp <= 0) {
      this.failGame();
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#92400e';
    ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, 360, this.W, 180);

    // Caravan wagon
    ctx.fillStyle = '#78350f';
    ctx.fillRect(110, 360, 95, 50);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(120, 330, 75, 32);

    // Crossbow aim line
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(185, 375);
    ctx.lineTo(185 + Math.cos(this.aimAngle) * 70, 375 + Math.sin(this.aimAngle) * 70);
    ctx.stroke();

    for (const b of this.bolts) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(b.x - 5, b.y - 2, 10, 4);
    }

    for (const bd of this.bandits) {
      if (!bd.alive) continue;
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(bd.x - 14, bd.y - 16, 28, 32);
    }

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 15px Inter, sans-serif';
    ctx.fillText(`TRAIL: ${Math.round(this.progress)}% • WAGON HP: ${Math.round(this.wagonHp)}% • WATER: ${this.water} (E)`, 20, 30);
  }
}

export default SunstoneCaravan;
