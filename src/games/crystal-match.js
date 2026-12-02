// 104 — Crystal Match: Cascade Match-3 Gemstone Vault Puzzle (30 Stages)
const GEMS = ['#ef4444', '#38bdf8', '#22c55e', '#fbbf24', '#a855f7', '#f472b6'];

export class CrystalMatch {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.targetScore = 450; this.moves = 20;
    this.size = 8; this.grid = []; this.selected = null; this.cursor = { r: 3, c: 3 };
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleMouseDown = this.handleMouseDown.bind(this);
  }
  getControls() { return 'Mouse Click: Swap Adjacent Crystals | Arrows/WASD + Space: Select/Swap | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, profile) {
    this.currentLevel = Math.max(1, Math.min(30, lvl || 1));
    this.targetScore = (profile && profile.targetScore) || (450 + (this.currentLevel - 1) * 110);
    this.setupStage();
  }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.moves = Math.max(12, 24 - Math.floor(this.currentLevel / 3)); this.selected = null;
    const gemCount = Math.min(GEMS.length, 4 + Math.floor(this.currentLevel / 8));
    this.grid = Array.from({ length: this.size }, (_, r) =>
      Array.from({ length: this.size }, (_, c) => (r * 3 + c * 2 + this.currentLevel) % gemCount)
    );
  }
  trySwap(r1, c1, r2, c2) {
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return false;
    const tmp = this.grid[r1][c1]; this.grid[r1][c1] = this.grid[r2][c2]; this.grid[r2][c2] = tmp;
    this.moves--;
    const matched = this.resolveMatches();
    if (!matched) {
      this.grid[r2][c2] = this.grid[r1][c1]; this.grid[r1][c1] = tmp;
      if (this.sound) this.sound.impact();
    } else {
      if (this.sound) this.sound.score();
    }
    if (this.score >= this.targetScore) {
      this.running = false; if (this.sound) this.sound.levelUp();
      if (this.onStageComplete) this.onStageComplete(this.score, this.moves >= 5 ? 3 : 2, this.currentLevel);
    } else if (this.moves <= 0) {
      this.running = false; if (this.onGameOver) this.onGameOver(this.score);
    }
    return matched;
  }
  resolveMatches() {
    const clear = Array.from({ length: this.size }, () => Array(this.size).fill(false));
    let any = false;
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size - 2; c++) {
        const v = this.grid[r][c];
        if (v === this.grid[r][c + 1] && v === this.grid[r][c + 2]) {
          clear[r][c] = clear[r][c + 1] = clear[r][c + 2] = true; any = true;
        }
      }
    }
    for (let c = 0; c < this.size; c++) {
      for (let r = 0; r < this.size - 2; r++) {
        const v = this.grid[r][c];
        if (v === this.grid[r + 1][c] && v === this.grid[r + 2][c]) {
          clear[r][c] = clear[r + 1][c] = clear[r + 2][c] = true; any = true;
        }
      }
    }
    if (!any) return false;
    let clearedCount = 0;
    const gemCount = Math.min(GEMS.length, 4 + Math.floor(this.currentLevel / 8));
    for (let c = 0; c < this.size; c++) {
      const col = [];
      for (let r = this.size - 1; r >= 0; r--) {
        if (!clear[r][c]) col.push(this.grid[r][c]);
        else clearedCount++;
      }
      while (col.length < this.size) col.push(Math.floor(Math.random() * gemCount));
      for (let r = 0; r < this.size; r++) this.grid[this.size - 1 - r][c] = col[r];
    }
    this.score += clearedCount * 35;
    if (this.onScore) this.onScore(this.score);
    return true;
  }
  attachListeners() {
    if (this.listenersAttached) return;
    window.addEventListener('keydown', this.handleKeyDown);
    if (this.canvas) this.canvas.addEventListener('mousedown', this.handleMouseDown);
    this.listenersAttached = true;
  }
  detachListeners() {
    if (!this.listenersAttached) return;
    window.removeEventListener('keydown', this.handleKeyDown);
    if (this.canvas) this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    this.listenersAttached = false;
  }
  handleMouseDown(e) {
    if (!this.canvas || !this.running || this.paused) return;
    const rect = this.canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / (rect.width || 1)) * this.canvas.width;
    const my = ((e.clientY - rect.top) / (rect.height || 1)) * this.canvas.height;
    const cell = 52, bx = (this.canvas.width - cell * this.size) / 2, by = 80;
    if (mx >= bx && mx < bx + cell * this.size && my >= by && my < by + cell * this.size) {
      const c = Math.floor((mx - bx) / cell), r = Math.floor((my - by) / cell);
      if (!this.selected) { this.selected = { r, c }; if (this.sound) this.sound.click(); }
      else { this.trySwap(this.selected.r, this.selected.c, r, c); this.selected = null; }
    }
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') this.cursor.r = Math.max(0, this.cursor.r - 1);
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') this.cursor.r = Math.min(this.size - 1, this.cursor.r + 1);
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.cursor.c = Math.max(0, this.cursor.c - 1);
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') this.cursor.c = Math.min(this.size - 1, this.cursor.c + 1);
    else if (e.code === 'Space') {
      e.preventDefault();
      if (!this.selected) { this.selected = { ...this.cursor }; if (this.sound) this.sound.click(); }
      else { this.trySwap(this.selected.r, this.selected.c, this.cursor.r, this.cursor.c); this.selected = null; }
    }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {}
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height, cell = 52;
    const bx = (w - cell * this.size) / 2, by = 80;
    ctx.fillStyle = '#140f24'; ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        const x = bx + c * cell, y = by + r * cell;
        ctx.fillStyle = '#1e1b3a'; ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
        ctx.fillStyle = GEMS[this.grid[r][c]];
        ctx.beginPath(); ctx.moveTo(x + cell / 2, y + 8); ctx.lineTo(x + cell - 8, y + cell / 2); ctx.lineTo(x + cell / 2, y + cell - 8); ctx.lineTo(x + 8, y + cell / 2); ctx.closePath(); ctx.fill();
        if (this.selected && this.selected.r === r && this.selected.c === c) {
          ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3; ctx.strokeRect(x + 3, y + 3, cell - 6, cell - 6);
        }
      }
    }
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.strokeRect(bx + this.cursor.c * cell + 3, by + this.cursor.r * cell + 3, cell - 6, cell - 6);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel}/30: CRYSTAL MATCH`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#fde047';
    ctx.fillText(`SCORE: ${this.score} / ${this.targetScore}  |  MOVES: ${this.moves}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
