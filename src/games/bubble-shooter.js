// Bubble Shooter - Hexagonal Cluster Physics Matcher with 30 Levels
export class BubbleShooter {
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

    // Cannon & Aiming
    this.cannonX = 480;
    this.cannonY = 500;
    this.aimAngle = -Math.PI / 2;

    // Bubble Grid (Rows 0-9, Cols 0-15)
    this.grid = [];
    this.cols = 16;
    this.rows = 11;
    this.radius = 18;
    this.colors = ['#e05252', '#38bdf8', '#10b981', '#f59e0b', '#a855f7'];

    // Active Shooting Bubble
    this.activeBubble = null;
    this.nextColor = '#e05252';

    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleClick = this.handleClick.bind(this);
  }

  getControls() {
    return 'Mouse: Aim Rotating Cannon | Left Click: Launch Colored Bubble';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.attachListeners();
    this.initGrid();
    this.prepareNextBubble();
  }

  setLevel(levelNum, profile) {
    this.currentLevel = levelNum;
    this.initGrid();
  }

  initGrid() {
    this.grid = [];
    const filledRows = Math.min(8, 4 + Math.floor(this.currentLevel / 4));
    for (let r = 0; r < this.rows; r++) {
      this.grid[r] = [];
      const numCols = r % 2 === 0 ? this.cols : this.cols - 1;
      for (let c = 0; c < numCols; c++) {
        if (r < filledRows) {
          const randColor = this.colors[Math.floor(Math.random() * Math.min(this.colors.length, 3 + Math.floor(this.currentLevel / 6)))];
          this.grid[r][c] = randColor;
        } else {
          this.grid[r][c] = null;
        }
      }
    }
  }

  prepareNextBubble() {
    this.activeColor = this.nextColor;
    this.nextColor = this.colors[Math.floor(Math.random() * this.colors.length)];
  }

  attachListeners() {
    if (this.listenersAttached) return;
    if (this.canvas) {
      this.canvas.addEventListener('mousemove', this.handleMouseMove);
      this.canvas.addEventListener('click', this.handleClick);
    }
    this.listenersAttached = true;
  }

  detachListeners() {
    if (!this.listenersAttached) return;
    if (this.canvas) {
      this.canvas.removeEventListener('mousemove', this.handleMouseMove);
      this.canvas.removeEventListener('click', this.handleClick);
    }
    this.listenersAttached = false;
  }

  handleMouseMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (this.canvas.width / rect.width);
    const my = (e.clientY - rect.top) * (this.canvas.height / rect.height);

    // Limit aim upwards
    const angle = Math.atan2(my - this.cannonY, mx - this.cannonX);
    if (angle < -0.2 && angle > -Math.PI + 0.2) {
      this.aimAngle = angle;
    }
  }

  handleClick() {
    if (!this.running || this.activeBubble) return;

    this.activeBubble = {
      x: this.cannonX,
      y: this.cannonY,
      vx: Math.cos(this.aimAngle) * 14,
      vy: Math.sin(this.aimAngle) * 14,
      color: this.activeColor
    };
    if (this.sound) this.sound.bubble();
    this.prepareNextBubble();
  }

  start() {
    this.running = true;
    this.loop();
  }

  restart() {
    this.score = 0;
    this.activeBubble = null;
    this.initGrid();
    this.prepareNextBubble();
    this.attachListeners();
    this.running = true;
  }

  getBubblePos(r, c) {
    const xOffset = r % 2 === 0 ? 0 : this.radius;
    const startX = 240 + this.radius;
    const startY = 40 + this.radius;
    return {
      x: startX + xOffset + c * (this.radius * 2),
      y: startY + r * (this.radius * 1.73)
    };
  }

  update() {
    if (!this.running) return;

    if (this.activeBubble) {
      this.activeBubble.x += this.activeBubble.vx;
      this.activeBubble.y += this.activeBubble.vy;

      // Wall bounce
      const leftBound = 240 + this.radius;
      const rightBound = 720 - this.radius;
      if (this.activeBubble.x <= leftBound || this.activeBubble.x >= rightBound) {
        this.activeBubble.vx *= -1;
        if (this.sound) this.sound.bounce();
      }

      // Check collision with ceiling
      if (this.activeBubble.y <= 40 + this.radius) {
        this.snapBubbleToGrid(this.activeBubble);
        this.activeBubble = null;
        return;
      }

      // Check collision with existing grid bubbles
      for (let r = 0; r < this.rows; r++) {
        const numCols = r % 2 === 0 ? this.cols : this.cols - 1;
        for (let c = 0; c < numCols; c++) {
          if (this.grid[r][c]) {
            const pos = this.getBubblePos(r, c);
            const dist = Math.hypot(this.activeBubble.x - pos.x, this.activeBubble.y - pos.y);
            if (dist < this.radius * 1.85) {
              this.snapBubbleToGrid(this.activeBubble);
              this.activeBubble = null;
              return;
            }
          }
        }
      }
    }
  }

  snapBubbleToGrid(b) {
    // Find closest valid cell
    let closestR = 0, closestC = 0, minDist = Infinity;
    for (let r = 0; r < this.rows; r++) {
      const numCols = r % 2 === 0 ? this.cols : this.cols - 1;
      for (let c = 0; c < numCols; c++) {
        if (!this.grid[r][c]) {
          const pos = this.getBubblePos(r, c);
          const dist = Math.hypot(b.x - pos.x, b.y - pos.y);
          if (dist < minDist) {
            minDist = dist;
            closestR = r;
            closestC = c;
          }
        }
      }
    }

    this.grid[closestR][closestC] = b.color;

    // Find connected cluster of matching color
    const cluster = this.findMatchingCluster(closestR, closestC, b.color);
    if (cluster.length >= 3) {
      cluster.forEach(([r, c]) => {
        this.grid[r][c] = null;
      });
      this.score += cluster.length * 100;
      if (this.sound) this.sound.levelUp();
      if (this.onScore) this.onScore(this.score);
    } else {
      if (this.sound) this.sound.impact();
    }

    // Check game over (reached bottom)
    for (let c = 0; c < this.cols; c++) {
      if (this.grid[this.rows - 1][c]) {
        this.running = false;
        if (this.onGameOver) this.onGameOver(this.score);
        return;
      }
    }
  }

  findMatchingCluster(startR, startC, targetColor) {
    const visited = new Set();
    const cluster = [];
    const queue = [[startR, startC]];
    visited.add(`${startR},${startC}`);

    while (queue.length > 0) {
      const [r, c] = queue.shift();
      cluster.push([r, c]);

      const neighbors = this.getNeighbors(r, c);
      neighbors.forEach(([nr, nc]) => {
        const key = `${nr},${nc}`;
        if (!visited.has(key) && this.grid[nr] && this.grid[nr][nc] === targetColor) {
          visited.add(key);
          queue.push([nr, nc]);
        }
      });
    }

    return cluster;
  }

  getNeighbors(r, c) {
    const isEven = r % 2 === 0;
    const deltas = isEven ? [
      [-1, -1], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 0]
    ] : [
      [-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0], [1, 1]
    ];
    return deltas.map(([dr, dc]) => [r + dr, c + dc]).filter(([nr, nc]) => nr >= 0 && nr < this.rows && nc >= 0 && nc < (nr % 2 === 0 ? this.cols : this.cols - 1));
  }

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    // Dark Studio Background
    ctx.fillStyle = '#07090e';
    ctx.fillRect(0, 0, w, h);

    // Playfield Chamber (240 to 720)
    ctx.fillStyle = '#11151d';
    ctx.fillRect(240, 30, 480, h - 30);
    ctx.strokeStyle = '#d6a85f';
    ctx.lineWidth = 2;
    ctx.strokeRect(240, 30, 480, h - 30);

    // Draw Grid Bubbles
    for (let r = 0; r < this.rows; r++) {
      const numCols = r % 2 === 0 ? this.cols : this.cols - 1;
      for (let c = 0; c < numCols; c++) {
        const color = this.grid[r][c];
        if (color) {
          const pos = this.getBubblePos(r, c);
          this.drawBubble(pos.x, pos.y, color);
        }
      }
    }

    // Draw Trajectory Guideline
    ctx.save();
    ctx.strokeStyle = 'rgba(214, 168, 95, 0.4)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(this.cannonX, this.cannonY);
    ctx.lineTo(this.cannonX + Math.cos(this.aimAngle) * 300, this.cannonY + Math.sin(this.aimAngle) * 300);
    ctx.stroke();
    ctx.restore();

    // Draw Active Moving Bubble
    if (this.activeBubble) {
      this.drawBubble(this.activeBubble.x, this.activeBubble.y, this.activeBubble.color);
    }

    // Draw Cannon Mechanism
    ctx.save();
    ctx.translate(this.cannonX, this.cannonY);
    ctx.rotate(this.aimAngle);
    ctx.fillStyle = '#475569';
    ctx.roundRect(0, -8, 45, 16, 4);
    ctx.fill();
    ctx.restore();

    // Loaded Bubble
    this.drawBubble(this.cannonX, this.cannonY, this.activeColor);

    // Next Bubble in Magazine
    ctx.fillStyle = '#9ca3af';
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillText('NEXT:', this.cannonX - 70, this.cannonY + 4);
    this.drawBubble(this.cannonX - 45, this.cannonY, this.nextColor, 12);

    // HUD (Score, Stage)
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel} / 30`, 24, 45);

    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.fillStyle = '#d6a85f';
    ctx.fillText(`SCORE: ${this.score}`, 24, 75);
  }

  drawBubble(x, y, color, r = this.radius) {
    const { ctx } = this;
    const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.3, color);
    grad.addColorStop(1, '#0f172a');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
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
