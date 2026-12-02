// 262 — Crystal Cavern Dash: Minecart Rail Runner (30 Stages)
export class CrystalCavernDash {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.distance = 0; this.targetDistance = 1700;
    this.cart = { x: 170, y: 390, vy: 0, grounded: true }; this.gems = []; this.spikes = [];
    this.handleKeyDown = this.handleKeyDown.bind(this);
  }
  getControls() { return 'Space / W / Up: Rail Jump | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, p) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetDistance = (p && p.targetDistance) || (1700 + (this.currentLevel - 1) * 140); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.distance = 0; this.score = 0; this.cart = { x: 170, y: 390, vy: 0, grounded: true };
    this.spikes = Array.from({ length: 3 }, (_, i) => ({ x: 640 + i * 330 }));
    this.gems = Array.from({ length: 4 }, (_, i) => ({ x: 460 + i * 240, y: 300 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.listenersAttached = false; }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if ((e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') && !this.paused && this.cart.grounded) {
      this.cart.vy = -12.5; this.cart.grounded = false; if (this.sound) this.sound.hit();
    }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const c = this.cart, sp = 6.2 + this.currentLevel * 0.16;
    c.vy += 0.62; c.y += c.vy;
    if (c.y >= 390) { c.y = 390; c.vy = 0; c.grounded = true; }
    for (const g of this.gems) {
      g.x -= sp; if (g.x < -20) { g.x = 980; g.y = 260 + Math.random() * 100; }
      if (Math.hypot(c.x - g.x, c.y - g.y) < 28) { this.score += 120; g.x = 1000; if (this.sound) this.sound.coin(); }
    }
    for (const s of this.spikes) {
      s.x -= sp; if (s.x < -20) s.x = 980 + Math.random() * 150;
      if (Math.abs(c.x - s.x) < 22 && c.y + 18 > 395) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); return; }
    }
    this.distance += sp * 0.7; this.score += 2;
    if (this.onScore) this.onScore(this.score);
    if (this.distance >= this.targetDistance) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#1e1b4b'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#312e81'; ctx.fillRect(0, 420, w, 120);
    ctx.fillStyle = '#38bdf8'; for (const g of this.gems) { ctx.beginPath(); ctx.arc(g.x, g.y, 9, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ef4444'; for (const s of this.spikes) { ctx.beginPath(); ctx.moveTo(s.x, 385); ctx.lineTo(s.x + 14, 420); ctx.lineTo(s.x - 14, 420); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(this.cart.x - 18, this.cart.y - 12, 36, 28);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: CRYSTAL CAVERN DASH`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`DIST: ${Math.floor(this.distance)}/${this.targetDistance}M  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
