// 466 — Pocket Bowling: Lane Spin & 10-Pin Strike Arcade (30 Stages)
export class PocketBowling {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.targetScore = 600;
    this.ball = { x: 480, y: 450, vx: 0, vy: 0, thrown: false }; this.pins = [];
    this.handleKeyDown = this.handleKeyDown.bind(this);
  }
  getControls() { return 'A/D: Position Ball | Space: Bowl Strike | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.targetScore = 1200 + (this.currentLevel - 1) * 150;
    this.resetRack();
  }
  resetRack() {
    this.ball = { x: 480, y: 450, vx: 0, vy: 0, thrown: false };
    this.pins = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c <= r; c++) this.pins.push({ x: 480 + (c - r / 2) * 28, y: 150 - r * 24, down: false });
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.listenersAttached = false; }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused || this.ball.thrown) return;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.ball.x = Math.max(360, this.ball.x - 16);
    if (e.code === 'KeyD' || e.code === 'ArrowRight') this.ball.x = Math.min(600, this.ball.x + 16);
    if (e.code === 'Space') { this.ball.thrown = true; this.ball.vy = -10; if (this.sound) this.sound.hit(); }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const b = this.ball;
    if (b.thrown) {
      b.y += b.vy;
      for (const p of this.pins) {
        if (!p.down && Math.hypot(b.x - p.x, b.y - p.y) < 32) { p.down = true; this.score += 100; if (this.sound) this.sound.impact(); }
      }
      if (b.y < 60) {
        if (this.onScore) this.onScore(this.score);
        if (this.score >= this.targetScore) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
        else this.resetRack();
      }
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#92400e'; ctx.fillRect(340, 0, 280, h);
    for (const p of this.pins) if (!p.down) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.ball.x, this.ball.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: POCKET BOWLING`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`SCORE: ${this.score}/${this.targetScore}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
