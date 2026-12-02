// 461 — Balloon Pop World: Dart Launcher & Combo Pop Arcade (30 Stages)
export class BalloonPopWorld {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.targetScore = 900; this.balloons = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleClick = this.handleClick.bind(this);
  }
  getControls() { return 'Click Balloon / Space: Pop Balloons | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.targetScore = 800 + this.currentLevel * 150;
    const cols = ['#f43f5e', '#38bdf8', '#facc15', '#34d399', '#a855f7'];
    this.balloons = Array.from({ length: 7 }, (_, i) => ({ x: 110 + i * 120, y: 490 - (i % 3) * 60, vy: -1.6 - (i % 3) * 0.4 - this.currentLevel * 0.04, color: cols[i % cols.length] }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.canvas?.addEventListener('click', this.handleClick); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.canvas?.removeEventListener('click', this.handleClick); this.listenersAttached = false; }
  pop(b) {
    this.score += 120; b.y = 540; b.x = 90 + Math.random() * 780;
    if (this.sound) this.sound.coin();
  }
  handleClick(e) {
    if (!this.running || this.paused) return;
    const r = this.canvas.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / r.width) * 960, my = ((e.clientY - r.top) / r.height) * 540;
    for (const b of this.balloons) if (Math.hypot(mx - b.x, my - b.y) < 32) { this.pop(b); break; }
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Space' && !this.paused && this.balloons.length > 0) this.pop(this.balloons[Math.floor(Math.random() * this.balloons.length)]);
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    for (const b of this.balloons) { b.y += b.vy; if (b.y < 60) { b.y = 540; b.x = 90 + Math.random() * 780; } }
    if (this.onScore) this.onScore(this.score);
    if (this.score >= this.targetScore) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0c4a6e'; ctx.fillRect(0, 0, w, h);
    for (const b of this.balloons) {
      ctx.fillStyle = b.color; ctx.beginPath(); ctx.ellipse(b.x, b.y, 18, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.moveTo(b.x, b.y + 22); ctx.lineTo(b.x, b.y + 42); ctx.stroke();
    }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: BALLOON POP WORLD`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`SCORE: ${this.score}/${this.targetScore}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
