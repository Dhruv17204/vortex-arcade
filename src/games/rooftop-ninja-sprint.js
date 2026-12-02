// 266 — Rooftop Ninja Sprint: Night City Lantern Runner (30 Stages)
export class RooftopNinjaSprint {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.distance = 0; this.targetDistance = 1700;
    this.ninja = { x: 170, y: 390, vy: 0, grounded: true }; this.lanterns = []; this.blades = [];
    this.handleKeyDown = this.handleKeyDown.bind(this);
  }
  getControls() { return 'Space / W / Up: Ninja Leap | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, p) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetDistance = (p && p.targetDistance) || (1700 + (this.currentLevel - 1) * 140); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.distance = 0; this.score = 0; this.ninja = { x: 170, y: 390, vy: 0, grounded: true };
    this.blades = Array.from({ length: 3 }, (_, i) => ({ x: 640 + i * 330 }));
    this.lanterns = Array.from({ length: 4 }, (_, i) => ({ x: 460 + i * 240, y: 300 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.listenersAttached = false; }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if ((e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') && !this.paused && this.ninja.grounded) {
      this.ninja.vy = -12.5; this.ninja.grounded = false; if (this.sound) this.sound.hit();
    }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const n = this.ninja, sp = 6.5 + this.currentLevel * 0.16;
    n.vy += 0.62; n.y += n.vy;
    if (n.y >= 390) { n.y = 390; n.vy = 0; n.grounded = true; }
    for (const l of this.lanterns) {
      l.x -= sp; if (l.x < -20) { l.x = 980; l.y = 260 + Math.random() * 100; }
      if (Math.hypot(n.x - l.x, n.y - l.y) < 28) { this.score += 120; l.x = 1000; if (this.sound) this.sound.coin(); }
    }
    for (const b of this.blades) {
      b.x -= sp; if (b.x < -20) b.x = 980 + Math.random() * 150;
      if (Math.abs(n.x - b.x) < 22 && n.y + 18 > 395) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); return; }
    }
    this.distance += sp * 0.7; this.score += 2;
    if (this.onScore) this.onScore(this.score);
    if (this.distance >= this.targetDistance) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 420, w, 120);
    ctx.fillStyle = '#facc15'; for (const l of this.lanterns) { ctx.beginPath(); ctx.arc(l.x, l.y, 10, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#f43f5e'; for (const b of this.blades) ctx.fillRect(b.x - 10, 390, 20, 30);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(this.ninja.x - 12, this.ninja.y - 16, 24, 34);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: ROOFTOP NINJA SPRINT`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`DIST: ${Math.floor(this.distance)}/${this.targetDistance}M  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
