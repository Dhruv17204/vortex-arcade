// 401 — Bouncy Royale Arena: Original Physics Obstacle Course (30 Stages)
export class BouncyRoyaleArena {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;
    this.onStageComplete = null;

    this.running = false;
    this.paused = false;
    this.quality = 'ULTRA';
    this.animId = null;
    this.listenersAttached = false;

    this.score = 0;
    this.currentLevel = 1;
    this.distance = 0;
    this.targetDistance = 2800;

    // Original Bouncy Royale Acrobat
    this.player = {
      x: 480,
      y: 420,
      vx: 0,
      vy: 0,
      w: 30,
      h: 34,
      isGrounded: true,
      color: '#f43f5e'
    };

    this.sweepers = [];
    this.rivalJumpers = [];
    this.keys = {};

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
  }

  getControls() {
    return 'W/A/S/D / Arrows: Maneuver Acrobat | Space: Spring Leap over Sweepers | P: Pause | R: Restart';
  }

  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;
    this.onStageComplete = onStageComplete;

    this.attachListeners();
    this.spawnObstacles();
  }

  setLevel(levelNum, profile) {
    this.currentLevel = Math.max(1, Math.min(30, levelNum || 1));
    this.targetDistance = (profile && profile.targetDistance) || (2800 + (this.currentLevel - 1) * 180);
    this.distance = 0;
    this.spawnObstacles();
  }

  setQuality(q) {
    this.quality = q || 'ULTRA';
  }

  togglePause() {
    this.paused = !this.paused;
  }

  spawnObstacles() {
    this.sweepers = [];
    this.rivalJumpers = [];

    const maxZ = Math.max(4500, this.targetDistance + 600);
    const step = Math.max(240, 360 - this.currentLevel * 3);
    for (let z = 400; z < maxZ; z += step) {
      this.sweepers.push({
        z,
        angle: Math.random() * Math.PI * 2,
        speed: 0.04 + this.currentLevel * 0.003
      });
    }

    for (let i = 0; i < 6; i++) {
      this.rivalJumpers.push({
        x: 320 + Math.random() * 320,
        y: 420,
        z: 100 + Math.random() * 400,
        speed: 6 + Math.random() * 3,
        color: ['#38bdf8', '#10b981', '#fbbf24', '#c084fc', '#fb7185'][i % 5]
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
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space'].includes(e.code)) {
      e.preventDefault();
      this.keys[e.code] = true;

      if (e.code === 'Space' && this.player.isGrounded && !this.paused) {
        this.player.vy = -12;
        this.player.isGrounded = false;
        if (this.sound) this.sound.jump();
      }
    }
  }

  handleKeyUp(e) {
    this.keys[e.code] = false;
  }

  start() {
    this.running = true;
    this.paused = false;
    this.loop();
  }

  restart() {
    this.score = 0;
    this.distance = 0;
    this.paused = false;
    this.player.x = 480;
    this.player.y = 420;
    this.player.vy = 0;
    this.player.isGrounded = true;
    this.spawnObstacles();
    this.attachListeners();
    this.running = true;
    if (!this.animId) this.loop();
  }

  update() {
    if (!this.running || this.paused) return;

    const speed = 5.5;
    if (this.keys['ArrowLeft'] || this.keys['KeyA']) this.player.x -= speed;
    if (this.keys['ArrowRight'] || this.keys['KeyD']) this.player.x += speed;
    if (this.keys['ArrowUp'] || this.keys['KeyW']) this.player.y -= 3;
    if (this.keys['ArrowDown'] || this.keys['KeyS']) this.player.y += 3;

    this.player.x = Math.max(260, Math.min(700, this.player.x));

    if (!this.player.isGrounded) {
      this.player.vy += 0.6;
      this.player.y += this.player.vy;
      if (this.player.y >= 420) {
        this.player.y = 420;
        this.player.vy = 0;
        this.player.isGrounded = true;
      }
    }

    const runSpeed = 7 + this.currentLevel * 0.12;
    this.distance += runSpeed;
    this.score = Math.floor(this.distance / 2);
    if (this.onScore) this.onScore(this.score);

    for (let i = 0; i < this.sweepers.length; i++) {
      const sw = this.sweepers[i];
      sw.z -= runSpeed;
      sw.angle += sw.speed;

      if (sw.z > 80 && sw.z < 150 && this.player.isGrounded) {
        const beamX = 480 + Math.cos(sw.angle) * 160;
        if (Math.abs(this.player.x - beamX) < 40) {
          if (this.sound) this.sound.impact();
          this.running = false;
          setTimeout(() => {
            if (this.onGameOver) this.onGameOver(this.score);
          }, 400);
          return;
        }
      }
    }

    if (this.distance >= this.targetDistance) {
      if (this.sound) this.sound.levelUp();
      this.score += 1000 + this.currentLevel * 100;
      if (this.onScore) this.onScore(this.score);
      this.running = false;
      if (this.onStageComplete) {
        this.onStageComplete(this.score, 3, this.currentLevel);
      } else if (this.onGameOver) {
        this.onGameOver(this.score);
      }
    }
  }

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    // Arena Course (240 to 720)
    const decks = ['#4f46e5', '#0284c7', '#7c3aed', '#0d9488'];
    ctx.fillStyle = decks[Math.floor((this.currentLevel - 1) / 8) % decks.length];
    ctx.fillRect(240, 0, 480, h);

    // Side safety bumpers
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(220, 0, 20, h);
    ctx.fillRect(720, 0, 20, h);

    // Rotating Sweepers
    this.sweepers.forEach(sw => {
      if (sw.z > 0 && sw.z < 800) {
        const sy = h - sw.z;
        ctx.save();
        ctx.translate(480, sy);
        ctx.rotate(sw.angle);

        ctx.fillStyle = '#e11d48';
        ctx.roundRect(-160, -12, 320, 24, 8);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    });

    // Original Bouncy Royale Acrobat (spherical jumper with spring-coil & crest antenna)
    ctx.save();
    ctx.translate(this.player.x, this.player.y);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Spring boots
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-10, -4, 7, 8);
    ctx.fillRect(3, -4, 7, 8);

    // Spherical acrobat chassis
    ctx.fillStyle = this.player.color;
    ctx.beginPath();
    ctx.arc(0, -18, 16, 0, Math.PI * 2);
    ctx.fill();

    // Crest antenna
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(0, -42);
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, -44, 4, 0, Math.PI * 2);
    ctx.fill();

    // Glowing visor
    ctx.fillStyle = '#0f172a';
    ctx.roundRect(-10, -24, 20, 8, 4);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-6, -21, 5, 3);
    ctx.fillRect(2, -21, 5, 3);
    ctx.restore();

    // HUD
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel} / 30: BOUNCY ROYALE ARENA`, 24, 45);

    const remDist = Math.max(0, Math.floor(this.targetDistance - this.distance));
    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.fillStyle = '#d6a85f';
    ctx.fillText(`QUALIFY LINE: ${remDist}M`, 24, 75);

    if (this.paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 28px "Syne", sans-serif';
      ctx.fillText('PAUSED', w / 2 - 60, h / 2);
    }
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
    this.animId = null;
    this.detachListeners();
  }
}
