// Memory Matrix - Cyber Security Pattern Sequencer
export class MemoryMatrix {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;

    this.running = false;
    this.animId = null;
    this.listenersAttached = false;

    this.grid = [];
    this.sequence = [];
    this.playerStep = 0;
    this.level = 1;
    this.score = 0;

    this.state = 'idle'; // 'demonstrating', 'player_turn', 'game_over'
    this.demoIndex = 0;
    this.demoTimer = 0;
    this.activeCell = -1;
    this.particles = [];

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
  }

  getControls() {
    return 'CLICK NODES or KEYS [1 - 9] | Memorize and repeat cyber encryption sequences';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.resize();
    this.initGrid();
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

  initGrid() {
    this.grid = [];
    const size = 3;
    const cellSize = 100;
    const gap = 16;
    const totalW = size * cellSize + (size - 1) * gap;
    const startX = (this.canvas.width - totalW) / 2;
    const startY = (this.canvas.height - totalW) / 2;

    const colors = [
      '#00f2fe', '#38bdf8', '#818cf8',
      '#a855f7', '#d946ef', '#f43f5e',
      '#fb923c', '#fbbf24', '#10b981'
    ];

    let id = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        this.grid.push({
          id,
          key: (id + 1).toString(),
          x: startX + c * (cellSize + gap),
          y: startY + r * (cellSize + gap),
          w: cellSize,
          h: cellSize,
          color: colors[id]
        });
        id++;
      }
    }
  }

  handleKeyDown(e) {
    if (this.state !== 'player_turn') return;
    const num = parseInt(e.key);
    if (num >= 1 && num <= 9) {
      e.preventDefault();
      this.tapNode(num - 1);
    }
  }

  handlePointerDown(e) {
    if (this.state !== 'player_turn') return;
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    for (let i = 0; i < this.grid.length; i++) {
      const g = this.grid[i];
      if (mx >= g.x && mx <= g.x + g.w && my >= g.y && my <= g.y + g.h) {
        this.tapNode(i);
        break;
      }
    }
  }

  tapNode(index) {
    this.activeCell = index;
    if (this.sound) this.sound.click();

    const g = this.grid[index];
    for (let i = 0; i < 10; i++) {
      this.particles.push({
        x: g.x + g.w / 2,
        y: g.y + g.h / 2,
        vx: (Math.random() - 0.5) * 5,
        vy: (Math.random() - 0.5) * 5,
        color: g.color,
        life: 0.7
      });
    }

    setTimeout(() => {
      if (this.activeCell === index) this.activeCell = -1;
    }, 200);

    // Sequence check
    if (index === this.sequence[this.playerStep]) {
      this.playerStep++;
      if (this.playerStep >= this.sequence.length) {
        // Round Success!
        if (this.sound) this.sound.score();
        this.score += this.level * 100;
        this.level++;
        if (this.onScore) this.onScore(this.score);

        this.state = 'idle';
        setTimeout(() => {
          this.nextRound();
        }, 800);
      }
    } else {
      // Failed sequence
      this.fail();
    }
  }

  fail() {
    this.state = 'game_over';
    this.running = false;
    if (this.sound) this.sound.gameOver();
    setTimeout(() => {
      if (this.onGameOver) this.onGameOver(this.score);
    }, 500);
  }

  start() {
    if (this.animId) cancelAnimationFrame(this.animId);
    this.attachListeners();

    this.running = true;
    this.score = 0;
    this.level = 1;
    this.sequence = [];
    this.particles = [];

    if (this.onScore) this.onScore(0);
    this.nextRound();
    this.loop();
  }

  nextRound() {
    this.sequence.push(Math.floor(Math.random() * 9));
    this.playerStep = 0;
    this.state = 'demonstrating';
    this.demoIndex = 0;
    this.demoTimer = 25;
  }

  update() {
    if (this.state === 'demonstrating') {
      this.demoTimer--;
      if (this.demoTimer <= 0) {
        if (this.demoIndex < this.sequence.length) {
          this.activeCell = this.sequence[this.demoIndex];
          if (this.sound) this.sound.hover();
          this.demoIndex++;
          this.demoTimer = 28;
        } else {
          this.activeCell = -1;
          this.state = 'player_turn';
        }
      } else if (this.demoTimer === 10) {
        this.activeCell = -1;
      }
    }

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

    ctx.fillStyle = '#06070d';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Status Banner text
    ctx.save();
    ctx.fillStyle = '#fff';
    ctx.font = "bold 20px 'Space Grotesk', sans-serif";
    ctx.textAlign = 'center';
    const statusText =
      this.state === 'demonstrating'
        ? 'SCANNING CIPHER SEQUENCE...'
        : this.state === 'player_turn'
        ? `REPEAT SEQUENCE (${this.playerStep} / ${this.sequence.length})`
        : 'ENCRYPTION COMPROMISED';
    ctx.fillText(statusText, canvas.width / 2, 70);
    ctx.restore();

    // Draw 9 Terminal Nodes
    this.grid.forEach(g => {
      const isActive = this.activeCell === g.id;
      ctx.save();

      ctx.shadowColor = g.color;
      ctx.shadowBlur = isActive ? 28 : 8;

      ctx.fillStyle = isActive ? g.color : '#0f1422';
      ctx.strokeStyle = g.color;
      ctx.lineWidth = isActive ? 3 : 1.5;

      ctx.beginPath();
      ctx.roundRect(g.x, g.y, g.w, g.h, 14);
      ctx.fill();
      ctx.stroke();

      // Node Key indicator
      ctx.fillStyle = isActive ? '#06070d' : '#fff';
      ctx.font = "bold 24px 'Space Grotesk', sans-serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(g.key, g.x + g.w / 2, g.y + g.h / 2);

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
    if (this.running || this.particles.length > 0) {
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
