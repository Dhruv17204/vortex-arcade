// 112 — The Hidden Key: Vault Tile & Key Escape Puzzle (30 Stages)
export class TheHiddenKey {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.player = { x: 160, y: 270 }; this.key = { x: 520, y: 200, taken: false };
    this.door = { x: 820, y: 270 }; this.blocks = [];
    this.handleKeyDown = this.handleKeyDown.bind(this);
  }
  getControls() { return 'WASD / Arrows: Navigate Vault & Find Key | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.player = { x: 140, y: 270 };
    this.key = { x: 340 + (this.currentLevel * 47) % 340, y: 120 + (this.currentLevel * 61) % 300, taken: false };
    this.door = { x: 830, y: 270 };
    this.blocks = Array.from({ length: 4 + Math.floor(this.currentLevel / 5) }, (_, i) => ({ x: 260 + i * 90, y: 150 + (i % 2) * 180 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.listenersAttached = false; }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    const step = 28;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.player.x = Math.max(60, this.player.x - step);
    if (e.code === 'KeyD' || e.code === 'ArrowRight') this.player.x = Math.min(900, this.player.x + step);
    if (e.code === 'KeyW' || e.code === 'ArrowUp') this.player.y = Math.max(80, this.player.y - step);
    if (e.code === 'KeyS' || e.code === 'ArrowDown') this.player.y = Math.min(480, this.player.y + step);
    if (!this.key.taken && Math.hypot(this.player.x - this.key.x, this.player.y - this.key.y) < 32) {
      this.key.taken = true; this.score += 500; if (this.sound) this.sound.coin();
    }
    if (this.onScore) this.onScore(this.score);
    if (this.key.taken && Math.hypot(this.player.x - this.door.x, this.player.y - this.door.y) < 36) {
      this.score += 500; if (this.onScore) this.onScore(this.score);
      this.running = false; if (this.sound) this.sound.levelUp();
      if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel);
    }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#1c1917'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#44403c'; for (const b of this.blocks) ctx.fillRect(b.x - 24, b.y - 24, 48, 48);
    ctx.fillStyle = this.key.taken ? '#10b981' : '#ef4444'; ctx.fillRect(this.door.x - 20, this.door.y - 32, 40, 64);
    if (!this.key.taken) { ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(this.key.x, this.key.y, 12, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.player.x, this.player.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: THE HIDDEN KEY`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`KEY: ${this.key.taken ? 'FOUND' : 'SEARCHING'}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
