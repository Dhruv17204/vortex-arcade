// Hyper Breaker - Cyberpunk Brick Breaker
export class HyperBreaker {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;

    this.running = false;
    this.animId = null;
    this.listenersAttached = false;

    this.paddle = { x: 400, y: 500, w: 130, h: 16, speed: 10 };
    this.balls = [];
    this.bricks = [];
    this.particles = [];
    this.powerups = [];
    this.score = 0;
    this.lives = 3;

    this.keys = {};
    this.mouse = { x: 400, active: false };

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleMouseMove = this.handleMouseMove.bind(this);
  }

  getControls() {
    return 'MOUSE or A/D ARROWS to Steer Paddle | Deflect and destroy all cyber bricks';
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
    if (this.canvas) {
      this.canvas.addEventListener('mousemove', this.handleMouseMove);
    }
    this.listenersAttached = true;
  }

  detachListeners() {
    if (!this.listenersAttached) return;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    if (this.canvas) {
      this.canvas.removeEventListener('mousemove', this.handleMouseMove);
    }
    this.listenersAttached = false;
  }

  resize() {
    if (!this.canvas) return;
    this.canvas.width = 960;
    this.canvas.height = 540;
    this.paddle.y = this.canvas.height - 35;
  }

  handleKeyDown(e) {
    this.keys[e.code] = true;
    this.mouse.active = false;
  }

  handleKeyUp(e) {
    this.keys[e.code] = false;
  }

  handleMouseMove(e) {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    this.mouse.x = (e.clientX - rect.left) * scaleX;
    this.mouse.active = true;
  }

  initBricks() {
    this.bricks = [];
    const rows = 5;
    const cols = 10;
    const padding = 10;
    const offsetTop = 60;
    const offsetLeft = 45;
    const brickW = (this.canvas.width - offsetLeft * 2 - (cols - 1) * padding) / cols;
    const brickH = 26;

    const rowColors = ['#f43f5e', '#a855f7', '#00f2fe', '#10b981', '#fbbf24'];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        this.bricks.push({
          x: offsetLeft + c * (brickW + padding),
          y: offsetTop + r * (brickH + padding),
          w: brickW,
          h: brickH,
          color: rowColors[r],
          hp: r === 0 ? 2 : 1,
          maxHp: r === 0 ? 2 : 1,
          scoreVal: (5 - r) * 20
        });
      }
    }
  }

  start() {
    if (this.animId) cancelAnimationFrame(this.animId);
    this.attachListeners();

    this.running = true;
    this.score = 0;
    this.lives = 3;
    this.paddle.w = 130;
    this.paddle.x = (this.canvas.width - this.paddle.w) / 2;
    this.keys = {};

    this.balls = [
      {
        x: this.canvas.width / 2,
        y: this.canvas.height - 70,
        vx: 4.5 * (Math.random() > 0.5 ? 1 : -1),
        vy: -5.5,
        radius: 8,
        trail: []
      }
    ];

    this.particles = [];
    this.powerups = [];
    this.initBricks();

    if (this.onScore) this.onScore(0);
    this.loop();
  }

  spawnPowerup(x, y) {
    if (Math.random() < 0.22) {
      const types = ['multiball', 'wide'];
      this.powerups.push({
        x,
        y,
        vy: 2.5,
        type: types[Math.floor(Math.random() * types.length)],
        radius: 12
      });
    }
  }

  update() {
    if (!this.running) return;

    if (this.mouse.active) {
      this.paddle.x = this.mouse.x - this.paddle.w / 2;
    } else {
      if (this.keys['ArrowLeft'] || this.keys['KeyA']) this.paddle.x -= this.paddle.speed;
      if (this.keys['ArrowRight'] || this.keys['KeyD']) this.paddle.x += this.paddle.speed;
    }

    this.paddle.x = Math.max(10, Math.min(this.canvas.width - this.paddle.w - 10, this.paddle.x));

    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];

      b.trail.unshift({ x: b.x, y: b.y });
      if (b.trail.length > 8) b.trail.pop();

      b.x += b.vx;
      b.y += b.vy;

      if (b.x - b.radius < 0) {
        b.x = b.radius;
        b.vx *= -1;
        if (this.sound) this.sound.bounce();
      } else if (b.x + b.radius > this.canvas.width) {
        b.x = this.canvas.width - b.radius;
        b.vx *= -1;
        if (this.sound) this.sound.bounce();
      }

      if (b.y - b.radius < 0) {
        b.y = b.radius;
        b.vy *= -1;
        if (this.sound) this.sound.bounce();
      }

      if (
        b.y + b.radius >= this.paddle.y &&
        b.y - b.radius <= this.paddle.y + this.paddle.h &&
        b.x >= this.paddle.x &&
        b.x <= this.paddle.x + this.paddle.w &&
        b.vy > 0
      ) {
        if (this.sound) this.sound.jump();
        b.vy *= -1;

        const hitOffset = (b.x - (this.paddle.x + this.paddle.w / 2)) / (this.paddle.w / 2);
        b.vx = hitOffset * 7.5;

        for (let p = 0; p < 8; p++) {
          this.particles.push({
            x: b.x,
            y: this.paddle.y,
            vx: (Math.random() - 0.5) * 4,
            vy: -Math.random() * 3,
            color: '#00f2fe',
            life: 0.8
          });
        }
      }

      for (let j = this.bricks.length - 1; j >= 0; j--) {
        const br = this.bricks[j];
        if (
          b.x + b.radius > br.x &&
          b.x - b.radius < br.x + br.w &&
          b.y + b.radius > br.y &&
          b.y - b.radius < br.y + br.h
        ) {
          b.vy *= -1;
          br.hp--;

          if (this.sound) this.sound.click();

          if (br.hp <= 0) {
            if (this.sound) this.sound.score();
            this.score += br.scoreVal;
            if (this.onScore) this.onScore(this.score);

            for (let p = 0; p < 14; p++) {
              const a = Math.random() * Math.PI * 2;
              const spd = Math.random() * 5 + 1.5;
              this.particles.push({
                x: br.x + br.w / 2,
                y: br.y + br.h / 2,
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd,
                color: br.color,
                life: 1
              });
            }

            this.spawnPowerup(br.x + br.w / 2, br.y + br.h / 2);
            this.bricks.splice(j, 1);
          }
          break;
        }
      }

      if (b.y - b.radius > this.canvas.height) {
        this.balls.splice(i, 1);
      }
    }

    if (this.balls.length === 0) {
      this.lives--;
      if (this.lives <= 0) {
        this.running = false;
        if (this.sound) this.sound.gameOver();
        setTimeout(() => {
          if (this.onGameOver) this.onGameOver(this.score);
        }, 500);
        return;
      } else {
        this.balls.push({
          x: this.canvas.width / 2,
          y: this.canvas.height - 70,
          vx: 4 * (Math.random() > 0.5 ? 1 : -1),
          vy: -5,
          radius: 8,
          trail: []
        });
      }
    }

    if (this.bricks.length === 0) {
      this.initBricks();
      this.score += 500;
      if (this.onScore) this.onScore(this.score);
    }

    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const p = this.powerups[i];
      p.y += p.vy;

      if (
        p.y + p.radius >= this.paddle.y &&
        p.y - p.radius <= this.paddle.y + this.paddle.h &&
        p.x >= this.paddle.x &&
        p.x <= this.paddle.x + this.paddle.w
      ) {
        if (this.sound) this.sound.favorite();
        if (p.type === 'multiball') {
          const main = this.balls[0] || { x: this.paddle.x + 40, y: this.paddle.y - 20 };
          this.balls.push(
            { x: main.x, y: main.y, vx: -4, vy: -5, radius: 8, trail: [] },
            { x: main.x, y: main.y, vx: 4, vy: -5, radius: 8, trail: [] }
          );
        } else {
          this.paddle.w = Math.min(220, this.paddle.w + 40);
        }
        this.powerups.splice(i, 1);
        continue;
      }

      if (p.y > this.canvas.height + 20) {
        this.powerups.splice(i, 1);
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

  draw() {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#06070e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    this.bricks.forEach(br => {
      ctx.save();
      ctx.shadowColor = br.color;
      ctx.shadowBlur = 10;
      ctx.fillStyle = br.color;
      ctx.beginPath();
      ctx.roundRect(br.x, br.y, br.w, br.h, 6);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    });

    ctx.save();
    ctx.shadowColor = '#00f2fe';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#00f2fe';
    ctx.beginPath();
    ctx.roundRect(this.paddle.x, this.paddle.y, this.paddle.w, this.paddle.h, 8);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(this.paddle.x + 10, this.paddle.y + 4, this.paddle.w - 20, 4);
    ctx.restore();

    this.balls.forEach(b => {
      b.trail.forEach((t, idx) => {
        ctx.fillStyle = `rgba(0, 242, 254, ${(1 - idx / b.trail.length) * 0.3})`;
        ctx.beginPath();
        ctx.arc(t.x, t.y, b.radius * (1 - idx * 0.08), 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.save();
      ctx.shadowColor = '#00f2fe';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    this.powerups.forEach(p => {
      ctx.save();
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#000';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.type === 'multiball' ? 'x3' : '<>', p.x, p.y);
      ctx.restore();
    });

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

    for (let l = 0; l < this.lives; l++) {
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(30 + l * 22, 25, 6, 0, Math.PI * 2);
      ctx.fill();
    }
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
