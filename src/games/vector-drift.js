// Vector Drift - Classic Vector Asteroids Space Combat
export class VectorDrift {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;

    this.running = false;
    this.animId = null;
    this.listenersAttached = false;

    this.ship = {
      x: 480,
      y: 270,
      r: 16,
      angle: -Math.PI / 2,
      rotSpeed: 0.08,
      vx: 0,
      vy: 0,
      thrust: 0.22,
      friction: 0.985
    };

    this.keys = {};
    this.bullets = [];
    this.asteroids = [];
    this.particles = [];
    this.score = 0;
    this.shake = 0;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
  }

  getControls() {
    return 'W / UP to Thrust | A & D / ARROWS to Steer | SPACEBAR to Fire Vector Blaster';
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
    this.keys[e.code] = true;
    if (e.code === 'Space') {
      e.preventDefault();
      this.shoot();
    }
  }

  handleKeyUp(e) {
    this.keys[e.code] = false;
  }

  shoot() {
    if (!this.running) return;
    if (this.sound) this.sound.laser();
    const bx = this.ship.x + Math.cos(this.ship.angle) * 18;
    const by = this.ship.y + Math.sin(this.ship.angle) * 18;
    this.bullets.push({
      x: bx,
      y: by,
      vx: Math.cos(this.ship.angle) * 10 + this.ship.vx * 0.5,
      vy: Math.sin(this.ship.angle) * 10 + this.ship.vy * 0.5,
      life: 50
    });
  }

  start() {
    if (this.animId) cancelAnimationFrame(this.animId);
    this.attachListeners();

    this.running = true;
    this.score = 0;
    this.keys = {};
    this.bullets = [];
    this.particles = [];
    this.asteroids = [];
    this.shake = 0;

    this.ship.x = this.canvas.width / 2;
    this.ship.y = this.canvas.height / 2;
    this.ship.vx = 0;
    this.ship.vy = 0;
    this.ship.angle = -Math.PI / 2;

    for (let i = 0; i < 5; i++) {
      this.spawnAsteroid(3); // size 3 = large
    }

    if (this.onScore) this.onScore(0);
    this.loop();
  }

  spawnAsteroid(tier, spawnX, spawnY) {
    let x = spawnX;
    let y = spawnY;

    if (x === undefined) {
      do {
        x = Math.random() * this.canvas.width;
        y = Math.random() * this.canvas.height;
      } while (Math.hypot(x - this.ship.x, y - this.ship.y) < 180);
    }

    const radius = tier === 3 ? 42 : tier === 2 ? 24 : 14;
    const vertices = 8 + Math.floor(Math.random() * 4);
    const offsets = [];
    for (let i = 0; i < vertices; i++) {
      offsets.push(0.8 + Math.random() * 0.4);
    }

    const angle = Math.random() * Math.PI * 2;
    const speed = (4 - tier) * 0.8 + Math.random() * 0.8;

    this.asteroids.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius,
      tier,
      vertices,
      offsets,
      rotation: 0,
      rotSpeed: (Math.random() - 0.5) * 0.03
    });
  }

  update() {
    if (!this.running) return;

    // Steering
    if (this.keys['ArrowLeft'] || this.keys['KeyA']) {
      this.ship.angle -= this.ship.rotSpeed;
    }
    if (this.keys['ArrowRight'] || this.keys['KeyD']) {
      this.ship.angle += this.ship.rotSpeed;
    }

    // Thrust
    if (this.keys['ArrowUp'] || this.keys['KeyW']) {
      this.ship.vx += Math.cos(this.ship.angle) * this.ship.thrust;
      this.ship.vy += Math.sin(this.ship.angle) * this.ship.thrust;

      // Exhaust particle
      this.particles.push({
        x: this.ship.x - Math.cos(this.ship.angle) * 14,
        y: this.ship.y - Math.sin(this.ship.angle) * 14,
        vx: -Math.cos(this.ship.angle) * 3 + (Math.random() - 0.5) * 2,
        vy: -Math.sin(this.ship.angle) * 3 + (Math.random() - 0.5) * 2,
        color: '#00f2fe',
        life: 0.5
      });
    }

    // Apply friction & move ship
    this.ship.vx *= this.ship.friction;
    this.ship.vy *= this.ship.friction;
    this.ship.x += this.ship.vx;
    this.ship.y += this.ship.vy;

    // Screen wrapping ship
    if (this.ship.x < 0) this.ship.x = this.canvas.width;
    else if (this.ship.x > this.canvas.width) this.ship.x = 0;
    if (this.ship.y < 0) this.ship.y = this.canvas.height;
    else if (this.ship.y > this.canvas.height) this.ship.y = 0;

    // Update Bullets
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.x += b.vx;
      b.y += b.vy;
      b.life--;

      if (b.x < 0) b.x = this.canvas.width;
      else if (b.x > this.canvas.width) b.x = 0;
      if (b.y < 0) b.y = this.canvas.height;
      else if (b.y > this.canvas.height) b.y = 0;

      if (b.life <= 0) {
        this.bullets.splice(i, 1);
      }
    }

    // Update Asteroids
    for (let i = this.asteroids.length - 1; i >= 0; i--) {
      const ast = this.asteroids[i];
      ast.x += ast.vx;
      ast.y += ast.vy;
      ast.rotation += ast.rotSpeed;

      if (ast.x < -ast.radius) ast.x = this.canvas.width + ast.radius;
      else if (ast.x > this.canvas.width + ast.radius) ast.x = -ast.radius;
      if (ast.y < -ast.radius) ast.y = this.canvas.height + ast.radius;
      else if (ast.y > this.canvas.height + ast.radius) ast.y = -ast.radius;

      // Check collision with ship
      const distShip = Math.hypot(ast.x - this.ship.x, ast.y - this.ship.y);
      if (distShip < ast.radius + this.ship.r - 4) {
        this.running = false;
        this.shake = 18;
        if (this.sound) this.sound.explosion();

        for (let p = 0; p < 40; p++) {
          const a = Math.random() * Math.PI * 2;
          const s = Math.random() * 8 + 2;
          this.particles.push({
            x: this.ship.x,
            y: this.ship.y,
            vx: Math.cos(a) * s,
            vy: Math.sin(a) * s,
            color: '#00f2fe',
            life: 1
          });
        }

        setTimeout(() => {
          if (this.onGameOver) this.onGameOver(this.score);
        }, 500);
        return;
      }

      // Check collision with bullets
      for (let j = this.bullets.length - 1; j >= 0; j--) {
        const b = this.bullets[j];
        if (Math.hypot(ast.x - b.x, ast.y - b.y) < ast.radius) {
          this.bullets.splice(j, 1);
          if (this.sound) this.sound.bounce();

          this.score += ast.tier * 50;
          if (this.onScore) this.onScore(this.score);

          // Split asteroid
          if (ast.tier > 1) {
            this.spawnAsteroid(ast.tier - 1, ast.x, ast.y);
            this.spawnAsteroid(ast.tier - 1, ast.x, ast.y);
          }

          // Particles
          for (let p = 0; p < 12; p++) {
            const a = Math.random() * Math.PI * 2;
            const s = Math.random() * 6 + 1.5;
            this.particles.push({
              x: ast.x,
              y: ast.y,
              vx: Math.cos(a) * s,
              vy: Math.sin(a) * s,
              color: '#38bdf8',
              life: 0.8
            });
          }

          this.asteroids.splice(i, 1);
          break;
        }
      }
    }

    // Respawn wave if all asteroids destroyed
    if (this.asteroids.length === 0) {
      this.score += 500;
      if (this.onScore) this.onScore(this.score);
      for (let i = 0; i < 6; i++) {
        this.spawnAsteroid(3);
      }
    }

    // Update Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.035;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    if (this.shake > 0) this.shake *= 0.88;
  }

  draw() {
    const { ctx, canvas } = this;
    ctx.save();

    if (this.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    ctx.fillStyle = '#05070d';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Vector Asteroids
    this.asteroids.forEach(ast => {
      ctx.save();
      ctx.translate(ast.x, ast.y);
      ctx.rotate(ast.rotation);

      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 10;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();

      for (let i = 0; i < ast.vertices; i++) {
        const theta = (i / ast.vertices) * Math.PI * 2;
        const rad = ast.radius * ast.offsets[i];
        const px = Math.cos(theta) * rad;
        const py = Math.sin(theta) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    });

    // Draw Vector Bullets
    this.bullets.forEach(b => {
      ctx.save();
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Draw Vector Ship
    if (this.running) {
      ctx.save();
      ctx.translate(this.ship.x, this.ship.y);
      ctx.rotate(this.ship.angle);

      ctx.shadowColor = '#00f2fe';
      ctx.shadowBlur = 16;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;

      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-14, -12);
      ctx.lineTo(-8, 0);
      ctx.lineTo(-14, 12);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    // Draw Particles
    this.particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    ctx.restore();
  }

  loop() {
    if (!this.running && this.particles.length === 0) return;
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
