// Neon Flap - Cyber Thruster & Laser Gates
export class NeonFlap {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;

    this.running = false;
    this.animId = null;
    this.listenersAttached = false;

    this.bird = {
      x: 180,
      y: 270,
      radius: 16,
      vy: 0,
      gravity: 0.42,
      jump: -7.5
    };

    this.pipes = [];
    this.particles = [];
    this.score = 0;
    this.spawnTimer = 0;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
  }

  getControls() {
    return 'SPACE or CLICK to Fire Thruster | Navigate through neon laser pylons';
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
  }

  flap() {
    if (!this.running) return;
    this.bird.vy = this.bird.jump;
    if (this.sound) this.sound.jump();

    for (let i = 0; i < 8; i++) {
      this.particles.push({
        x: this.bird.x - 12,
        y: this.bird.y + (Math.random() - 0.5) * 8,
        vx: -Math.random() * 5 - 2,
        vy: (Math.random() - 0.5) * 3,
        color: '#00f2fe',
        life: 0.7
      });
    }
  }

  handleKeyDown(e) {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault();
      this.flap();
    }
  }

  handlePointerDown(e) {
    e.preventDefault();
    this.flap();
  }

  start() {
    if (this.animId) cancelAnimationFrame(this.animId);
    this.attachListeners();

    this.running = true;
    this.score = 0;
    this.bird.y = this.canvas.height / 2;
    this.bird.vy = 0;
    this.pipes = [];
    this.particles = [];
    this.spawnTimer = 40;

    if (this.onScore) this.onScore(0);
    this.loop();
  }

  spawnPipe() {
    const gap = 160;
    const topHeight = Math.random() * (this.canvas.height - gap - 120) + 60;
    this.pipes.push({
      x: this.canvas.width + 40,
      w: 48,
      topH: topHeight,
      bottomY: topHeight + gap,
      passed: false
    });
  }

  update() {
    if (!this.running) return;

    this.bird.vy += this.bird.gravity;
    this.bird.y += this.bird.vy;

    // Boundary check
    if (this.bird.y - this.bird.radius < 0 || this.bird.y + this.bird.radius > this.canvas.height) {
      this.crash();
      return;
    }

    // Spawn pipes
    this.spawnTimer--;
    if (this.spawnTimer <= 0) {
      this.spawnPipe();
      this.spawnTimer = 95;
    }

    // Update pipes
    for (let i = this.pipes.length - 1; i >= 0; i--) {
      const p = this.pipes[i];
      p.x -= 3.5;

      // Score check
      if (!p.passed && p.x + p.w < this.bird.x) {
        p.passed = true;
        this.score += 1;
        if (this.sound) this.sound.score();
        if (this.onScore) this.onScore(this.score);
      }

      // Collision check
      if (
        this.bird.x + this.bird.radius > p.x &&
        this.bird.x - this.bird.radius < p.x + p.w
      ) {
        if (
          this.bird.y - this.bird.radius < p.topH ||
          this.bird.y + this.bird.radius > p.bottomY
        ) {
          this.crash();
          return;
        }
      }

      if (p.x + p.w < -60) {
        this.pipes.splice(i, 1);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const part = this.particles[i];
      part.x += part.vx;
      part.y += part.vy;
      part.life -= 0.035;
      if (part.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  crash() {
    this.running = false;
    if (this.sound) this.sound.explosion();

    for (let p = 0; p < 35; p++) {
      const a = Math.random() * Math.PI * 2;
      const s = Math.random() * 8 + 2;
      this.particles.push({
        x: this.bird.x,
        y: this.bird.y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        color: ['#00f2fe', '#f43f5e', '#ffffff'][Math.floor(Math.random() * 3)],
        life: 1
      });
    }

    setTimeout(() => {
      if (this.onGameOver) this.onGameOver(this.score);
    }, 500);
  }

  draw() {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#060710';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Laser Pipes
    this.pipes.forEach(p => {
      ctx.save();
      ctx.shadowColor = '#f43f5e';
      ctx.shadowBlur = 15;
      ctx.fillStyle = '#1e1122';
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2.5;

      // Top pipe
      ctx.fillRect(p.x, 0, p.w, p.topH);
      ctx.strokeRect(p.x, 0, p.w, p.topH);

      // Bottom pipe
      ctx.fillRect(p.x, p.bottomY, p.w, canvas.height - p.bottomY);
      ctx.strokeRect(p.x, p.bottomY, p.w, canvas.height - p.bottomY);

      // Laser emitters
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(p.x - 4, p.topH - 8, p.w + 8, 8);
      ctx.fillRect(p.x - 4, p.bottomY, p.w + 8, 8);
      ctx.restore();
    });

    // Draw Bird
    if (this.running) {
      ctx.save();
      ctx.translate(this.bird.x, this.bird.y);
      const angle = Math.min(Math.PI / 4, Math.max(-Math.PI / 4, this.bird.vy * 0.08));
      ctx.rotate(angle);

      ctx.shadowColor = '#00f2fe';
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#00f2fe';
      ctx.beginPath();
      ctx.arc(0, 0, this.bird.radius, 0, Math.PI * 2);
      ctx.fill();

      // Cyber eye
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(6, -3, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#07090e';
      ctx.beginPath();
      ctx.arc(8, -3, 2.5, 0, Math.PI * 2);
      ctx.fill();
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
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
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
