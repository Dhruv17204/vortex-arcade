// 167 — Ski Alpine Challenge: Downhill Gate Slalom (30 Stages)
export class SkiAlpineChallenge {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.distance = 0; this.targetDistance = 1800; this.keys = {};
    this.skier = { x: 480, y: 400 }; this.gates = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'A/D or Left/Right: Carve Slalom | Space: Tuck Boost | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, p) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetDistance = (p && p.targetDistance) || (1800 + (this.currentLevel - 1) * 140); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.distance = 0; this.score = 0; this.skier = { x: 480, y: 400 };
    this.gates = Array.from({ length: 4 }, (_, i) => ({ x: 260 + i * 140, y: -120 - i * 170 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) { this.keys[e.code] = true; if (!this.running) return; if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart(); }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const s = this.skier, sp = this.keys['Space'] ? 12 : 8 + this.currentLevel * 0.14;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) s.x = Math.max(120, s.x - 5.5);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) s.x = Math.min(840, s.x + 5.5);
    for (const g of this.gates) {
      g.y += sp; if (g.y > 570) { g.y = -110; g.x = 180 + Math.random() * 600; }
      if (Math.hypot(s.x - g.x, s.y - g.y) < 34) { this.score += 140; g.y = -150; if (this.sound) this.sound.coin(); }
    }
    this.distance += sp * 0.7; this.score += 3;
    if (this.onScore) this.onScore(this.score);
    if (this.distance >= this.targetDistance) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#f0f9ff'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ef4444'; for (const g of this.gates) ctx.fillRect(g.x - 24, g.y - 4, 48, 8);
    ctx.fillStyle = '#0284c7'; ctx.fillRect(this.skier.x - 10, this.skier.y - 16, 20, 32);
    ctx.fillStyle = '#0f172a'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: SKI ALPINE CHALLENGE`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`DIST: ${Math.floor(this.distance)}/${this.targetDistance}M  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
