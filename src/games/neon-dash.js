// Neon Dash - Parallax Cyberpunk Runner with Hovercycle & Detailed Hazards
export class NeonDash {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;

    this.running = false;
    this.animId = null;
    this.listenersAttached = false;

    this.player = {
      x: 120,
      y: 0,
      w: 48,
      h: 36,
      vy: 0,
      gravity: 0.88,
      jumpForce: -14.8,
      grounded: true,
      rotation: 0
    };

    this.groundY = 440;
    this.speed = 6.8;
    this.score = 0;
    this.obstacles = [];
    this.particles = [];
    this.trail = [];
    this.buildings = [];
    this.spawnTimer = 0;
    this.shake = 0;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
  }

  getControls() {
    return 'SPACE or CLICK to Jump | Leap over metallic chrome hazards';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.resize();
    this.initSkyline();
    this.attachListeners();
  }

  attachListeners() {
    if (this.listenersAttached) return;
    window.addEventListener('keydown', this.handleKeyDown);
    if (this.canvas) {
      this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    }
    this.listenersAttached = true;
  }

  detachListeners() {
    if (!this.listenersAttached) return;
    window.removeEventListener('keydown', this.handleKeyDown);
    if (this.canvas) {
      this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    }
    this.listenersAttached = false;
  }

  resize() {
    if (!this.canvas) return;
    this.canvas.width = 960;
    this.canvas.height = 540;
    this.groundY = 440;
    this.player.y = this.groundY - this.player.h;
  }

  initSkyline() {
    this.buildings = [];
    for (let x = 0; x < 1200; x += 75) {
      this.buildings.push({
        x,
        w: 65 + Math.random() * 20,
        h: 120 + Math.random() * 180,
        color: ['#0f172a', '#1e1b4b', '#172554'][Math.floor(Math.random() * 3)],
        windows: Math.random() < 0.7
      });
    }
  }

  start() {
    if (this.animId) cancelAnimationFrame(this.animId);
    this.attachListeners();

    this.running = true;
    this.score = 0;
    this.speed = 6.8;
    this.obstacles = [];
    this.particles = [];
    this.trail = [];
    this.player.vy = 0;
    this.player.y = this.groundY - this.player.h;
    this.player.rotation = 0;
    this.player.grounded = true;
    this.spawnTimer = 60;
    this.shake = 0;

    if (this.onScore) this.onScore(0);
    this.loop();
  }

  jump() {
    if (!this.running) return;
    if (this.player.grounded) {
      this.player.vy = this.player.jumpForce;
      this.player.grounded = false;
      if (this.sound) this.sound.jump();

      for (let i = 0; i < 15; i++) {
        this.particles.push({
          x: this.player.x + 10,
          y: this.groundY,
          vx: (Math.random() - 0.5) * 6,
          vy: -Math.random() * 4 - 1,
          color: '#00f2fe',
          life: 0.8
        });
      }
    }
  }

  handleKeyDown(e) {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault();
      this.jump();
    }
  }

  handlePointerDown(e) {
    e.preventDefault();
    this.jump();
  }

  spawnObstacle() {
    const types = ['spike', 'double_spike', 'laser_barrier'];
    const type = types[Math.floor(Math.random() * types.length)];

    if (type === 'spike') {
      this.obstacles.push({
        type: 'spike',
        x: this.canvas.width + 40,
        y: this.groundY,
        w: 36,
        h: 44,
        color: '#f43f5e'
      });
    } else if (type === 'double_spike') {
      this.obstacles.push({
        type: 'double_spike',
        x: this.canvas.width + 40,
        y: this.groundY,
        w: 72,
        h: 44,
        color: '#f43f5e'
      });
    } else {
      this.obstacles.push({
        type: 'laser_barrier',
        x: this.canvas.width + 40,
        y: this.groundY - 80,
        w: 30,
        h: 46,
        color: '#fbbf24'
      });
    }
  }

  triggerExplosion(x, y) {
    this.shake = 20;
    if (this.sound) this.sound.explosion();
    for (let i = 0; i < 45; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = Math.random() * 10 + 2;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        size: Math.random() * 6 + 2,
        color: ['#00f2fe', '#f43f5e', '#ffffff', '#fbbf24'][Math.floor(Math.random() * 4)],
        life: 1
      });
    }
  }

  update() {
    if (!this.running) return;

    this.speed += 0.0016;
    this.score += 1;
    if (this.score % 10 === 0 && this.onScore) {
      this.onScore(Math.floor(this.score / 5));
    }

    // Parallax background skyline scroll
    this.buildings.forEach(b => {
      b.x -= this.speed * 0.22;
      if (b.x + b.w < -50) {
        b.x = this.canvas.width + 50;
      }
    });

    // Player Physics
    this.player.vy += this.player.gravity;
    this.player.y += this.player.vy;

    if (!this.player.grounded) {
      this.player.rotation += 0.12;
    } else {
      this.player.rotation = 0;
    }

    if (this.player.y >= this.groundY - this.player.h) {
      this.player.y = this.groundY - this.player.h;
      this.player.vy = 0;
      this.player.grounded = true;
    }

    // Trail
    this.trail.unshift({
      x: this.player.x,
      y: this.player.y,
      rotation: this.player.rotation,
      alpha: 0.5
    });
    if (this.trail.length > 8) this.trail.pop();

    // Spawning
    this.spawnTimer--;
    if (this.spawnTimer <= 0) {
      this.spawnObstacle();
      const minInterval = Math.max(45, 95 - Math.floor(this.score / 80));
      this.spawnTimer = minInterval + Math.floor(Math.random() * 30);
    }

    // Update Obstacles
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.x -= this.speed;

      const px = this.player.x + 8;
      const py = this.player.y + 6;
      const pw = this.player.w - 16;
      const ph = this.player.h - 12;

      let hit = false;
      if (obs.type === 'spike' || obs.type === 'double_spike') {
        if (
          px + pw > obs.x + 6 &&
          px < obs.x + obs.w - 6 &&
          py + ph > obs.y - obs.h + 6
        ) {
          hit = true;
        }
      } else if (obs.type === 'laser_barrier') {
        if (
          px + pw > obs.x + 4 &&
          px < obs.x + obs.w - 4 &&
          py < obs.y + obs.h - 4 &&
          py + ph > obs.y + 4
        ) {
          hit = true;
        }
      }

      if (hit) {
        this.running = false;
        this.triggerExplosion(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2);
        const finalScore = Math.floor(this.score / 5);
        setTimeout(() => {
          if (this.onGameOver) this.onGameOver(finalScore);
        }, 500);
        return;
      }

      if (obs.x + obs.w < -60) {
        this.obstacles.splice(i, 1);
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.028;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    if (this.shake > 0) this.shake *= 0.88;
  }

  draw() {
    const { ctx, canvas } = this;
    ctx.save();

    if (this.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    // 1. Deep Parallax Night Gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    bgGrad.addColorStop(0, '#03050c');
    bgGrad.addColorStop(0.65, '#0b0f1e');
    bgGrad.addColorStop(1, '#1b1236');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Distant Neon Skyline
    this.buildings.forEach(b => {
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, this.groundY - b.h, b.w, b.h);

      // Illuminated Window Dots
      if (b.windows) {
        ctx.fillStyle = 'rgba(0, 242, 254, 0.4)';
        for (let wy = this.groundY - b.h + 15; wy < this.groundY - 20; wy += 22) {
          ctx.fillRect(b.x + 12, wy, 6, 8);
          ctx.fillRect(b.x + b.w - 18, wy, 6, 8);
        }
      }
    });

    // 2. High-Tech Grid Horizon
    ctx.strokeStyle = 'rgba(0, 242, 254, 0.06)';
    ctx.lineWidth = 1;
    const offset = (this.score * this.speed * 0.4) % 40;
    for (let x = -offset; x < canvas.width; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }

    // Ground Platform
    ctx.fillStyle = '#0a0d18';
    ctx.fillRect(0, this.groundY, canvas.width, canvas.height - this.groundY);

    // Glowing Laser Floor Strip
    ctx.shadowColor = '#00f2fe';
    ctx.shadowBlur = 18;
    ctx.strokeStyle = '#00f2fe';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, this.groundY);
    ctx.lineTo(canvas.width, this.groundY);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // 3. Detailed Metallic Obstacles
    this.obstacles.forEach(obs => {
      ctx.save();
      ctx.shadowColor = obs.color;
      ctx.shadowBlur = 14;

      if (obs.type === 'spike') {
        ctx.fillStyle = obs.color;
        ctx.beginPath();
        ctx.moveTo(obs.x, obs.y);
        ctx.lineTo(obs.x + obs.w / 2, obs.y - obs.h);
        ctx.lineTo(obs.x + obs.w, obs.y);
        ctx.closePath();
        ctx.fill();

        // Chrome Center Bevel
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (obs.type === 'double_spike') {
        const half = obs.w / 2;
        ctx.fillStyle = obs.color;
        ctx.beginPath();
        ctx.moveTo(obs.x, obs.y);
        ctx.lineTo(obs.x + half / 2, obs.y - obs.h);
        ctx.lineTo(obs.x + half, obs.y);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(obs.x + half, obs.y);
        ctx.lineTo(obs.x + half + half / 2, obs.y - obs.h);
        ctx.lineTo(obs.x + obs.w, obs.y);
        ctx.closePath();
        ctx.fill();
      } else if (obs.type === 'laser_barrier') {
        ctx.fillStyle = obs.color;
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
      }
      ctx.restore();
    });

    // 4. Detailed Cyber Hovercycle Vehicle (Replacing Plain Box)
    if (this.running) {
      ctx.save();
      ctx.translate(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2);
      ctx.rotate(this.player.rotation);

      // Floor Shadow
      ctx.shadowColor = '#00f2fe';
      ctx.shadowBlur = 20;

      // Aerodynamic Cyber Chassis
      ctx.fillStyle = '#00f2fe';
      ctx.beginPath();
      ctx.roundRect(-this.player.w / 2, -this.player.h / 2, this.player.w, this.player.h, 8);
      ctx.fill();

      // Cockpit Windshield Visor
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.roundRect(0, -this.player.h / 2 + 6, this.player.w / 2 - 4, this.player.h - 12, 4);
      ctx.fill();

      // Glowing Cyan Cyber Eye / Core
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(6, 0, 5, 0, Math.PI * 2);
      ctx.fill();

      // Plasma Thruster Flame (Rear)
      ctx.fillStyle = '#f97316';
      ctx.shadowColor = '#f97316';
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.moveTo(-this.player.w / 2, -6);
      ctx.lineTo(-this.player.w / 2 - (12 + Math.random() * 8), 0);
      ctx.lineTo(-this.player.w / 2, 6);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    // 5. Particles
    this.particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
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
