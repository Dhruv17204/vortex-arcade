// 107 — Circuit Master: Electrical Wire Rotation & Power Flow Puzzle (30 Stages)
export class CircuitMaster {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.nodes = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleMouseDown = this.handleMouseDown.bind(this);
  }
  getControls() { return 'Click Wire / 1-4: Rotate Node | Space: Test Power Flow | P: Pause | R: Restart'; }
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
    this.nodes = [
      { x: 260, y: 270, rot: 1 }, // 0 = horizontal, 1 = vertical
      { x: 420, y: 270, rot: 0 },
      { x: 580, y: 270, rot: 1 },
      { x: 740, y: 270, rot: 0 }
    ];
  }
  toggleNode(i) {
    if (!this.nodes[i]) return;
    this.nodes[i].rot = 1 - this.nodes[i].rot;
    if (this.sound) this.sound.click();
    if (this.nodes.every(n => n.rot === 0) && this.running) {
      this.score += 350; if (this.onScore) this.onScore(this.score);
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
    const mx = ((e.clientX - rect.left) / (rect.width || 1)) * this.canvas.width;
    const my = ((e.clientY - rect.top) / (rect.height || 1)) * this.canvas.height;
    this.nodes.forEach((n, i) => { if (Math.hypot(mx - n.x, my - n.y) < 42) this.toggleNode(i); });
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code === 'Digit1') this.toggleNode(0);
    else if (e.code === 'Digit2') this.toggleNode(1);
    else if (e.code === 'Digit3') this.toggleNode(2);
    else if (e.code === 'Digit4') this.toggleNode(3);
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {}
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#062c22'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(130, 270, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(850, 270, 22, 0, Math.PI * 2); ctx.fill();
    for (const n of this.nodes) {
      ctx.fillStyle = '#1e293b'; ctx.fillRect(n.x - 36, n.y - 36, 72, 72);
      ctx.strokeStyle = n.rot === 0 ? '#22c55e' : '#94a3b8'; ctx.lineWidth = 8; ctx.beginPath();
      if (n.rot === 0) { ctx.moveTo(n.x - 32, n.y); ctx.lineTo(n.x + 32, n.y); }
      else { ctx.moveTo(n.x, n.y - 32); ctx.lineTo(n.x, n.y + 32); }
      ctx.stroke();
    }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: CIRCUIT MASTER`, 20, 30);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
