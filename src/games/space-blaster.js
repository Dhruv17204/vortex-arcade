// Space Blaster - Cosmic Dreadnought Assault with 30 Levels
export class SpaceBlaster {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;

    this.running = false;
    this.animId = null;
    this.listenersAttached = false;

    this.score = 0;
    this.currentLevel = 1;
    this.shields = 100;
    this.empBombs = 2;

    // Player Starfighter
    this.player = {
      x: 480,
      y: 450,
      vx: 0,
      vy: 0,
      w: 38,
      h: 46
    };

    this.lasers = [];
    this.enemies = [];
    this.particles = [];
    this.stars = [];
    this.keys = {};

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
  }

  getControls() {
    return 'W/A/S/D / Arrows: Maneuver Starfighter | Space: Twin Plasma Cannons | E / B: Deploy EMP Bomb';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.attachListeners();
    this.initStars();
  }

  setLevel(levelNum, profile) {
    this.currentLevel = levelNum;
    this.shields = 100;
    this.empBombs = 2;
  }

  initStars() {
    this.stars = [];
    for (let i = 0; i < 90; i++) {
      this.stars.push({
        x: Math.random() * 960,
        y: Math.random() * 540,
        speed: 1 + Math.random() * 2.5,
        r: Math.random() * 1.5
      });
    }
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

  handleKeyDown(e) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space', 'KeyE', 'KeyB'].includes(e.code)) {
      e.preventDefault();
      this.keys[e.code] = true;

      if ((e.code === 'KeyE' || e.code === 'KeyB') && this.empBombs > 0 && this.running) {
        this.detonateEmp();
      }
    }
  }

  handleKeyUp(e) {
    this.keys[e.code] = false;
  }

  detonateEmp() {
    this.empBombs--;
    if (this.sound) this.sound.explosion();
    this.enemies.forEach(en => {
      this.score += 200;
      this.createExplosion(en.x, en.y, '#38bdf8');
    });
    this.enemies = [];
    if (this.onScore) this.onScore(this.score);
  }

  start() {
    this.running = true;
    this.loop();
  }

  restart() {
    this.score = 0;
    this.shields = 100;
    this.empBombs = 2;
    this.player.x = 480;
    this.player.y = 450;
    this.lasers = [];
    this.enemies = [];
    this.particles = [];
    this.attachListeners();
    this.running = true;
  }

  update() {
    if (!this.running) return;

    // Movement
    const speed = 6;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) this.player.x -= speed;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) this.player.x += speed;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) this.player.y -= speed;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) this.player.y += speed;

    this.player.x = Math.max(40, Math.min(920, this.player.x));
    this.player.y = Math.max(40, Math.min(500, this.player.y));

    // Shooting
    if (this.keys['Space'] && (this.laserTimer || 0) <= 0) {
      this.lasers.push({ x: this.player.x - 12, y: this.player.y - 18, vy: -14 });
      this.lasers.push({ x: this.player.x + 12, y: this.player.y - 18, vy: -14 });
      if (this.sound) this.sound.shoot();
      this.laserTimer = 9;
    }
    if ((this.laserTimer || 0) > 0) this.laserTimer--;

    // Update Lasers
    for (let i = this.lasers.length - 1; i >= 0; i--) {
      const l = this.lasers[i];
      l.y += l.vy;
      if (l.y < -20) this.lasers.splice(i, 1);
    }

    // Spawn Alien Dreadnoughts & Drones
    if (this.enemies.length < 8 && Math.random() < 0.04 + this.currentLevel * 0.005) {
      this.enemies.push({
        x: 80 + Math.random() * 800,
        y: -40,
        vx: (Math.random() - 0.5) * 2,
        vy: 2 + Math.random() * 2 + this.currentLevel * 0.1,
        hp: 30 + this.currentLevel * 10,
        maxHp: 30 + this.currentLevel * 10,
        w: 42,
        h: 42
      });
    }

    // Update Enemies & Laser Collisions
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const en = this.enemies[i];
      en.x += en.vx;
      en.y += en.vy;

      // Laser collision
      for (let j = this.lasers.length - 1; j >= 0; j--) {
        const l = this.lasers[j];
        if (Math.abs(l.x - en.x) < en.w / 2 && Math.abs(l.y - en.y) < en.h / 2) {
          en.hp -= 20;
          this.lasers.splice(j, 1);
          if (this.sound) this.sound.impact();

          if (en.hp <= 0) {
            this.createExplosion(en.x, en.y, '#e05252');
            this.enemies.splice(i, 1);
            this.score += 250;
            if (this.onScore) this.onScore(this.score);
            break;
          }
        }
      }

      // Player collision
      if (Math.abs(en.x - this.player.x) < 32 && Math.abs(en.y - this.player.y) < 32) {
        this.shields -= 30;
        this.createExplosion(en.x, en.y, '#f59e0b');
        this.enemies.splice(i, 1);
        if (this.sound) this.sound.explosion();

        if (this.shields <= 0) {
          this.shields = 0;
          this.running = false;
          if (this.onGameOver) this.onGameOver(this.score);
          return;
        }
      }

      // Remove off bottom
      if (en.y > 580) this.enemies.splice(i, 1);
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= 0.03;
      if (p.alpha <= 0) this.particles.splice(i, 1);
    }
  }

  createExplosion(x, y, color) {
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2 + Math.random() * 4;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color,
        alpha: 1.0,
        r: 3 + Math.random() * 4
      });
    }
  }

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    // Cosmic void
    ctx.fillStyle = '#05070d';
    ctx.fillRect(0, 0, w, h);

    // Starfield parallax
    ctx.fillStyle = '#ffffff';
    this.stars.forEach(st => {
      st.y = (st.y + st.speed) % h;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Particles
    this.particles.forEach(p => {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1.0;
    });

    // Lasers (Twin Cyan Plasma)
    ctx.fillStyle = '#78b8ff';
    this.lasers.forEach(l => {
      ctx.fillRect(l.x - 2, l.y - 12, 4, 16);
    });

    // Alien Drones / Dreadnoughts
    this.enemies.forEach(en => {
      ctx.save();
      ctx.translate(en.x, en.y);
      ctx.fillStyle = '#e05252';
      ctx.beginPath();
      ctx.moveTo(0, 18);
      ctx.lineTo(20, -16);
      ctx.lineTo(0, -8);
      ctx.lineTo(-20, -16);
      ctx.closePath();
      ctx.fill();

      // HP bar
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-16, -26, 32, 4);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-16, -26, 32 * (en.hp / en.maxHp), 4);
      ctx.restore();
    });

    // Player Starfighter
    ctx.save();
    ctx.translate(this.player.x, this.player.y);

    // Delta wing fuselage
    ctx.fillStyle = '#d6a85f';
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(18, 16);
    ctx.lineTo(0, 8);
    ctx.lineTo(-18, 16);
    ctx.closePath();
    ctx.fill();

    // Cockpit canopy
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(0, -4, 4, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Engine thruster glow
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, 14, 5 + Math.random() * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // HUD (Shields, EMPs, Score)
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel} / 30: SPACE BLASTER`, 24, 34);

    // Shield Bar
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(24, 46, 180, 10);
    ctx.fillStyle = this.shields > 40 ? '#10b981' : '#e05252';
    ctx.fillRect(24, 46, 180 * (this.shields / 100), 10);

    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillStyle = '#d6a85f';
    ctx.fillText(`EMP WARHEADS: ${'⚡ '.repeat(this.empBombs)} [E]`, 24, 76);
  }

  loop() {
    if (!this.running) return;
    this.update();
    this.draw();
    this.animId = requestAnimationFrame(() => this.loop());
  }

  destroy() {
    this.running = false;
    if (this.animId) cancelAnimationFrame(this.animId);
    this.detachListeners();
  }
}
