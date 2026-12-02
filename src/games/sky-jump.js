// Sky Jump - Vertical Spring Platformer with 30 Levels
export class SkyJump {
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
    this.cameraY = 0;

    // Player Jumper
    this.player = {
      x: 480,
      y: 420,
      vx: 0,
      vy: -10,
      r: 16
    };

    this.platforms = [];
    this.keys = {};

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
  }

  getControls() {
    return 'A / LEFT: Move Left | D / RIGHT: Move Right | Auto-Bounce on Platforms';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.attachListeners();
    this.generatePlatforms();
  }

  setLevel(levelNum, profile) {
    this.currentLevel = levelNum;
    this.generatePlatforms();
  }

  generatePlatforms() {
    this.platforms = [];
    // Base platform
    this.platforms.push({ x: 420, y: 480, w: 120, h: 14, type: 'normal' });

    // Procedural platforms ascending
    let py = 420;
    for (let i = 0; i < 80; i++) {
      py -= 45 + Math.random() * 25;
      const type = Math.random() < 0.2 ? 'spring' : (Math.random() < 0.4 ? 'moving' : 'normal');
      this.platforms.push({
        x: 280 + Math.random() * 340,
        y: py,
        w: 80 - Math.min(25, this.currentLevel),
        h: 14,
        type,
        vx: type === 'moving' ? (Math.random() < 0.5 ? 2 : -2) : 0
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
    if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) {
      e.preventDefault();
      this.keys[e.code] = true;
    }
  }

  handleKeyUp(e) {
    this.keys[e.code] = false;
  }

  start() {
    this.running = true;
    this.loop();
  }

  restart() {
    this.score = 0;
    this.cameraY = 0;
    this.player.x = 480;
    this.player.y = 420;
    this.player.vx = 0;
    this.player.vy = -10;
    this.generatePlatforms();
    this.attachListeners();
    this.running = true;
  }

  update() {
    if (!this.running) return;

    // Horizontal Movement
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) this.player.vx = -6;
    else if (this.keys['KeyD'] || this.keys['ArrowRight']) this.player.vx = 6;
    else this.player.vx *= 0.85;

    this.player.x += this.player.vx;

    // Screen wraparound
    if (this.player.x < 240) this.player.x = 720;
    if (this.player.x > 720) this.player.x = 240;

    // Gravity
    this.player.vy += 0.38;
    this.player.y += this.player.vy;

    // Smooth Camera Follow when jumping high
    if (this.player.y < this.cameraY + 260) {
      this.cameraY = this.player.y - 260;
      this.score = Math.max(this.score, Math.floor(Math.abs(this.cameraY)));
      if (this.onScore) this.onScore(this.score);
    }

    // Platform bounce (only when falling downwards)
    if (this.player.vy > 0) {
      for (let i = 0; i < this.platforms.length; i++) {
        const p = this.platforms[i];
        if (
          this.player.x > p.x - 10 &&
          this.player.x < p.x + p.w + 10 &&
          this.player.y + this.player.r >= p.y &&
          this.player.y + this.player.r <= p.y + 14
        ) {
          // Bounce!
          if (p.type === 'spring') {
            this.player.vy = -18; // Super Spring Jump
            if (this.sound) this.sound.launch();
          } else {
            this.player.vy = -11; // Normal Bounce
            if (this.sound) this.sound.bounce();
          }
          break;
        }
      }
    }

    // Moving platforms
    this.platforms.forEach(p => {
      if (p.type === 'moving') {
        p.x += p.vx;
        if (p.x < 250 || p.x + p.w > 710) p.vx *= -1;
      }
    });

    // Fall death check
    if (this.player.y > this.cameraY + 540) {
      if (this.sound) this.sound.impact();
      this.running = false;
      setTimeout(() => {
        if (this.onGameOver) this.onGameOver(this.score);
      }, 500);
    }
  }

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    // Sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, '#090d16');
    skyGrad.addColorStop(0.5, '#1e293b');
    skyGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Play column boundary (240 to 720)
    ctx.fillStyle = '#11151d';
    ctx.fillRect(240, 0, 480, h);

    ctx.save();
    ctx.translate(0, -this.cameraY);

    // Platforms
    this.platforms.forEach(p => {
      if (p.y > this.cameraY - 100 && p.y < this.cameraY + 600) {
        if (p.type === 'spring') {
          ctx.fillStyle = '#f59e0b';
          ctx.roundRect(p.x, p.y, p.w, p.h, 4);
          ctx.fill();
          // Spring coil
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(p.x + p.w / 2 - 6, p.y - 6, 12, 6);
        } else if (p.type === 'moving') {
          ctx.fillStyle = '#38bdf8';
          ctx.roundRect(p.x, p.y, p.w, p.h, 4);
          ctx.fill();
        } else {
          ctx.fillStyle = '#10b981';
          ctx.roundRect(p.x, p.y, p.w, p.h, 4);
          ctx.fill();
        }
      }
    });

    // Player Jumper (Athletic Character with bouncy legs)
    ctx.save();
    ctx.translate(this.player.x, this.player.y);

    ctx.fillStyle = '#d6a85f';
    ctx.beginPath();
    ctx.arc(0, 0, this.player.r, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(this.player.vx > 0 ? 5 : -5, -4, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    ctx.restore();

    // HUD (Height Score, Stage)
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel} / 30: SKY JUMP`, 24, 45);

    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.fillStyle = '#d6a85f';
    ctx.fillText(`HEIGHT: ${this.score}M`, 24, 75);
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
