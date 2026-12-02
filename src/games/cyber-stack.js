// Cyber Stack - Neon Tower Slicer
export class CyberStack {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;

    this.running = false;
    this.animId = null;
    this.listenersAttached = false;

    this.stack = [];
    this.current = {
      x: 0,
      y: 0,
      w: 240,
      h: 24,
      dir: 1,
      speed: 5
    };

    this.debris = [];
    this.particles = [];
    this.score = 0;
    this.combo = 0;
    this.colors = ['#00f2fe', '#38bdf8', '#818cf8', '#a855f7', '#d946ef', '#f43f5e', '#fb923c', '#fbbf24', '#34d399', '#10b981'];

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
  }

  getControls() {
    return 'SPACE or CLICK to Drop Block | Align perfectly to maintain maximum width';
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

  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'KeyS' || e.code === 'Enter') {
      e.preventDefault();
      this.placeBlock();
    }
  }

  handlePointerDown(e) {
    if (!this.running) return;
    e.preventDefault();
    this.placeBlock();
  }

  start() {
    if (this.animId) cancelAnimationFrame(this.animId);
    this.attachListeners();

    this.running = true;
    this.score = 0;
    this.combo = 0;
    this.debris = [];
    this.particles = [];

    const baseW = 280;
    const baseH = 26;
    const baseY = this.canvas.height - 80;
    const baseX = (this.canvas.width - baseW) / 2;

    this.stack = [
      {
        x: baseX,
        y: baseY,
        w: baseW,
        h: baseH,
        color: this.colors[0]
      }
    ];

    this.spawnNextBlock();
    if (this.onScore) this.onScore(0);
    this.loop();
  }

  spawnNextBlock() {
    const prev = this.stack[this.stack.length - 1];
    const color = this.colors[this.stack.length % this.colors.length];
    const speed = Math.min(10, 5 + this.stack.length * 0.15);

    this.current = {
      x: 100,
      y: prev.y - prev.h,
      w: prev.w,
      h: prev.h,
      dir: 1,
      speed,
      color
    };
  }

  placeBlock() {
    const prev = this.stack[this.stack.length - 1];
    const cur = this.current;

    const diff = cur.x - prev.x;

    // Tolerance for perfect match
    if (Math.abs(diff) <= 3) {
      cur.x = prev.x;
      this.combo++;
      if (this.sound) this.sound.score();

      // Perfect sparkle burst
      for (let i = 0; i < 16; i++) {
        this.particles.push({
          x: cur.x + Math.random() * cur.w,
          y: cur.y,
          vx: (Math.random() - 0.5) * 6,
          vy: -Math.random() * 4 - 1,
          color: '#ffffff',
          life: 0.8
        });
      }
    } else {
      this.combo = 0;
      if (this.sound) this.sound.click();

      // Check if completely missed
      if (Math.abs(diff) >= prev.w) {
        this.fail();
        return;
      }

      // Slice overhang
      if (diff > 0) {
        // Overhang on right
        const sliceW = diff;
        cur.w -= sliceW;
        this.debris.push({
          x: cur.x + cur.w,
          y: cur.y,
          w: sliceW,
          h: cur.h,
          color: cur.color,
          vy: 2
        });
      } else {
        // Overhang on left
        const sliceW = -diff;
        cur.w -= sliceW;
        this.debris.push({
          x: cur.x,
          y: cur.y,
          w: sliceW,
          h: cur.h,
          color: cur.color,
          vy: 2
        });
        cur.x = prev.x;
      }
    }

    this.stack.push({ ...cur });
    this.score++;
    if (this.onScore) this.onScore(this.score);

    // Camera shift if stack gets high
    if (this.current.y < 220) {
      this.stack.forEach(b => b.y += cur.h);
      this.debris.forEach(d => d.y += cur.h);
    }

    this.spawnNextBlock();
  }

  fail() {
    this.running = false;
    if (this.sound) this.sound.gameOver();
    this.debris.push({
      x: this.current.x,
      y: this.current.y,
      w: this.current.w,
      h: this.current.h,
      color: this.current.color,
      vy: 2
    });

    setTimeout(() => {
      if (this.onGameOver) this.onGameOver(this.score);
    }, 500);
  }

  update() {
    if (!this.running && this.debris.length === 0) return;

    if (this.running) {
      this.current.x += this.current.speed * this.current.dir;
      if (this.current.x < 120) {
        this.current.x = 120;
        this.current.dir = 1;
      } else if (this.current.x + this.current.w > this.canvas.width - 120) {
        this.current.x = this.canvas.width - 120 - this.current.w;
        this.current.dir = -1;
      }
    }

    // Update debris falling
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.vy += 0.45;
      d.y += d.vy;
      if (d.y > this.canvas.height + 50) {
        this.debris.splice(i, 1);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.04;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  draw() {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#06070f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Stacked Blocks
    this.stack.forEach((b, idx) => {
      ctx.save();
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 10;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, 4);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    });

    // Draw Current Moving Block
    if (this.running) {
      const c = this.current;
      ctx.save();
      ctx.shadowColor = c.color;
      ctx.shadowBlur = 18;
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.roundRect(c.x, c.y, c.w, c.h, 4);
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    // Draw Falling Debris
    this.debris.forEach(d => {
      ctx.save();
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.roundRect(d.x, d.y, d.w, d.h, 4);
      ctx.fill();
      ctx.restore();
    });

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
    this.update();
    this.draw();
    if (this.running || this.debris.length > 0) {
      this.animId = requestAnimationFrame(() => this.loop());
    }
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
