// Duel Tanks - High-Detail 2-Player & Solo Tank Combat with Animated Treads & Recoil
import { CharacterRenderer } from '../character-renderer.js';

export class DuelTanks {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;

    this.running = false;
    this.animId = null;
    this.listenersAttached = false;

    this.keys = {};
    this.p1 = null;
    this.p2 = null;
    this.bullets = [];
    this.walls = [];
    this.muzzleFlashes = [];
    this.particles = [];

    this.p1Wins = 0;
    this.p2Wins = 0;
    this.maxWins = 5;
    this.shake = 0;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
  }

  getControls() {
    return 'P1 [BLUE]: WASD to Drive, SPACE to Fire | P2 [RED] / BOT: ARROWS to Drive, ENTER to Fire';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.resize();
    this.initWalls();
    this.attachListeners();
  }

  attachListeners() {
    if (this.listenersAttached) return;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.listenersAttached = true;
  }

  detachListeners() {
    if (!this.listenersAttached) return;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.listenersAttached = false;
  }

  resize() {
    if (!this.canvas) return;
    this.canvas.width = 960;
    this.canvas.height = 540;
  }

  initWalls() {
    this.walls = [
      { x: 250, y: 110, w: 26, h: 150 },
      { x: 690, y: 110, w: 26, h: 150 },
      { x: 250, y: 300, w: 26, h: 150 },
      { x: 690, y: 300, w: 26, h: 150 },
      { x: 410, y: 210, w: 140, h: 26 },
      { x: 410, y: 310, w: 140, h: 26 }
    ];
  }

  createTank(x, y, angle, primaryColor, accentColor, name) {
    return {
      x,
      y,
      angle,
      primaryColor,
      accentColor,
      name,
      speed: 0,
      maxSpeed: 4.0,
      w: 38,
      h: 28,
      cooldown: 0,
      treadOffset: 0,
      recoil: 0
    };
  }

  handleKeyDown(e) {
    if (!this.running) return;
    this.keys[e.code] = true;

    if (e.code === 'Space') {
      e.preventDefault();
      this.fireBullet(this.p1);
    }

    if (e.code === 'Enter' || e.code === 'Numpad0') {
      e.preventDefault();
      this.fireBullet(this.p2);
    }
  }

  handleKeyUp(e) {
    this.keys[e.code] = false;
  }

  fireBullet(tank) {
    if (tank.cooldown > 0) return;
    tank.cooldown = 24;
    tank.recoil = 8; // Snap barrel back
    if (this.sound) this.sound.laser();

    const tipX = tank.x + Math.cos(tank.angle) * 32;
    const tipY = tank.y + Math.sin(tank.angle) * 32;

    // Muzzle flash shockwave
    this.muzzleFlashes.push({
      x: tipX,
      y: tipY,
      radius: 18,
      color: tank.primaryColor,
      life: 1
    });

    this.bullets.push({
      x: tipX,
      y: tipY,
      vx: Math.cos(tank.angle) * 8,
      vy: Math.sin(tank.angle) * 8,
      owner: tank,
      bounces: 4,
      color: tank.primaryColor,
      radius: 5,
      tail: []
    });
  }

  start() {
    if (this.animId) cancelAnimationFrame(this.animId);
    this.attachListeners();

    this.running = true;
    this.p1Wins = 0;
    this.p2Wins = 0;
    this.shake = 0;
    this.keys = {};

    this.resetRound();
    if (this.onScore) this.onScore(0);
    this.loop();
  }

  resetRound() {
    this.p1 = this.createTank(120, 270, 0, '#00f2fe', '#38bdf8', 'PLAYER 1');
    this.p2 = this.createTank(840, 270, Math.PI, '#f43f5e', '#fb7185', 'PLAYER 2');
    this.bullets = [];
    this.muzzleFlashes = [];
    this.particles = [];
  }

  updateTank(tank, upKey, downKey, leftKey, rightKey) {
    if (tank.cooldown > 0) tank.cooldown--;
    if (tank.recoil > 0) tank.recoil -= 0.8;

    const isP2 = tank === this.p2;
    const hasPlayer2Input = this.keys[upKey] || this.keys[downKey] || this.keys[leftKey] || this.keys[rightKey] || this.keys['Enter'];

    if (!isP2 || hasPlayer2Input) {
      if (this.keys[leftKey]) tank.angle -= 0.06;
      if (this.keys[rightKey]) tank.angle += 0.06;

      if (this.keys[upKey]) {
        tank.speed = tank.maxSpeed;
        tank.treadOffset += 1.2;
      } else if (this.keys[downKey]) {
        tank.speed = -tank.maxSpeed * 0.6;
        tank.treadOffset -= 1.2;
      } else {
        tank.speed = 0;
      }
    } else {
      // Intelligent AI Bot
      const dx = this.p1.x - tank.x;
      const dy = this.p1.y - tank.y;
      const targetAngle = Math.atan2(dy, dx);
      let angleDiff = targetAngle - tank.angle;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;

      tank.angle += Math.sign(angleDiff) * Math.min(0.045, Math.abs(angleDiff));

      if (Math.hypot(dx, dy) > 230) {
        tank.speed = 2.4;
        tank.treadOffset += 0.8;
      } else {
        tank.speed = 0;
        if (Math.abs(angleDiff) < 0.28 && Math.random() < 0.09) {
          this.fireBullet(tank);
        }
      }
    }

    const nextX = tank.x + Math.cos(tank.angle) * tank.speed;
    const nextY = tank.y + Math.sin(tank.angle) * tank.speed;

    let collide = false;
    for (const w of this.walls) {
      if (
        nextX + 18 > w.x &&
        nextX - 18 < w.x + w.w &&
        nextY + 18 > w.y &&
        nextY - 18 < w.y + w.h
      ) {
        collide = true;
        break;
      }
    }

    if (!collide) {
      tank.x = Math.max(45, Math.min(this.canvas.width - 45, nextX));
      tank.y = Math.max(45, Math.min(this.canvas.height - 45, nextY));
    }
  }

  update() {
    if (!this.running) return;

    this.updateTank(this.p1, 'KeyW', 'KeyS', 'KeyA', 'KeyD');
    this.updateTank(this.p2, 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight');

    // Update Bullets & Ricochet
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.x += b.vx;
      b.y += b.vy;
      b.tail.unshift({ x: b.x, y: b.y });
      if (b.tail.length > 5) b.tail.pop();

      // Border Ricochet
      if (b.x < 30 || b.x > this.canvas.width - 30) {
        b.vx *= -1;
        b.bounces--;
        if (this.sound) this.sound.bounce();
      }
      if (b.y < 30 || b.y > this.canvas.height - 30) {
        b.vy *= -1;
        b.bounces--;
        if (this.sound) this.sound.bounce();
      }

      // Walls Ricochet
      for (const w of this.walls) {
        if (b.x > w.x && b.x < w.x + w.w && b.y > w.y && b.y < w.y + w.h) {
          if (b.x - b.vx <= w.x || b.x - b.vx >= w.x + w.w) b.vx *= -1;
          else b.vy *= -1;
          b.bounces--;
          if (this.sound) this.sound.bounce();
          break;
        }
      }

      // Check Hit Tanks
      const tanks = [this.p1, this.p2];
      for (const t of tanks) {
        if (Math.hypot(b.x - t.x, b.y - t.y) < 22) {
          this.tankDestroyed(t);
          this.bullets.splice(i, 1);
          return;
        }
      }

      if (b.bounces <= 0) {
        this.bullets.splice(i, 1);
      }
    }

    // Update Muzzle Flashes
    for (let i = this.muzzleFlashes.length - 1; i >= 0; i--) {
      const mf = this.muzzleFlashes[i];
      mf.radius += 2.5;
      mf.life -= 0.12;
      if (mf.life <= 0) this.muzzleFlashes.splice(i, 1);
    }

    // Update Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.035;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    if (this.shake > 0) this.shake *= 0.85;
  }

  tankDestroyed(victim) {
    this.shake = 18;
    if (this.sound) this.sound.explosion();

    for (let p = 0; p < 40; p++) {
      const a = Math.random() * Math.PI * 2;
      const s = Math.random() * 8 + 2;
      this.particles.push({
        x: victim.x,
        y: victim.y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        color: victim.primaryColor,
        life: 1
      });
    }

    if (victim === this.p1) this.p2Wins++;
    else this.p1Wins++;

    const totalScore = this.p1Wins * 1000;
    if (this.onScore) this.onScore(totalScore);

    if (this.p1Wins >= this.maxWins || this.p2Wins >= this.maxWins) {
      this.running = false;
      setTimeout(() => {
        if (this.onGameOver) this.onGameOver(totalScore);
      }, 700);
    } else {
      setTimeout(() => this.resetRound(), 1200);
    }
  }

  // High-Detail Tank with Caterpillar Treads, Armor Plates & Recoil
  drawDetailedTank(tank) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(tank.x, tank.y);
    ctx.rotate(tank.angle);

    // Drop Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.beginPath();
    ctx.roundRect(-tank.w / 2 - 2, -tank.h / 2 - 2, tank.w + 4, tank.h + 4, 6);
    ctx.fill();

    // 1. Dual Caterpillar Treads with Animated Segmented Links
    const treadH = 7;
    const treadY1 = -tank.h / 2;
    const treadY2 = tank.h / 2 - treadH;

    [treadY1, treadY2].forEach(ty => {
      // Rubber track bed
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-tank.w / 2, ty, tank.w, treadH);

      // Animated links
      ctx.fillStyle = '#334155';
      const offset = (tank.treadOffset % 8);
      for (let tx = -tank.w / 2 + offset; tx < tank.w / 2; tx += 8) {
        ctx.fillRect(tx, ty, 3, treadH);
      }
    });

    // 2. Heavy Armored Hull Shell
    const hullGrad = ctx.createLinearGradient(-tank.w / 2, 0, tank.w / 2, 0);
    hullGrad.addColorStop(0, '#1e293b');
    hullGrad.addColorStop(0.5, tank.primaryColor);
    hullGrad.addColorStop(1, tank.accentColor);

    ctx.shadowColor = tank.primaryColor;
    ctx.shadowBlur = 15;
    ctx.fillStyle = hullGrad;
    ctx.beginPath();
    ctx.roundRect(-tank.w / 2 + 5, -tank.h / 2 + 5, tank.w - 10, tank.h - 10, 4);
    ctx.fill();

    // Corner Armor Rivets
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-tank.w / 2 + 8, -tank.h / 2 + 8, 1.5, 0, Math.PI * 2);
    ctx.arc(tank.w / 2 - 8, -tank.h / 2 + 8, 1.5, 0, Math.PI * 2);
    ctx.arc(-tank.w / 2 + 8, tank.h / 2 - 8, 1.5, 0, Math.PI * 2);
    ctx.arc(tank.w / 2 - 8, tank.h / 2 - 8, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // 3. 360-Degree Turret Dome & Gun Mantle
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 4. Heavy Rifled Cannon with Recoil Spring
    const recoilOffset = tank.recoil || 0;
    ctx.fillStyle = '#64748b';
    ctx.fillRect(6 - recoilOffset, -4, 20, 8); // Gun barrel
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(24 - recoilOffset, -5, 4, 10); // Muzzle brake

    // Commander Cupola
    ctx.fillStyle = tank.primaryColor;
    ctx.beginPath();
    ctx.arc(-2, 0, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  draw() {
    const { ctx, canvas } = this;
    ctx.save();

    if (this.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    // 1. Concrete Bunker Floor with Metal Conduit Plates
    ctx.fillStyle = '#080912';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Industrial floor panel grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    for (let x = 30; x < canvas.width; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 30; y < canvas.height; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Heavy Arena Boundary
    ctx.strokeStyle = '#38bdf8';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 16;
    ctx.lineWidth = 3.5;
    ctx.strokeRect(25, 25, canvas.width - 50, canvas.height - 50);

    // 2. 3D Beveled Concrete Bunker Barriers with Shadows
    this.walls.forEach(w => {
      ctx.save();
      // Drop Shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.fillRect(w.x + 4, w.y + 4, w.w, w.h);

      // Concrete Body
      const concGrad = ctx.createLinearGradient(w.x, w.y, w.x + w.w, w.y + w.h);
      concGrad.addColorStop(0, '#334155');
      concGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = concGrad;
      ctx.fillRect(w.x, w.y, w.w, w.h);

      // Beveled Border & Warning Chevron
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 2;
      ctx.strokeRect(w.x, w.y, w.w, w.h);

      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(w.x + 4, w.y + 4, w.w - 8, 4);
      ctx.fillRect(w.x + 4, w.y + w.h - 8, w.w - 8, 4);
      ctx.restore();
    });

    // 3. Muzzle Flash Shockwave Rings
    this.muzzleFlashes.forEach(mf => {
      ctx.save();
      ctx.globalAlpha = mf.life * 0.7;
      ctx.strokeStyle = mf.color;
      ctx.lineWidth = 3;
      ctx.shadowColor = mf.color;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(mf.x, mf.y, mf.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // 4. Laser Shells with Propulsion Fire Tail
    this.bullets.forEach(b => {
      ctx.save();
      b.tail.forEach((t, idx) => {
        ctx.fillStyle = `rgba(255, 255, 255, ${(1 - idx / b.tail.length) * 0.4})`;
        ctx.beginPath();
        ctx.arc(t.x, t.y, b.radius * (1 - idx * 0.15), 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.shadowColor = b.color;
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 5. Draw Both Realistic Military Tanks
    CharacterRenderer.drawMilitaryTank(ctx, this.p1.x, this.p1.y, this.p1.angle, this.p1.primaryColor, this.p1.recoil);
    CharacterRenderer.drawMilitaryTank(ctx, this.p2.x, this.p2.y, this.p2.angle, this.p2.primaryColor, this.p2.recoil);

    // 6. Draw Explosion Particles
    this.particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 7. Tactical Match HUD
    ctx.fillStyle = '#00f2fe';
    ctx.font = "bold 16px 'Space Grotesk', sans-serif";
    ctx.fillText(`P1 BLUE: [${this.p1Wins} / ${this.maxWins}]`, 60, 52);

    ctx.fillStyle = '#f43f5e';
    ctx.textAlign = 'right';
    ctx.fillText(`P2 RED: [${this.p2Wins} / ${this.maxWins}]`, canvas.width - 60, 52);

    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.font = "bold 12px sans-serif";
    ctx.fillText(`TACTICAL BUNKER ARENA`, canvas.width / 2, 52);

    ctx.restore();
  }

  loop() {
    if (!this.running && this.particles.length === 0 && this.muzzleFlashes.length === 0) return;
    this.update();
    this.draw();
    this.animId = requestAnimationFrame(() => this.loop());
  }

  restart() {
    if (this.animId) cancelAnimationFrame(this.animId);
    this.attachListeners();
    this.start();
  }

  destroy() {
    this.running = false;
    if (this.animId) cancelAnimationFrame(this.animId);
    this.detachListeners();
  }
}
