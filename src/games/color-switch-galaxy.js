// 457 — Color Switch Galaxy: Color-Matched Rotating Ring Pulse Arcade (30 Stages)
export class ColorSwitchGalaxy {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.targetGates = 4; this.gatesCleared = 0;
    this.ball = { y: 420, vy: 0, colorIdx: 0 }; this.ring = { y: 240, angle: 0 };
    this.colors = ['#ef4444', '#38bdf8', '#22c55e', '#fbbf24'];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleMouseDown = this.handleMouseDown.bind(this);
  }
  getControls() { return 'Space / Click: Pulse Upward through Matching Color | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetGates = 3 + Math.floor(this.currentLevel / 3); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() { this.score = 0; this.gatesCleared = 0; this.ball = { y: 420, vy: 0, colorIdx: 0 }; this.ring = { y: 220, angle: 0 }; }
  pulse() { if (!this.running || this.paused) return; this.ball.vy = -7.2; if (this.sound) this.sound.bounce(); }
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
  handleMouseDown() { this.pulse(); }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (e.code === 'Space') { e.preventDefault(); this.pulse(); }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    this.ball.vy += 0.32; this.ball.y = Math.min(480, this.ball.y + this.ball.vy);
    this.ring.angle += 0.03 + this.currentLevel * 0.002;
    if (this.ball.y < 140) {
      this.gatesCleared++; this.score += 150; if (this.onScore) this.onScore(this.score);
      this.ball.y = 420; this.ball.vy = 0; this.ball.colorIdx = (this.ball.colorIdx + 1) % 4;
      if (this.sound) this.sound.score();
      if (this.gatesCleared >= this.targetGates) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = this.colors[i]; ctx.lineWidth = 14; ctx.beginPath();
      ctx.arc(480, this.ring.y, 70, this.ring.angle + i * (Math.PI / 2), this.ring.angle + (i + 1) * (Math.PI / 2)); ctx.stroke();
    }
    ctx.fillStyle = this.colors[this.ball.colorIdx]; ctx.beginPath(); ctx.arc(480, this.ball.y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: COLOR SWITCH GALAXY`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`GATES: ${this.gatesCleared} / ${this.targetGates}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
