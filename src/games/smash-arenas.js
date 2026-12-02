// Smash Arenas - High-Fidelity Car Combat Derby with Volumetric Headlights & Detailed Chassis
import { CharacterRenderer } from '../character-renderer.js';

export class SmashArenas {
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
    this.player = null;
    this.bots = [];
    this.crates = [];
    this.missiles = [];
    this.mines = [];
    this.skidmarks = [];
    this.smokePuffs = [];
    this.particles = [];

    this.score = 0;
    this.kills = 0;
    this.shake = 0;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
  }

  getControls() {
    return 'WASD / ARROWS to Steer & Drift | SPACEBAR: Launch Missiles / Drop Mines / Nitro Boost';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.resize();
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

  handleKeyDown(e) {
    if (!this.running) return;
    this.keys[e.code] = true;
    if (e.code === 'Space') {
      e.preventDefault();
      this.firePlayerWeapon();
    }
  }

  handleKeyUp(e) {
    this.keys[e.code] = false;
  }

  createCar(x, y, primaryColor, accentColor, isPlayer = false) {
    return {
      x,
      y,
      vx: 0,
      vy: 0,
      angle: Math.random() * Math.PI * 2,
      speed: 0,
      maxSpeed: isPlayer ? 7.2 : 5.0,
      accel: 0.28,
      friction: 0.965,
      turnSpeed: 0.07,
      w: 48,
      h: 26,
      primaryColor,
      accentColor,
      hp: 100,
      isPlayer,
      weapon: isPlayer ? 'rocket' : (Math.random() < 0.5 ? 'rocket' : 'mine'),
      ammo: 3,
      aiTimer: 0,
      wheelRot: 0
    };
  }

  firePlayerWeapon() {
    if (!this.player || this.player.hp <= 0) return;
    this.fireWeapon(this.player);
  }

  fireWeapon(car) {
    if (car.ammo <= 0) return;
    car.ammo--;

    if (car.weapon === 'rocket') {
      if (this.sound) this.sound.laser();
      this.missiles.push({
        x: car.x + Math.cos(car.angle) * 30,
        y: car.y + Math.sin(car.angle) * 30,
        vx: Math.cos(car.angle) * 12,
        vy: Math.sin(car.angle) * 12,
        angle: car.angle,
        owner: car,
        life: 80,
        tail: []
      });
    } else if (car.weapon === 'mine') {
      if (this.sound) this.sound.click();
      this.mines.push({
        x: car.x - Math.cos(car.angle) * 28,
        y: car.y - Math.sin(car.angle) * 28,
        owner: car,
        radius: 14,
        armTimer: 25,
        pulse: 0
      });
    } else if (car.weapon === 'boost') {
      if (this.sound) this.sound.jump();
      car.speed = car.maxSpeed * 1.9;
      car.weapon = 'rocket';
      car.ammo = 3;

      // Nitro exhaust fire
      for (let i = 0; i < 15; i++) {
        this.particles.push({
          x: car.x - Math.cos(car.angle) * 26,
          y: car.y - Math.sin(car.angle) * 26,
          vx: -Math.cos(car.angle) * 6 + (Math.random() - 0.5) * 4,
          vy: -Math.sin(car.angle) * 6 + (Math.random() - 0.5) * 4,
          color: '#00f2fe',
          life: 0.7
        });
      }
    }
  }

  start() {
    if (this.animId) cancelAnimationFrame(this.animId);
    this.attachListeners();

    this.running = true;
    this.score = 0;
    this.kills = 0;
    this.shake = 0;
    this.keys = {};

    this.player = this.createCar(220, 270, '#00f2fe', '#38bdf8', true);

    this.bots = [
      this.createCar(740, 160, '#f43f5e', '#fb7185', false),
      this.createCar(740, 380, '#fbbf24', '#fde047', false),
      this.createCar(480, 100, '#a855f7', '#c084fc', false)
    ];

    this.crates = [];
    this.missiles = [];
    this.mines = [];
    this.skidmarks = [];
    this.smokePuffs = [];
    this.particles = [];

    for (let i = 0; i < 4; i++) {
      this.spawnCrate();
    }

    if (this.onScore) this.onScore(0);
    this.loop();
  }

  spawnCrate() {
    this.crates.push({
      x: Math.random() * (this.canvas.width - 260) + 130,
      y: Math.random() * (this.canvas.height - 200) + 100,
      type: ['rocket', 'mine', 'boost'][Math.floor(Math.random() * 3)],
      size: 26,
      rot: 0
    });
  }

  triggerExplosion(x, y, color = '#f43f5e') {
    this.shake = 14;
    if (this.sound) this.sound.explosion();
    for (let p = 0; p < 32; p++) {
      const a = Math.random() * Math.PI * 2;
      const s = Math.random() * 8 + 2;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        color: ['#ff4444', '#ffbb00', '#ffffff', '#222222'][Math.floor(Math.random() * 4)],
        life: 1
      });
    }
  }

  updateCar(car) {
    if (car.isPlayer) {
      if (this.keys['KeyW'] || this.keys['ArrowUp']) {
        car.speed = Math.min(car.maxSpeed, car.speed + car.accel);
      } else if (this.keys['KeyS'] || this.keys['ArrowDown']) {
        car.speed = Math.max(-car.maxSpeed * 0.45, car.speed - car.accel);
      } else {
        car.speed *= car.friction;
      }

      if (Math.abs(car.speed) > 0.5) {
        const dir = car.speed > 0 ? 1 : -1;
        const isTurning = this.keys['KeyA'] || this.keys['ArrowLeft'] || this.keys['KeyD'] || this.keys['ArrowRight'];

        if (this.keys['KeyA'] || this.keys['ArrowLeft']) car.angle -= car.turnSpeed * dir;
        if (this.keys['KeyD'] || this.keys['ArrowRight']) car.angle += car.turnSpeed * dir;

        // Tire Smoke & Skid Marks during sharp drifts
        if (isTurning && Math.abs(car.speed) > 3.5) {
          const rearX = car.x - Math.cos(car.angle) * 18;
          const rearY = car.y - Math.sin(car.angle) * 18;
          this.skidmarks.push({ x: rearX, y: rearY, angle: car.angle, life: 1 });

          // Expanding smoke puffs
          if (Math.random() < 0.6) {
            this.smokePuffs.push({
              x: rearX + (Math.random() - 0.5) * 8,
              y: rearY + (Math.random() - 0.5) * 8,
              vx: (Math.random() - 0.5) * 1.5,
              vy: (Math.random() - 0.5) * 1.5,
              radius: 6,
              maxRadius: 24,
              life: 1
            });
          }
        }
      }
    } else {
      // AI Combat Logic
      car.aiTimer--;
      if (car.aiTimer <= 0) {
        car.aiTimer = 28 + Math.floor(Math.random() * 20);
        const target = this.crates[0] || this.player;
        if (target) {
          const desiredAngle = Math.atan2(target.y - car.y, target.x - car.x);
          car.angle += (desiredAngle - car.angle) * 0.32;
        }
        if (Math.random() < 0.35) {
          this.fireWeapon(car);
        }
      }
      car.speed = Math.min(car.maxSpeed, car.speed + car.accel);
    }

    car.vx = Math.cos(car.angle) * car.speed;
    car.vy = Math.sin(car.angle) * car.speed;
    car.x += car.vx;
    car.y += car.vy;

    // Track boundary bounce
    const pad = 42;
    if (car.x < pad) { car.x = pad; car.speed *= -0.5; }
    if (car.x > this.canvas.width - pad) { car.x = this.canvas.width - pad; car.speed *= -0.5; }
    if (car.y < pad) { car.y = pad; car.speed *= -0.5; }
    if (car.y > this.canvas.height - pad) { car.y = this.canvas.height - pad; car.speed *= -0.5; }
  }

  update() {
    if (!this.running) return;

    this.updateCar(this.player);

    // Update Bots
    for (let i = this.bots.length - 1; i >= 0; i--) {
      const b = this.bots[i];
      this.updateCar(b);

      const d = Math.hypot(this.player.x - b.x, this.player.y - b.y);
      if (d < 40) {
        if (this.sound) this.sound.bounce();
        this.player.speed *= -0.5;
        b.speed *= -0.5;
        this.player.hp -= 10;
        b.hp -= 10;
        this.shake = 8;
      }
    }

    // Crates Pickup
    const allCars = [this.player, ...this.bots];
    for (let i = this.crates.length - 1; i >= 0; i--) {
      const cr = this.crates[i];
      cr.rot += 0.02;
      for (const car of allCars) {
        if (Math.hypot(car.x - cr.x, car.y - cr.y) < 36) {
          if (car.isPlayer && this.sound) this.sound.favorite();
          car.weapon = cr.type;
          car.ammo = 3;
          this.crates.splice(i, 1);
          setTimeout(() => this.spawnCrate(), 2200);
          break;
        }
      }
    }

    // Missiles
    for (let i = this.missiles.length - 1; i >= 0; i--) {
      const m = this.missiles[i];
      m.x += m.vx;
      m.y += m.vy;
      m.life--;
      m.tail.unshift({ x: m.x, y: m.y });
      if (m.tail.length > 6) m.tail.pop();

      for (const car of allCars) {
        if (car !== m.owner && Math.hypot(car.x - m.x, car.y - m.y) < 30) {
          this.triggerExplosion(m.x, m.y);
          car.hp -= 45;

          if (m.owner === this.player) {
            this.score += 300;
            if (this.onScore) this.onScore(this.score);
          }

          if (car.hp <= 0) {
            this.killCar(car, m.owner);
          }

          this.missiles.splice(i, 1);
          break;
        }
      }

      if (m.life <= 0) this.missiles.splice(i, 1);
    }

    // Mines
    for (let i = this.mines.length - 1; i >= 0; i--) {
      const mn = this.mines[i];
      mn.pulse += 0.1;
      if (mn.armTimer > 0) {
        mn.armTimer--;
        continue;
      }

      for (const car of allCars) {
        if (Math.hypot(car.x - mn.x, car.y - mn.y) < 26) {
          this.triggerExplosion(mn.x, mn.y);
          car.hp -= 55;

          if (mn.owner === this.player) {
            this.score += 350;
            if (this.onScore) this.onScore(this.score);
          }

          if (car.hp <= 0) {
            this.killCar(car, mn.owner);
          }

          this.mines.splice(i, 1);
          break;
        }
      }
    }

    // Expanding Tire Smoke Puffs
    for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
      const sm = this.smokePuffs[i];
      sm.x += sm.vx;
      sm.y += sm.vy;
      sm.radius += 0.5;
      sm.life -= 0.035;
      if (sm.life <= 0) this.smokePuffs.splice(i, 1);
    }

    // Skidmarks
    for (let i = this.skidmarks.length - 1; i >= 0; i--) {
      const s = this.skidmarks[i];
      s.life -= 0.012;
      if (s.life <= 0) this.skidmarks.splice(i, 1);
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.035;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    if (this.shake > 0) this.shake *= 0.85;
  }

  killCar(car, killer) {
    this.triggerExplosion(car.x, car.y, car.primaryColor);

    if (car.isPlayer) {
      this.running = false;
      if (this.sound) this.sound.gameOver();
      setTimeout(() => {
        if (this.onGameOver) this.onGameOver(this.score);
      }, 500);
    } else {
      if (killer === this.player) {
        this.kills++;
        this.score += 1200;
        if (this.sound) this.sound.score();
        if (this.onScore) this.onScore(this.score);
      }
      const idx = this.bots.indexOf(car);
      if (idx !== -1) {
        this.bots.splice(idx, 1);
        setTimeout(() => {
          this.bots.push(this.createCar(
            Math.random() * (this.canvas.width - 240) + 120,
            Math.random() * (this.canvas.height - 200) + 100,
            ['#f43f5e', '#fbbf24', '#a855f7'][Math.floor(Math.random() * 3)],
            '#ffffff',
            false
          ));
        }, 1800);
      }
    }
  }

  // High-Fidelity Car Model with Metallic Gradients, Alloy Rims & Spoilers
  drawDetailedCar(car) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);

    // 1. Volumetric Headlights Cone (Real Lighting on Track)
    ctx.save();
    const lightGrad = ctx.createRadialGradient(24, 0, 8, 140, 0, 160);
    lightGrad.addColorStop(0, car.isPlayer ? 'rgba(0, 242, 254, 0.45)' : 'rgba(255, 235, 120, 0.35)');
    lightGrad.addColorStop(1, 'transparent');

    ctx.fillStyle = lightGrad;
    ctx.beginPath();
    ctx.moveTo(22, -10);
    ctx.lineTo(160, -45);
    ctx.lineTo(160, 45);
    ctx.lineTo(22, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 2. Drop Shadow under chassis
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.roundRect(-car.w / 2 - 2, -car.h / 2 - 2, car.w + 4, car.h + 6, 8);
    ctx.fill();

    // 3. 4 Rubber Tires with Alloy Rims
    const wheels = [
      { x: -car.w / 2 + 8, y: -car.h / 2 - 3 },
      { x: car.w / 2 - 12, y: -car.h / 2 - 3 },
      { x: -car.w / 2 + 8, y: car.h / 2 - 2 },
      { x: car.w / 2 - 12, y: car.h / 2 - 2 }
    ];

    wheels.forEach(w => {
      // Rubber tire
      ctx.fillStyle = '#111827';
      ctx.fillRect(w.x, w.y, 11, 5);
      // Silver alloy rim
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(w.x + 2, w.y + 1, 7, 3);
    });

    // 4. Main Chiseled Body Shell (Metallic Gradient)
    const bodyGrad = ctx.createLinearGradient(-car.w / 2, 0, car.w / 2, 0);
    bodyGrad.addColorStop(0, '#0f172a');
    bodyGrad.addColorStop(0.5, car.primaryColor);
    bodyGrad.addColorStop(1, car.accentColor);

    ctx.shadowColor = car.primaryColor;
    ctx.shadowBlur = car.isPlayer ? 18 : 10;
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.roundRect(-car.w / 2, -car.h / 2, car.w, car.h, 6);
    ctx.fill();

    // Dual Racing Stripes
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-car.w / 2, -3, car.w - 8, 2);
    ctx.fillRect(-car.w / 2, 1, car.w - 8, 2);

    // 5. Aerodynamic Tinted Windshield with Sun Glare
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.roundRect(-car.w / 2 + 10, -car.h / 2 + 4, 16, car.h - 8, 3);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-car.w / 2 + 12, -car.h / 2 + 6);
    ctx.lineTo(-car.w / 2 + 22, car.h / 2 - 6);
    ctx.stroke();

    // 6. Rear Racing Spoiler
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-car.w / 2 - 4, -car.h / 2 + 2, 4, car.h - 4);
    ctx.fillStyle = car.primaryColor;
    ctx.fillRect(-car.w / 2 - 6, -car.h / 2, 3, car.h);

    // 7. Roof Missile Launcher Pod
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-2, -5, 14, 10);
    // Red rocket tips
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(12, -2, 2.5, 0, Math.PI * 2);
    ctx.arc(12, 2, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // 8. Front Headlight Lenses
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(car.w / 2 - 2, -car.h / 2 + 2, 3, 4);
    ctx.fillRect(car.w / 2 - 2, car.h / 2 - 6, 3, 4);

    ctx.restore();

    // 9. Floating Overhead Health Gauge
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(car.x - 22, car.y - 28, 44, 6);
    ctx.fillStyle = car.hp > 35 ? car.primaryColor : '#ef4444';
    ctx.shadowColor = car.primaryColor;
    ctx.shadowBlur = 8;
    ctx.fillRect(car.x - 22, car.y - 28, (Math.max(0, car.hp) / 100) * 44, 6);
  }

  draw() {
    const { ctx, canvas } = this;
    ctx.save();

    if (this.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    // 1. Realistic Asphalt Circuit Ground Texture
    ctx.fillStyle = '#080a12';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Track Arena Inner Zone
    ctx.fillStyle = '#0d111d';
    ctx.fillRect(25, 25, canvas.width - 50, canvas.height - 50);

    // Rumble Strips (Red and White Racing Curbs)
    const curbW = 18;
    for (let x = 25; x < canvas.width - 25; x += curbW) {
      ctx.fillStyle = (Math.floor(x / curbW) % 2 === 0) ? '#f43f5e' : '#ffffff';
      ctx.fillRect(x, 25, curbW, 6);
      ctx.fillRect(x, canvas.height - 31, curbW, 6);
    }
    for (let y = 25; y < canvas.height - 25; y += curbW) {
      ctx.fillStyle = (Math.floor(y / curbW) % 2 === 0) ? '#f43f5e' : '#ffffff';
      ctx.fillRect(25, y, 6, curbW);
      ctx.fillRect(canvas.width - 31, y, 6, curbW);
    }

    // 2. Realistic Dark Rubber Skid Marks
    this.skidmarks.forEach(s => {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.fillStyle = `rgba(10, 14, 24, ${s.life * 0.75})`;
      ctx.fillRect(-6, -8, 12, 3);
      ctx.fillRect(-6, 5, 12, 3);
      ctx.restore();
    });

    // 3. Realistic Expanding Tire Smoke Puffs
    this.smokePuffs.forEach(sm => {
      ctx.save();
      ctx.globalAlpha = sm.life * 0.45;
      const smokeGrad = ctx.createRadialGradient(sm.x, sm.y, 0, sm.x, sm.y, sm.radius);
      smokeGrad.addColorStop(0, 'rgba(240, 248, 255, 0.7)');
      smokeGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = smokeGrad;
      ctx.beginPath();
      ctx.arc(sm.x, sm.y, sm.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 4. 3D Metallic Weapon Crates
    this.crates.forEach(c => {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);

      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      ctx.roundRect(-c.size / 2, -c.size / 2, c.size, c.size, 5);
      ctx.fill();

      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Crate Icon
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = c.type === 'rocket' ? '🚀' : c.type === 'mine' ? '💣' : '⚡';
      ctx.fillText(label, 0, 0);
      ctx.restore();
    });

    // 5. Landmines with Pulsating Light
    this.mines.forEach(m => {
      ctx.save();
      ctx.shadowColor = '#f43f5e';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#1e1122';
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(m.x, m.y, 4 + Math.sin(m.pulse) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 6. Guided Missiles with Smoke Trail
    this.missiles.forEach(m => {
      ctx.save();
      m.tail.forEach((t, idx) => {
        ctx.fillStyle = `rgba(255, 120, 50, ${(1 - idx / m.tail.length) * 0.5})`;
        ctx.beginPath();
        ctx.arc(t.x, t.y, 5 * (1 - idx * 0.12), 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.translate(m.x, m.y);
      ctx.rotate(m.angle);
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-8, -4);
      ctx.lineTo(-8, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });

    // 7. Draw All Cars (Realistic Metallic Bodies, Headlights & Windshields)
    this.bots.forEach(b => CharacterRenderer.drawRealisticCar(ctx, b.x, b.y, b.angle, b.primaryColor, false));
    CharacterRenderer.drawRealisticCar(ctx, this.player.x, this.player.y, this.player.angle, this.player.primaryColor, true);

    // 8. Explosion Particles
    this.particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 9. Modern Racing HUD
    ctx.fillStyle = '#ffffff';
    ctx.font = "bold 14px 'Space Grotesk', sans-serif";
    ctx.fillText(`EQUIPPED: ${this.player.weapon.toUpperCase()} [${this.player.ammo}]`, 45, 52);

    ctx.fillStyle = '#00f2fe';
    ctx.textAlign = 'right';
    ctx.fillText(`DERBY KILLS: ${this.kills} | SCORE: ${this.score}`, canvas.width - 45, 52);

    ctx.restore();
  }

  loop() {
    if (!this.running && this.smokePuffs.length === 0 && this.particles.length === 0) return;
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
