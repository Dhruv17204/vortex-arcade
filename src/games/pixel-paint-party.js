// 408 — Pixel Paint Party: Cooperative Pixel Pattern Painting (30 Stages)
export class PixelPaintParty {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.target = []; this.board = []; this.cursor = { r: 2, c: 2 };
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleMouseDown = this.handleMouseDown.bind(this);
  }
  getControls() { return 'Click / Arrows+Space: Paint Matching Pixels | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.board = Array.from({ length: 6 }, () => Array(6).fill(0));
    this.target = Array.from({ length: 6 }, (_, r) => Array.from({ length: 6 }, (_, c) => ((r + c + this.currentLevel) % 3 === 0 ? 1 : 0)));
  }
  paint(r, c) {
    if (this.board[r][c] === 1 || this.target[r][c] !== 1) return;
    this.board[r][c] = 1; this.score += 50; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.click();
    let done = true;
    for (let rr = 0; rr < 6; rr++) for (let cc = 0; cc < 6; cc++) if (this.target[rr][cc] === 1 && this.board[rr][cc] !== 1) done = false;
    if (done && this.running) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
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
    const cell = 56, bx = (this.canvas.width - cell * 6) / 2, by = 100;
    if (mx >= bx && mx < bx + cell * 6 && my >= by && my < by + cell * 6) {
      this.paint(Math.floor((my - by) / cell), Math.floor((mx - bx) / cell));
    }
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') this.cursor.r = Math.max(0, this.cursor.r - 1);
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') this.cursor.r = Math.min(5, this.cursor.r + 1);
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.cursor.c = Math.max(0, this.cursor.c - 1);
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') this.cursor.c = Math.min(5, this.cursor.c + 1);
    else if (e.code === 'Space') { e.preventDefault(); this.paint(this.cursor.r, this.cursor.c); }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {}
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height, cell = 56, bx = (w - cell * 6) / 2, by = 100;
    ctx.fillStyle = '#1e1b4b'; ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
      ctx.fillStyle = this.board[r][c] === 1 ? '#38bdf8' : (this.target[r][c] === 1 ? '#334155' : '#0f172a');
      ctx.fillRect(bx + c * cell + 2, by + r * cell + 2, cell - 4, cell - 4);
    }
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3; ctx.strokeRect(bx + this.cursor.c * cell + 2, by + this.cursor.r * cell + 2, cell - 4, cell - 4);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: PIXEL PAINT PARTY`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
