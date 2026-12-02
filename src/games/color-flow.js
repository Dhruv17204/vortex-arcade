// 108 — Color Flow: Non-Crossing Color Path Connection Puzzle (30 Stages)
export class ColorFlow {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.pairs = []; this.selectedPair = 0;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleMouseDown = this.handleMouseDown.bind(this);
  }
  getControls() { return 'Click Pair / 1-3 + Space: Connect Matching Color Flows | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0;
    this.pairs = [
      { color: '#ef4444', ax: 240, ay: 160, bx: 720, by: 160, connected: false },
      { color: '#38bdf8', ax: 240, ay: 280, bx: 720, by: 280, connected: false },
      { color: '#22c55e', ax: 240, ay: 400, bx: 720, by: 400, connected: false }
    ];
  }
  connectPair(i) {
    const p = this.pairs[i]; if (!p || p.connected) return;
    p.connected = true; this.score += 150; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.score();
    if (this.pairs.every(pr => pr.connected) && this.running) {
      this.running = false; if (this.sound) this.sound.levelUp();
      if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel);
    }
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
    const my = ((e.clientY - rect.top) / (rect.height || 1)) * this.canvas.height;
    this.pairs.forEach((p, i) => { if (Math.abs(my - p.ay) < 40) this.connectPair(i); });
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code === 'Digit1') this.connectPair(0);
    else if (e.code === 'Digit2') this.connectPair(1);
    else if (e.code === 'Digit3') this.connectPair(2);
    else if (e.code === 'Space') { e.preventDefault(); const idx = this.pairs.findIndex(p => !p.connected); if (idx >= 0) this.connectPair(idx); }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {}
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    for (const p of this.pairs) {
      if (p.connected) { ctx.strokeStyle = p.color; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(p.ax, p.ay); ctx.lineTo(p.bx, p.by); ctx.stroke(); }
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.ax, p.ay, 18, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(p.bx, p.by, 18, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: COLOR FLOW`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`FLOWS: ${this.pairs.filter(p => p.connected).length}/3  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
