// 101 — Prism Blocks: Tactical Crystalline Polyomino Grid Puzzle (30 Stages)

const SHAPES = [
  { cells: [[0, 0]], color: '#38bdf8' },
  { cells: [[0, 0], [1, 0]], color: '#fbbf24' },
  { cells: [[0, 0], [0, 1]], color: '#34d399' },
  { cells: [[0, 0], [1, 0], [2, 0]], color: '#f472b6' },
  { cells: [[0, 0], [0, 1], [0, 2]], color: '#a78bfa' },
  { cells: [[0, 0], [1, 0], [0, 1], [1, 1]], color: '#fb7185' },
  { cells: [[0, 0], [1, 0], [1, 1]], color: '#60a5fa' },
  { cells: [[0, 0], [1, 0], [2, 0], [1, 1]], color: '#f59e0b' }
];

export class PrismBlocks {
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

    this.currentLevel = 1;
    this.score = 0;
    this.targetScore = 400;
    this.gridSize = 8;
    this.grid = [];
    this.tray = [];
    this.selectedTrayIdx = 0;
    this.cursor = { r: 3, c: 3 };
    this.particles = [];
    this.combo = 0;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleMouseDown = this.handleMouseDown.bind(this);
  }

  getControls() {
    return 'Mouse Click: Select Tray / Place Block | Arrows/WASD: Move Cursor | 1/2/3: Tray Piece | Space: Place | P: Pause | R: Restart';
  }

  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;
    this.onStageComplete = onStageComplete;
    this.attachListeners();
    this.setupStage();
  }

  setLevel(levelNum, profile) {
    this.currentLevel = Math.max(1, Math.min(30, levelNum || 1));
    this.targetScore = (profile && profile.targetScore) || (400 + (this.currentLevel - 1) * 120);
    this.setupStage();
  }

  setQuality(q) {
    this.quality = q || 'ULTRA';
  }

  togglePause() {
    this.paused = !this.paused;
  }

  setupStage() {
    this.grid = Array.from({ length: this.gridSize }, () => Array(this.gridSize).fill(null));
    // Pre-placed crystal blockers on stages >= 3
    const blockers = Math.min(8, Math.floor((this.currentLevel - 1) / 3));
    for (let i = 0; i < blockers; i++) {
      const r = (i * 3 + this.currentLevel) % this.gridSize;
      const c = (i * 5 + this.currentLevel * 2) % this.gridSize;
      this.grid[r][c] = '#64748b';
    }
    this.score = 0;
    this.combo = 0;
    this.particles = [];
    this.refillTray();
    this.selectedTrayIdx = 0;
  }

  refillTray() {
    this.tray = [];
    for (let i = 0; i < 3; i++) {
      const s = SHAPES[Math.floor(Math.random() * SHAPES.length)];
      this.tray.push({ cells: s.cells.map(([dc, dr]) => [dc, dr]), color: s.color, used: false });
    }
  }

  getBoardMetrics() {
    const w = this.canvas ? this.canvas.width : 960;
    const h = this.canvas ? this.canvas.height : 540;
    const cell = Math.min(46, Math.floor((h - 120) / this.gridSize));
    const boardW = cell * this.gridSize;
    const boardX = Math.floor((w - boardW) / 2) - 80;
    const boardY = 76;
    const trayX = boardX + boardW + 44;
    const trayY = boardY + 20;
    return { w, h, cell, boardX, boardY, boardW, trayX, trayY };
  }

  canPlace(piece, baseR, baseC) {
    if (!piece || piece.used) return false;
    for (const [dc, dr] of piece.cells) {
      const r = baseR + dr;
      const c = baseC + dc;
      if (r < 0 || r >= this.gridSize || c < 0 || c >= this.gridSize) return false;
      if (this.grid[r][c] !== null) return false;
    }
    return true;
  }

  hasAnyValidMove() {
    for (const piece of this.tray) {
      if (piece.used) continue;
      for (let r = 0; r < this.gridSize; r++) {
        for (let c = 0; c < this.gridSize; c++) {
          if (this.canPlace(piece, r, c)) return true;
        }
      }
    }
    return false;
  }

  placeSelectedAt(baseR, baseC) {
    const piece = this.tray[this.selectedTrayIdx];
    if (!this.canPlace(piece, baseR, baseC)) {
      if (this.sound) this.sound.hit();
      return false;
    }

    for (const [dc, dr] of piece.cells) {
      this.grid[baseR + dr][baseC + dc] = piece.color;
    }
    piece.used = true;
    this.score += piece.cells.length * 15;
    if (this.sound) this.sound.click();

    // Check full rows and columns
    const fullRows = [];
    const fullCols = [];
    for (let r = 0; r < this.gridSize; r++) {
      if (this.grid[r].every(cell => cell !== null)) fullRows.push(r);
    }
    for (let c = 0; c < this.gridSize; c++) {
      let full = true;
      for (let r = 0; r < this.gridSize; r++) {
        if (this.grid[r][c] === null) { full = false; break; }
      }
      if (full) fullCols.push(c);
    }

    const lines = fullRows.length + fullCols.length;
    const { cell, boardX, boardY } = this.getBoardMetrics();
    if (lines > 0) {
      this.combo++;
      const bonus = lines * 100 * lines + this.combo * 25;
      this.score += bonus;
      if (this.sound) this.sound.score();
      for (const r of fullRows) {
        for (let c = 0; c < this.gridSize; c++) {
          this.spawnShards(boardX + c * cell + cell / 2, boardY + r * cell + cell / 2, this.grid[r][c]);
          this.grid[r][c] = null;
        }
      }
      for (const c of fullCols) {
        for (let r = 0; r < this.gridSize; r++) {
          if (this.grid[r][c]) {
            this.spawnShards(boardX + c * cell + cell / 2, boardY + r * cell + cell / 2, this.grid[r][c]);
          }
          this.grid[r][c] = null;
        }
      }
    } else {
      this.combo = 0;
    }

    if (this.onScore) this.onScore(this.score);

    // Advance tray selection or refill
    if (this.tray.every(p => p.used)) {
      this.refillTray();
      this.selectedTrayIdx = 0;
    } else {
      const nextIdx = this.tray.findIndex(p => !p.used);
      if (nextIdx >= 0) this.selectedTrayIdx = nextIdx;
    }

    if (this.score >= this.targetScore) {
      this.running = false;
      const stars = this.score >= this.targetScore * 1.4 ? 3 : 2;
      if (this.onStageComplete) this.onStageComplete(this.score, stars, this.currentLevel);
      return true;
    }

    if (!this.hasAnyValidMove()) {
      this.running = false;
      if (this.onGameOver) this.onGameOver(this.score);
    }
    return true;
  }

  spawnShards(x, y, color) {
    const count = this.quality === 'LOW' ? 3 : 7;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1.5 + Math.random() * 3.5;
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 24, maxLife: 24, color: color || '#38bdf8' });
    }
  }

  attachListeners() {
    if (this.listenersAttached) return;
    window.addEventListener('keydown', this.handleKeyDown);
    if (this.canvas) {
      this.canvas.addEventListener('mousemove', this.handleMouseMove);
      this.canvas.addEventListener('mousedown', this.handleMouseDown);
    }
    this.listenersAttached = true;
  }

  detachListeners() {
    if (!this.listenersAttached) return;
    window.removeEventListener('keydown', this.handleKeyDown);
    if (this.canvas) {
      this.canvas.removeEventListener('mousemove', this.handleMouseMove);
      this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    }
    this.listenersAttached = false;
  }

  handleMouseMove(e) {
    if (!this.canvas || !this.running || this.paused) return;
    const rect = this.canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / (rect.width || 1)) * this.canvas.width;
    const my = ((e.clientY - rect.top) / (rect.height || 1)) * this.canvas.height;
    const { cell, boardX, boardY, boardW } = this.getBoardMetrics();
    if (mx >= boardX && mx < boardX + boardW && my >= boardY && my < boardY + boardW) {
      this.cursor.c = Math.floor((mx - boardX) / cell);
      this.cursor.r = Math.floor((my - boardY) / cell);
    }
  }

  handleMouseDown(e) {
    if (!this.canvas || !this.running || this.paused) return;
    const rect = this.canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / (rect.width || 1)) * this.canvas.width;
    const my = ((e.clientY - rect.top) / (rect.height || 1)) * this.canvas.height;
    const { cell, boardX, boardY, boardW, trayX, trayY } = this.getBoardMetrics();

    if (mx >= boardX && mx < boardX + boardW && my >= boardY && my < boardY + boardW) {
      const c = Math.floor((mx - boardX) / cell);
      const r = Math.floor((my - boardY) / cell);
      this.cursor = { r, c };
      this.placeSelectedAt(r, c);
      return;
    }

    if (mx >= trayX && mx <= trayX + 140) {
      for (let i = 0; i < 3; i++) {
        const py = trayY + i * 110;
        if (my >= py && my <= py + 96 && !this.tray[i].used) {
          this.selectedTrayIdx = i;
          if (this.sound) this.sound.click();
          break;
        }
      }
    }
  }

  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;

    if (e.code === 'ArrowUp' || e.code === 'KeyW') this.cursor.r = Math.max(0, this.cursor.r - 1);
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') this.cursor.r = Math.min(this.gridSize - 1, this.cursor.r + 1);
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.cursor.c = Math.max(0, this.cursor.c - 1);
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') this.cursor.c = Math.min(this.gridSize - 1, this.cursor.c + 1);
    else if (e.code === 'Digit1' && !this.tray[0]?.used) this.selectedTrayIdx = 0;
    else if (e.code === 'Digit2' && !this.tray[1]?.used) this.selectedTrayIdx = 1;
    else if (e.code === 'Digit3' && !this.tray[2]?.used) this.selectedTrayIdx = 2;
    else if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      this.placeSelectedAt(this.cursor.r, this.cursor.c);
    }
  }

  start() {
    this.running = true;
    this.paused = false;
    this.loop();
  }

  restart() {
    this.paused = false;
    this.setupStage();
    this.attachListeners();
    this.running = true;
    if (!this.animId) this.loop();
  }

  update() {
    if (!this.running || this.paused) return;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.life--;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
  }

  draw() {
    const { ctx, canvas } = this;
    const { w, h, cell, boardX, boardY, boardW, trayX, trayY } = this.getBoardMetrics();

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    // Board frame
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(boardX - 8, boardY - 8, boardW + 16, boardW + 16);

    for (let r = 0; r < this.gridSize; r++) {
      for (let c = 0; c < this.gridSize; c++) {
        const x = boardX + c * cell;
        const y = boardY + r * cell;
        ctx.fillStyle = this.grid[r][c] || '#0b1220';
        ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
        if (this.grid[r][c]) {
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.fillRect(x + 4, y + 4, cell - 12, 6);
        }
      }
    }

    // Ghost placement preview
    const sel = this.tray[this.selectedTrayIdx];
    if (sel && !sel.used) {
      const valid = this.canPlace(sel, this.cursor.r, this.cursor.c);
      ctx.save();
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = valid ? sel.color : '#ef4444';
      for (const [dc, dr] of sel.cells) {
        const rr = this.cursor.r + dr;
        const cc = this.cursor.c + dc;
        if (rr >= 0 && rr < this.gridSize && cc >= 0 && cc < this.gridSize) {
          ctx.fillRect(boardX + cc * cell + 3, boardY + rr * cell + 3, cell - 6, cell - 6);
        }
      }
      ctx.restore();
    }

    // Tray
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText('PRISM TRAY [1-3]', trayX, trayY - 8);
    for (let i = 0; i < 3; i++) {
      const py = trayY + i * 110;
      const p = this.tray[i];
      ctx.fillStyle = i === this.selectedTrayIdx ? '#334155' : '#1e293b';
      ctx.fillRect(trayX, py, 130, 94);
      ctx.strokeStyle = i === this.selectedTrayIdx ? '#fbbf24' : '#475569';
      ctx.strokeRect(trayX, py, 130, 94);
      if (p && !p.used) {
        ctx.fillStyle = p.color;
        for (const [dc, dr] of p.cells) {
          ctx.fillRect(trayX + 24 + dc * 24, py + 22 + dr * 24, 20, 20);
        }
      }
    }

    // Particles
    for (const pt of this.particles) {
      ctx.globalAlpha = pt.life / pt.maxLife;
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - 3, pt.y - 3, 6, 6);
    }
    ctx.globalAlpha = 1;

    // HUD
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel}/30: PRISM BLOCKS`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`SCORE: ${this.score} / ${this.targetScore}   |   COMBO: x${Math.max(1, this.combo)}`, 20, 52);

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
