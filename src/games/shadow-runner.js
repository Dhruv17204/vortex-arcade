// 261 — Shadow Runner: Neon Rooftop Silhouette Runner (30 Stages)
export class ShadowRunner {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.distance = 0; this.targetDistance = 1600;
    this.runner = { x: 180, y: 390, vy: 0, grounded: true }; this.gates = [];
    this.handleKeyDown = this.handleKeyDown.bind(this);
  }
  getControls() { return 'Space / W / Up: Rooftop Jump | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, p) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetDistance = (p && p.targetDistance) || (1600 + (this.currentLevel - 1) * 140); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.distance = 0; this.score = 0; this.runner = { x: 180, y: 390, vy: 0, grounded: true };
    this.gates = Array.from({ length: 3 }, (_, i) => ({ x: 640 + i * 320, h: 36 + (i % 2) * 18 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.listenersAttached = false; }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if ((e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') && !this.paused && this.runner.grounded) {
      this.runner.vy = -12.5; this.runner.grounded = false; if (this.sound) this.sound.hit();
    }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const r = this.runner, sp = 6.5 + this.currentLevel * 0.16;
    r.vy += 0.65; r.y += r.vy;
    if (r.y >= 390) { r.y = 390; r.vy = 0; r.grounded = true; }
    for (const g of this.gates) {
      g.x -= sp;
      if (g.x < -30) { g.x = 980 + Math.random() * 140; this.score += 100; }
      if (Math.abs(r.x - g.x) < 20 && r.y + 20 > 420 - g.h) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); return; }
    }
    this.distance += sp * 0.65; this.score += 2;
    if (this.onScore) this.onScore(this.score);
    if (this.distance >= this.targetDistance) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#09090b'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#18181b'; ctx.fillRect(0, 420, w, 120);
    ctx.fillStyle = '#f43f5e'; for (const g of this.gates) ctx.fillRect(g.x - 10, 420 - g.h, 20, g.h);
    ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.roundRect(this.runner.x - 12, this.runner.y - 16, 24, 38, 6); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: SHADOW RUNNER`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`DIST: ${Math.floor(this.distance)}/${this.targetDistance}M  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
