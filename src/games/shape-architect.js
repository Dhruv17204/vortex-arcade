// 110 — Shape Architect: Geometric Blueprint Fitting Puzzle (30 Stages)
export class ShapeArchitect {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.placed = 0; this.target = 5;
    this.cursor = { x: 480, y: 290, rot: 0 }; this.slots = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleClick = this.handleClick.bind(this);
  }
  getControls() { return 'WASD/Arrows: Move Shape | Space: Rotate | Enter/Click: Lock Piece | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.placed = 0; this.target = 4 + Math.floor(this.currentLevel * 0.35);
    this.cursor = { x: 480, y: 290, rot: 0 };
    this.slots = Array.from({ length: this.target }, (_, i) => ({ x: 220 + (i % 4) * 170, y: 180 + Math.floor(i / 4) * 150, rot: i % 4, filled: false }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.canvas?.addEventListener('click', this.handleClick); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.canvas?.removeEventListener('click', this.handleClick); this.listenersAttached = false; }
  handleClick(e) {
    if (!this.running || this.paused) return;
    const r = this.canvas.getBoundingClientRect();
    this.cursor.x = ((e.clientX - r.left) / r.width) * 960;
    this.cursor.y = ((e.clientY - r.top) / r.height) * 540;
    this.tryLock();
  }
  tryLock() {
    for (const s of this.slots) {
      if (!s.filled && Math.hypot(this.cursor.x - s.x, this.cursor.y - s.y) < 48) {
        s.filled = true; this.placed++; this.score += 200;
        if (this.sound) this.sound.coin();
        if (this.onScore) this.onScore(this.score);
        if (this.placed >= this.target) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
        return;
      }
    }
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.cursor.x = Math.max(80, this.cursor.x - 36);
    if (e.code === 'KeyD' || e.code === 'ArrowRight') this.cursor.x = Math.min(880, this.cursor.x + 36);
    if (e.code === 'KeyW' || e.code === 'ArrowUp') this.cursor.y = Math.max(90, this.cursor.y - 36);
    if (e.code === 'KeyS' || e.code === 'ArrowDown') this.cursor.y = Math.min(480, this.cursor.y + 36);
    if (e.code === 'Space') { this.cursor.rot = (this.cursor.rot + 1) % 4; if (this.sound) this.sound.hit(); }
    if (e.code === 'Enter') this.tryLock();
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  drawPiece(x, y, rot, fill, stroke) {
    const { ctx } = this; ctx.save(); ctx.translate(x, y); ctx.rotate(rot * Math.PI / 2);
    ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-26, -26); ctx.lineTo(26, -26); ctx.lineTo(26, 0); ctx.lineTo(0, 0); ctx.lineTo(0, 26); ctx.lineTo(-26, 26); ctx.closePath();
    ctx.fill(); ctx.stroke(); ctx.restore();
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(56,189,248,0.12)'; ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y < h; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    for (const s of this.slots) this.drawPiece(s.x, s.y, s.rot, s.filled ? 'rgba(16,185,129,0.7)' : 'rgba(56,189,248,0.14)', s.filled ? '#34d399' : '#38bdf8');
    this.drawPiece(this.cursor.x, this.cursor.y, this.cursor.rot, 'rgba(250,204,21,0.7)', '#fef08a');
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: SHAPE ARCHITECT`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`LOCKED: ${this.placed}/${this.target}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
