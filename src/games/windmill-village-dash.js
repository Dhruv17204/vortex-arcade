// 268 — Windmill Village Dash: Meadow Platformer & Wheat Collect (30 Stages)
export class WindmillVillageDash {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.distance = 0; this.targetDistance = 1700;
    this.runner = { x: 170, y: 390, vy: 0, grounded: true }; this.sheaves = []; this.fences = [];
    this.handleKeyDown = this.handleKeyDown.bind(this);
  }
  getControls() { return 'Space / W / Up: Meadow Leap | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, p) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetDistance = (p && p.targetDistance) || (1700 + (this.currentLevel - 1) * 140); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.distance = 0; this.score = 0; this.runner = { x: 170, y: 390, vy: 0, grounded: true };
    this.fences = Array.from({ length: 3 }, (_, i) => ({ x: 640 + i * 330 }));
    this.sheaves = Array.from({ length: 4 }, (_, i) => ({ x: 460 + i * 240, y: 300 }));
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
    const r = this.runner, sp = 6.2 + this.currentLevel * 0.16;
    r.vy += 0.62; r.y += r.vy;
    if (r.y >= 390) { r.y = 390; r.vy = 0; r.grounded = true; }
    for (const s of this.sheaves) {
      s.x -= sp; if (s.x < -20) { s.x = 980; s.y = 260 + Math.random() * 100; }
      if (Math.hypot(r.x - s.x, r.y - s.y) < 28) { this.score += 120; s.x = 1000; if (this.sound) this.sound.coin(); }
    }
    for (const f of this.fences) {
      f.x -= sp; if (f.x < -20) f.x = 980 + Math.random() * 150;
      if (Math.abs(r.x - f.x) < 22 && r.y + 18 > 395) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); return; }
    }
    this.distance += sp * 0.7; this.score += 2;
    if (this.onScore) this.onScore(this.score);
    if (this.distance >= this.targetDistance) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0284c7'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#15803d'; ctx.fillRect(0, 420, w, 120);
    ctx.fillStyle = '#facc15'; for (const s of this.sheaves) { ctx.beginPath(); ctx.arc(s.x, s.y, 9, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#78350f'; for (const f of this.fences) ctx.fillRect(f.x - 10, 390, 20, 30);
    ctx.fillStyle = '#f43f5e'; ctx.fillRect(this.runner.x - 12, this.runner.y - 16, 24, 34);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: WINDMILL VILLAGE DASH`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`DIST: ${Math.floor(this.distance)}/${this.targetDistance}M  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
