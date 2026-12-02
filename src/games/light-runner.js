// 463 — Light Runner: Neon Cyber Lane Switcher (30 Stages)
export class LightRunner {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.distance = 0; this.targetDistance = 1800;
    this.lane = 1; this.barriers = [];
    this.handleKeyDown = this.handleKeyDown.bind(this);
  }
  getControls() { return 'A/D or Left/Right: Switch Light Lane | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, p) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetDistance = (p && p.targetDistance) || (1800 + (this.currentLevel - 1) * 140); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.distance = 0; this.score = 0; this.lane = 1;
    this.barriers = Array.from({ length: 4 }, (_, i) => ({ lane: i % 3, y: -120 - i * 180 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.listenersAttached = false; }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if ((e.code === 'KeyA' || e.code === 'ArrowLeft') && this.lane > 0) this.lane--;
    if ((e.code === 'KeyD' || e.code === 'ArrowRight') && this.lane < 2) this.lane++;
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const sp = 7 + this.currentLevel * 0.18;
    for (const b of this.barriers) {
      b.y += sp;
      if (b.y > 560) { b.y = -100; b.lane = Math.floor(Math.random() * 3); this.score += 80; }
      if (b.lane === this.lane && Math.abs(b.y - 430) < 28) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); return; }
    }
    this.distance += sp * 0.72; this.score += 3;
    if (this.onScore) this.onScore(this.score);
    if (this.distance >= this.targetDistance) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, w, h);
    const lanes = [340, 480, 620];
    ctx.strokeStyle = 'rgba(56,189,248,0.25)'; ctx.lineWidth = 3;
    for (const lx of lanes) { ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, h); ctx.stroke(); }
    ctx.fillStyle = '#f43f5e'; for (const b of this.barriers) ctx.fillRect(lanes[b.lane] - 32, b.y - 10, 64, 20);
    ctx.fillStyle = '#22d3ee'; ctx.beginPath(); ctx.arc(lanes[this.lane], 430, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: LIGHT RUNNER`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`DIST: ${Math.floor(this.distance)}/${this.targetDistance}M  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
