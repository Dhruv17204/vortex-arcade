// 115 — Sudoku Galaxy: Cosmic Digit Grid Logic (30 Stages)
export class SudokuGalaxy {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.cells = []; this.selected = 0;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleClick = this.handleClick.bind(this);
  }
  getControls() { return 'A/D/W/S: Select Cell | 1-4 / Space / Click: Cycle Digit | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.selected = 0;
    const sol = [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1];
    this.cells = sol.map((target, i) => ({
      target, val: (i + this.currentLevel) % 3 === 0 ? 0 : target,
      fixed: (i + this.currentLevel) % 3 !== 0,
      x: 340 + (i % 4) * 76, y: 150 + Math.floor(i / 4) * 76
    }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.canvas?.addEventListener('click', this.handleClick); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.canvas?.removeEventListener('click', this.handleClick); this.listenersAttached = false; }
  setCell(idx, v) {
    const c = this.cells[idx]; if (!c || c.fixed) return;
    c.val = v; if (c.val === c.target) { this.score += 150; if (this.sound) this.sound.coin(); } else if (this.sound) this.sound.hit();
    if (this.onScore) this.onScore(this.score);
    if (this.cells.every(x => x.val === x.target)) { this.score += 500; if (this.onScore) this.onScore(this.score); this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  handleClick(e) {
    if (!this.running || this.paused) return;
    const r = this.canvas.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / r.width) * 960, my = ((e.clientY - r.top) / r.height) * 540;
    for (let i = 0; i < this.cells.length; i++) {
      const c = this.cells[i];
      if (Math.abs(mx - c.x) < 34 && Math.abs(my - c.y) < 34) { this.selected = i; this.setCell(i, (c.val % 4) + 1); break; }
    }
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.selected = (this.selected + 15) % 16;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') this.selected = (this.selected + 1) % 16;
    if (e.code === 'KeyW' || e.code === 'ArrowUp') this.selected = (this.selected + 12) % 16;
    if (e.code === 'KeyS' || e.code === 'ArrowDown') this.selected = (this.selected + 4) % 16;
    if (e.code === 'Space') this.setCell(this.selected, (this.cells[this.selected].val % 4) + 1);
    if (e.code >= 'Digit1' && e.code <= 'Digit4') this.setCell(this.selected, Number(e.code.slice(-1)));
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < this.cells.length; i++) {
      const c = this.cells[i];
      ctx.fillStyle = i === this.selected ? '#0284c7' : (c.fixed ? '#1e293b' : '#334155');
      ctx.fillRect(c.x - 32, c.y - 32, 64, 64);
      ctx.fillStyle = c.val === c.target ? '#34d399' : '#facc15';
      ctx.font = '800 24px "Syne", sans-serif'; ctx.fillText(c.val ? String(c.val) : '?', c.x - 8, c.y + 8);
    }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: SUDOKU GALAXY`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`SOLVED: ${this.cells.filter(c => c.val === c.target).length}/16  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
