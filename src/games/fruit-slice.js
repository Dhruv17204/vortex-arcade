// Fruit Slice - Kinetic Blade Slicing Arcade with 30 Levels
export class FruitSlice {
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
    this.lives = 3;
    this.currentLevel = 1;

    // Slicing Blade Trail
    this.bladeTrail = [];
    this.isMouseDown = false;

    // Fruits & Bombs
    this.fruits = [];
    this.splatters = [];
    this.spawnTimer = 0;

    this.fruitTypes = [
      { name: 'Watermelon', r: 32, color: '#ef4444', innerColor: '#22c55e', points: 100 },
      { name: 'Orange', r: 24, color: '#f97316', innerColor: '#ea580c', points: 150 },
      { name: 'Kiwi', r: 20, color: '#84cc16', innerColor: '#4d7c0f', points: 200 },
      { name: 'Banana', r: 26, color: '#facc15', innerColor: '#ca8a04', points: 150 }
    ];

    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleMouseDown = this.handleMouseDown.bind(this);
    this.handleMouseUp = this.handleMouseUp.bind(this);
  }

  getControls() {
    return 'Click & Drag Mouse: Slice Flying Fruits with Blade Trail | Avoid Slicing Bombs';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.attachListeners();
  }

  setLevel(levelNum, profile) {
    this.currentLevel = levelNum;
    this.lives = 3;
  }

  attachListeners() {
    if (this.listenersAttached) return;
    if (this.canvas) {
      this.canvas.addEventListener('mousemove', this.handleMouseMove);
      this.canvas.addEventListener('mousedown', this.handleMouseDown);
      window.addEventListener('mouseup', this.handleMouseUp);
    }
    this.listenersAttached = true;
  }

  detachListeners() {
    if (!this.listenersAttached) return;
    if (this.canvas) {
      this.canvas.removeEventListener('mousemove', this.handleMouseMove);
      this.canvas.removeEventListener('mousedown', this.handleMouseDown);
      window.removeEventListener('mouseup', this.handleMouseUp);
    }
    this.listenersAttached = false;
  }

  handleMouseDown(e) {
    this.isMouseDown = true;
    this.addBladePoint(e);
  }

  handleMouseUp() {
    this.isMouseDown = false;
  }

  handleMouseMove(e) {
    if (this.isMouseDown) {
      this.addBladePoint(e);
      this.checkSliceCollisions();
    }
  }

  addBladePoint(e) {
    const rect = this.canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (this.canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (this.canvas.height / rect.height);
    this.bladeTrail.push({ x, y, life: 10 });
    if (this.bladeTrail.length > 12) this.bladeTrail.shift();
  }

  checkSliceCollisions() {
    if (this.bladeTrail.length < 2) return;
    const p1 = this.bladeTrail[this.bladeTrail.length - 2];
    const p2 = this.bladeTrail[this.bladeTrail.length - 1];

    for (let i = this.fruits.length - 1; i >= 0; i--) {
      const f = this.fruits[i];
      if (f.sliced) continue;

      const dist = Math.hypot(p2.x - f.x, p2.y - f.y);
      if (dist < f.r + 15) {
        if (f.isBomb) {
          // Hit bomb!
          if (this.sound) this.sound.explosion();
          this.running = false;
          setTimeout(() => {
            if (this.onGameOver) this.onGameOver(this.score);
          }, 600);
          return;
        } else {
          // Slice fruit!
          f.sliced = true;
          this.score += f.points;
          if (this.sound) this.sound.slice();
          if (this.onScore) this.onScore(this.score);

          // Juice splatter particles
          for (let j = 0; j < 12; j++) {
            this.splatters.push({
              x: f.x,
              y: f.y,
              vx: (Math.random() - 0.5) * 8,
              vy: (Math.random() - 0.5) * 8,
              r: 4 + Math.random() * 5,
              color: f.color,
              alpha: 1.0
            });
          }
        }
      }
    }
  }

  start() {
    this.running = true;
    this.loop();
  }

  restart() {
    this.score = 0;
    this.lives = 3;
    this.fruits = [];
    this.splatters = [];
    this.bladeTrail = [];
    this.attachListeners();
    this.running = true;
  }

  update() {
    if (!this.running) return;

    // Decay blade trail
    this.bladeTrail.forEach(p => p.life--);
    this.bladeTrail = this.bladeTrail.filter(p => p.life > 0);

    // Spawn flying fruits
    this.spawnTimer++;
    if (this.spawnTimer > 40 - Math.min(20, this.currentLevel)) {
      this.spawnTimer = 0;
      const isBomb = Math.random() < 0.2 + this.currentLevel * 0.005;
      const type = this.fruitTypes[Math.floor(Math.random() * this.fruitTypes.length)];

      this.fruits.push({
        x: 200 + Math.random() * 560,
        y: 560,
        vx: (Math.random() - 0.5) * 5,
        vy: -13 - Math.random() * 4,
        rot: 0,
        vrot: (Math.random() - 0.5) * 0.1,
        sliced: false,
        isBomb,
        ...type
      });
    }

    // Update Fruits
    for (let i = this.fruits.length - 1; i >= 0; i--) {
      const f = this.fruits[i];
      f.x += f.vx;
      f.y += f.vy;
      f.vy += 0.35; // Gravity
      f.rot += f.vrot;

      // Missed fruit dropped off bottom
      if (f.y > 580 && !f.sliced && !f.isBomb) {
        this.fruits.splice(i, 1);
        this.lives--;
        if (this.sound) this.sound.impact();

        if (this.lives <= 0) {
          this.running = false;
          if (this.onGameOver) this.onGameOver(this.score);
          return;
        }
      } else if (f.y > 620) {
        this.fruits.splice(i, 1);
      }
    }

    // Update Splatters
    for (let i = this.splatters.length - 1; i >= 0; i--) {
      const sp = this.splatters[i];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.alpha -= 0.03;
      if (sp.alpha <= 0) this.splatters.splice(i, 1);
    }
  }

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    // Dojo Wood Board Texture
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(0, 0, w, h);

    // Juice Splatters on Dojo wall
    this.splatters.forEach(sp => {
      ctx.fillStyle = sp.color;
      ctx.globalAlpha = sp.alpha;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1.0;
    });

    // Flying Fruits & Bombs
    this.fruits.forEach(f => {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);

      if (f.isBomb) {
        // Black Bomb with Spark Fuse
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-3, -28, 6, 8);
      } else if (!f.sliced) {
        // Whole Fruit
        ctx.fillStyle = f.innerColor;
        ctx.beginPath();
        ctx.arc(0, 0, f.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.arc(0, 0, f.r - 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Sliced Half
        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.arc(0, 0, f.r, 0, Math.PI);
        ctx.fill();
      }
      ctx.restore();
    });

    // Slicing Blade Trail
    if (this.bladeTrail.length > 1) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      this.bladeTrail.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();

      // Inner white blade glow
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // HUD (Lives, Score, Stage)
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel} / 30: FRUIT SLICE`, 24, 45);

    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.fillStyle = '#ef4444';
    ctx.fillText(`LIVES: ${'❤️ '.repeat(this.lives)}`, 24, 75);

    ctx.fillStyle = '#d6a85f';
    ctx.fillText(`SCORE: ${this.score}`, 24, 105);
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
