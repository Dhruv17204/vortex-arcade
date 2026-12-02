// 016 — Skyrail Racers: Elevated Maglev Rail-Switching Racing (30 Stages)
export class SkyrailRacers {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.distance = 0; this.targetDistance = 2000;
    this.rail = 1; this.speed = 9; this.hazards = [];
    this.handleKeyDown = this.handleKeyDown.bind(this);
  }
  getControls() { return 'A/D or Left/Right: Switch Skyrail | Space: Maglev Boost | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, p) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetDistance = (p && p.targetDistance) || (2000 + (this.currentLevel - 1) * 150); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.distance = 0; this.score = 0; this.rail = 1; this.speed = 9 + this.currentLevel * 0.12;
    this.hazards = Array.from({ length: 4 }, (_, i) => ({ rail: i % 3, y: -120 - i * 170 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.listenersAttached = false; }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if ((e.code === 'KeyA' || e.code === 'ArrowLeft') && this.rail > 0) this.rail--;
    if ((e.code === 'KeyD' || e.code === 'ArrowRight') && this.rail < 2) this.rail++;
    if (e.code === 'Space') { this.speed = 14; if (this.sound) this.sound.hit(); }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    this.speed += (9 + this.currentLevel * 0.12 - this.speed) * 0.05;
    for (const h of this.hazards) {
      h.y += this.speed;
      if (h.y > 560) { h.y = -110; h.rail = Math.floor(Math.random() * 3); this.score += 80; }
      if (h.rail === this.rail && Math.abs(h.y - 420) < 30) { this.speed = 4; h.y = -140; if (this.sound) this.sound.impact(); }
    }
    this.distance += this.speed * 0.72; this.score += Math.floor(this.speed * 0.5);
    if (this.onScore) this.onScore(this.score);
    if (this.distance >= this.targetDistance) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0c4a6e'; ctx.fillRect(0, 0, w, h);
    const rails = [320, 480, 640];
    ctx.fillStyle = '#1e293b'; for (const rx of rails) ctx.fillRect(rx - 14, 0, 28, h);
    ctx.fillStyle = '#ef4444'; for (const hz of this.hazards) ctx.fillRect(rails[hz.rail] - 20, hz.y - 12, 40, 24);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(rails[this.rail] - 16, 400, 32, 44);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: SKYRAIL RACERS`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`DIST: ${Math.floor(this.distance)}/${this.targetDistance}M  |  SPEED: ${Math.floor(this.speed * 22)} KM/H`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
