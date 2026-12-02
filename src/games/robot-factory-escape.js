// 269 — Robot Factory Escape: Assembly Line Piston Runner (30 Stages)
export class RobotFactoryEscape {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.distance = 0; this.targetDistance = 1700;
    this.bot = { x: 170, y: 390, vy: 0, grounded: true }; this.cells = []; this.pistons = [];
    this.handleKeyDown = this.handleKeyDown.bind(this);
  }
  getControls() { return 'Space / W / Up: Servo Jump | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, p) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetDistance = (p && p.targetDistance) || (1700 + (this.currentLevel - 1) * 140); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.distance = 0; this.score = 0; this.bot = { x: 170, y: 390, vy: 0, grounded: true };
    this.pistons = Array.from({ length: 3 }, (_, i) => ({ x: 640 + i * 330 }));
    this.cells = Array.from({ length: 4 }, (_, i) => ({ x: 460 + i * 240, y: 300 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.listenersAttached = false; }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if ((e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') && !this.paused && this.bot.grounded) {
      this.bot.vy = -12.5; this.bot.grounded = false; if (this.sound) this.sound.hit();
    }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const b = this.bot, sp = 6.2 + this.currentLevel * 0.16;
    b.vy += 0.62; b.y += b.vy;
    if (b.y >= 390) { b.y = 390; b.vy = 0; b.grounded = true; }
    for (const c of this.cells) {
      c.x -= sp; if (c.x < -20) { c.x = 980; c.y = 260 + Math.random() * 100; }
      if (Math.hypot(b.x - c.x, b.y - c.y) < 28) { this.score += 120; c.x = 1000; if (this.sound) this.sound.coin(); }
    }
    for (const p of this.pistons) {
      p.x -= sp; if (p.x < -20) p.x = 980 + Math.random() * 150;
      if (Math.abs(b.x - p.x) < 22 && b.y + 18 > 395) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); return; }
    }
    this.distance += sp * 0.7; this.score += 2;
    if (this.onScore) this.onScore(this.score);
    if (this.distance >= this.targetDistance) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#18181b'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#3f3f46'; ctx.fillRect(0, 420, w, 120);
    ctx.fillStyle = '#38bdf8'; for (const c of this.cells) { ctx.beginPath(); ctx.arc(c.x, c.y, 9, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ef4444'; for (const p of this.pistons) ctx.fillRect(p.x - 10, 385, 20, 35);
    ctx.fillStyle = '#facc15'; ctx.fillRect(this.bot.x - 12, this.bot.y - 16, 24, 34);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: ROBOT FACTORY ESCAPE`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`DIST: ${Math.floor(this.distance)}/${this.targetDistance}M  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
