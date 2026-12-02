// Chroma Snake - Fluid Hyper Glow Snake
export class ChromaSnake {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;

    this.running = false;
    this.animId = null;
    this.listenersAttached = false;

    this.head = { x: 480, y: 270, angle: 0 };
    this.trail = [];
    this.length = 25;
    this.baseSpeed = 4;
    this.speed = 4;
    this.turnSpeed = 0.08;

    this.keys = {};
    this.food = [];
    this.particles = [];
    this.score = 0;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
  }

  getControls() {
    return 'ARROWS / A & D to Steer | SPACEBAR for Hyper Turbo Boost';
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
      this.speed = this.baseSpeed * 1.6;
    }
  }

  handleKeyUp(e) {
    this.keys[e.code] = false;
    if (e.code === 'Space') {
      this.speed = this.baseSpeed;
    }
  }

  start() {
    if (this.animId) cancelAnimationFrame(this.animId);
    this.attachListeners();

    this.running = true;
    this.score = 0;
    this.length = 25;
    this.speed = this.baseSpeed;
    this.head = { x: this.canvas.width / 2, y: this.canvas.height / 2, angle: 0 };
    this.trail = [];
    this.particles = [];
    this.food = [];
    this.keys = {};

    for (let i = 0; i < 4; i++) {
      this.spawnFood();
    }

    if (this.onScore) this.onScore(0);
    this.loop();
  }

  spawnFood() {
    const isSpecial = Math.random() < 0.25;
    this.food.push({
      x: Math.random() * (this.canvas.width - 120) + 60,
      y: Math.random() * (this.canvas.height - 120) + 60,
      radius: isSpecial ? 9 : 6,
      color: isSpecial ? '#f59e0b' : '#00f2fe',
      val: isSpecial ? 30 : 10,
      pulse: 0
    });
  }

  update() {
    if (!this.running) return;

    if (this.keys['ArrowLeft'] || this.keys['KeyA']) {
      this.head.angle -= this.turnSpeed;
    }
    if (this.keys['ArrowRight'] || this.keys['KeyD']) {
      this.head.angle += this.turnSpeed;
    }

    this.head.x += Math.cos(this.head.angle) * this.speed;
    this.head.y += Math.sin(this.head.angle) * this.speed;

    this.trail.unshift({ x: this.head.x, y: this.head.y });
    const targetLength = this.length * 3;
    if (this.trail.length > targetLength) {
      this.trail.pop();
    }

    if (
      this.head.x < 15 ||
      this.head.x > this.canvas.width - 15 ||
      this.head.y < 15 ||
      this.head.y > this.canvas.height - 15
    ) {
      this.crash();
      return;
    }

    for (let i = 40; i < this.trail.length; i += 3) {
      const seg = this.trail[i];
      const dist = Math.hypot(this.head.x - seg.x, this.head.y - seg.y);
      if (dist < 12) {
        this.crash();
        return;
      }
    }

    for (let i = this.food.length - 1; i >= 0; i--) {
      const f = this.food[i];
      f.pulse += 0.08;
      const d = Math.hypot(this.head.x - f.x, this.head.y - f.y);
      if (d < 16 + f.radius) {
        if (this.sound) this.sound.score();
        this.score += f.val;
        this.length += f.val === 30 ? 6 : 3;
        if (this.onScore) this.onScore(this.score);

        for (let p = 0; p < 18; p++) {
          const a = Math.random() * Math.PI * 2;
          const spd = Math.random() * 6 + 2;
          this.particles.push({
            x: f.x,
            y: f.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            color: f.color,
            life: 1
          });
        }

        this.food.splice(i, 1);
        this.spawnFood();
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.035;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  crash() {
    this.running = false;
    if (this.sound) this.sound.explosion();
    for (let p = 0; p < 45; p++) {
      const a = Math.random() * Math.PI * 2;
      const spd = Math.random() * 8 + 2;
      this.particles.push({
        x: this.head.x,
        y: this.head.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color: ['#00f2fe', '#9d4edd', '#f43f5e', '#fff'][Math.floor(Math.random() * 4)],
        life: 1
      });
    }

    setTimeout(() => {
      if (this.onGameOver) this.onGameOver(this.score);
    }, 600);
  }

  draw() {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#06070e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#00f2fe';
    ctx.shadowColor = '#00f2fe';
    ctx.shadowBlur = 12;
    ctx.lineWidth = 3;
    ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);
    ctx.shadowBlur = 0;

    this.food.forEach(f => {
      ctx.save();
      const currentRadius = f.radius + Math.sin(f.pulse) * 2;
      ctx.shadowColor = f.color;
      ctx.shadowBlur = 15;
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(f.x, f.y, currentRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    if (this.trail.length > 0) {
      for (let i = this.trail.length - 1; i >= 0; i -= 2) {
        const seg = this.trail[i];
        const ratio = 1 - (i / this.trail.length);
        const radius = Math.max(3, 10 * ratio);

        ctx.save();
        ctx.fillStyle = `hsl(${180 + ratio * 90}, 100%, 55%)`;
        ctx.shadowColor = '#00f2fe';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(seg.x, seg.y, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    if (this.running) {
      ctx.save();
      ctx.translate(this.head.x, this.head.y);
      ctx.rotate(this.head.angle);
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#00f2fe';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#00f2fe';
      ctx.beginPath();
      ctx.arc(5, -4, 3, 0, Math.PI * 2);
      ctx.arc(5, 4, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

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
