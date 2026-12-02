// 166 — Snowboard Summit: Alpine Slalom & Kicker Air Tricks (30 Stages)
export class SnowboardSummit {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.distance = 0; this.targetDistance = 1800; this.keys = {};
    this.rider = { x: 480, y: 400, air: 0 }; this.gates = []; this.trees = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'A/D: Carve Slope | Space: Kicker Grab | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, p) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetDistance = (p && p.targetDistance) || (1800 + (this.currentLevel - 1) * 140); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.distance = 0; this.score = 0; this.rider = { x: 480, y: 400, air: 0 };
    this.gates = Array.from({ length: 3 }, (_, i) => ({ x: 300 + i * 180, y: -120 - i * 200 }));
    this.trees = Array.from({ length: 4 }, (_, i) => ({ x: 220 + i * 160, y: -220 - i * 170 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true; if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Space' && this.rider.air <= 0) { this.rider.air = 28; this.score += 80; if (this.sound) this.sound.hit(); }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const r = this.rider, sp = 7.5 + this.currentLevel * 0.14;
    if (r.air > 0) r.air--;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) r.x = Math.max(120, r.x - 5.5);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) r.x = Math.min(840, r.x + 5.5);
    for (const g of this.gates) {
      g.y += sp; if (g.y > 570) { g.y = -110; g.x = 200 + Math.random() * 560; }
      if (Math.hypot(r.x - g.x, r.y - g.y) < 34) { this.score += 140; g.y = -150; if (this.sound) this.sound.coin(); }
    }
    for (const t of this.trees) {
      t.y += sp; if (t.y > 570) { t.y = -110; t.x = 160 + Math.random() * 640; }
      if (r.air <= 0 && Math.hypot(r.x - t.x, r.y - t.y) < 26) { t.y = -140; if (this.sound) this.sound.impact(); }
    }
    this.distance += sp * 0.7; this.score += 3;
    if (this.onScore) this.onScore(this.score);
    if (this.distance >= this.targetDistance) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#e0f2fe'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#22c55e'; for (const t of this.trees) { ctx.beginPath(); ctx.moveTo(t.x, t.y - 20); ctx.lineTo(t.x + 14, t.y + 12); ctx.lineTo(t.x - 14, t.y + 12); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#38bdf8'; for (const g of this.gates) ctx.fillRect(g.x - 24, g.y - 4, 48, 8);
    ctx.fillStyle = '#ef4444'; ctx.fillRect(this.rider.x - 12, this.rider.y - 16, 24, 32);
    ctx.fillStyle = '#0f172a'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: SNOWBOARD SUMMIT`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`DIST: ${Math.floor(this.distance)}/${this.targetDistance}M  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
