// Helix Drop - 3D Rotating Spiral Cylinder Drop with 30 Levels
export class HelixDrop {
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
    this.rotation = 0;

    // Ball Physics
    this.ball = {
      y: 180,
      vy: 0,
      r: 10,
      currentTier: 0
    };

    // Helix Floors (Tier 0 to 40)
    this.floors = [];
    this.cameraY = 0;
    this.keys = {};

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
  }

  getControls() {
    return 'A / LEFT: Rotate Cylinder Left | D / RIGHT: Rotate Cylinder Right | Drop Through Open Gaps';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.attachListeners();
    this.generateFloors();
  }

  setLevel(levelNum, profile) {
    this.currentLevel = levelNum;
    this.generateFloors();
  }

  generateFloors() {
    this.floors = [];
    const totalFloors = 25 + this.currentLevel * 2;
    for (let i = 0; i < totalFloors; i++) {
      const gapAngle = Math.random() * Math.PI * 2;
      const hazardAngle = (gapAngle + Math.PI) % (Math.PI * 2);
      this.floors.push({
        y: 220 + i * 85,
        gapStart: gapAngle,
        gapEnd: gapAngle + 0.8,
        hazardStart: hazardAngle,
        hazardEnd: hazardAngle + 0.6,
        passed: false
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
    this.rotation = 0;
    this.cameraY = 0;
    this.ball.y = 180;
    this.ball.vy = 0;
    this.generateFloors();
    this.attachListeners();
    this.running = true;
  }

  update() {
    if (!this.running) return;

    // Rotate Cylinder
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) this.rotation -= 0.055;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) this.rotation += 0.055;

    // Gravity
    this.ball.vy += 0.35;
    this.ball.y += this.ball.vy;

    // Smooth Camera Follow
    this.cameraY += (this.ball.y - 180 - this.cameraY) * 0.15;

    // Check collision with nearest floor
    for (let i = 0; i < this.floors.length; i++) {
      const f = this.floors[i];
      if (this.ball.y + this.ball.r >= f.y && this.ball.y - this.ball.r <= f.y + 12 && this.ball.vy > 0) {
        // Normalize ball angle relative to cylinder rotation
        const normalizedAngle = (Math.PI / 2 - this.rotation + Math.PI * 4) % (Math.PI * 2);

        // Check if inside open gap
        if (normalizedAngle >= f.gapStart && normalizedAngle <= f.gapEnd) {
          // Fell through gap!
          if (!f.passed) {
            f.passed = true;
            this.score += 200;
            if (this.sound) this.sound.score();
            if (this.onScore) this.onScore(this.score);
          }
        } else if (normalizedAngle >= f.hazardStart && normalizedAngle <= f.hazardEnd) {
          // Hit Red Hazard!
          if (this.sound) this.sound.explosion();
          this.running = false;
          setTimeout(() => {
            if (this.onGameOver) this.onGameOver(this.score);
          }, 600);
          return;
        } else {
          // Bounced on safe sector!
          this.ball.y = f.y - this.ball.r;
          this.ball.vy = -7.5;
          if (this.sound) this.sound.bounce();
        }
      }
    }

    // Check if reached bottom floor
    const lastFloor = this.floors[this.floors.length - 1];
    if (this.ball.y > lastFloor.y + 30) {
      if (this.sound) this.sound.levelUp();
      this.score += 3000;
      if (this.onScore) this.onScore(this.score);
      this.running = false;
      if (this.onGameOver) this.onGameOver(this.score);
    }
  }

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    // Background Void
    ctx.fillStyle = '#07090e';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w / 2, 0);

    // Central Pillar Column (Black Cylinder)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-28, 0, 56, h);

    // Draw Floors
    this.floors.forEach(f => {
      const renderY = f.y - this.cameraY;
      if (renderY > -50 && renderY < h + 50) {
        ctx.save();
        ctx.translate(0, renderY);

        // Safe Sector (Teal / Amber)
        ctx.fillStyle = '#d6a85f';
        ctx.beginPath();
        ctx.ellipse(0, 0, 110, 24, 0, 0, Math.PI * 2);
        ctx.fill();

        // Red Hazard Sector
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.ellipse(0, 0, 110, 24, 0, f.hazardStart + this.rotation, f.hazardEnd + this.rotation);
        ctx.lineTo(0, 0);
        ctx.fill();

        // Cutout Gap (Empty)
        ctx.fillStyle = '#07090e';
        ctx.beginPath();
        ctx.ellipse(0, 0, 115, 26, 0, f.gapStart + this.rotation, f.gapEnd + this.rotation);
        ctx.lineTo(0, 0);
        ctx.fill();

        ctx.restore();
      }
    });

    // Draw Bouncing Ball
    const ballRenderY = this.ball.y - this.cameraY;
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, ballRenderY, this.ball.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // HUD (Score, Stage)
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel} / 30: HELIX DROP`, 24, 45);

    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.fillStyle = '#d6a85f';
    ctx.fillText(`SCORE: ${this.score}`, 24, 75);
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
