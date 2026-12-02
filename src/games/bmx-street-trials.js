// 165 — BMX Street Trials: Urban Ramp Tricks & Backflips (30 Stages)
export class BmxStreetTrials {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.targetScore = 1000; this.keys = {};
    this.bmx = { x: 480, y: 400, vy: 0, grounded: true }; this.ramps = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'A/D: Pedal | W/Space: Bunnyhop & Flip | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.targetScore = 900 + this.currentLevel * 180;
    this.bmx = { x: 480, y: 400, vy: 0, grounded: true };
    this.ramps = [{ x: 240, y: 340, w: 150 }, { x: 580, y: 320, w: 170 }];
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true; if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if ((e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') && !this.paused && this.bmx.grounded) {
      this.bmx.vy = -12; this.bmx.grounded = false; this.score += 150; if (this.sound) this.sound.coin();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const b = this.bmx;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) b.x = Math.max(40, b.x - 5.8);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) b.x = Math.min(920, b.x + 5.8);
    b.vy += 0.55; b.y += b.vy;
    for (const r of this.ramps) {
      if (b.vy > 0 && b.x >= r.x && b.x <= r.x + r.w && Math.abs(b.y + 18 - r.y) < 12) { b.y = r.y - 18; b.vy = 0; b.grounded = true; this.score += 8; }
    }
    if (b.y >= 400) { b.y = 400; b.vy = 0; b.grounded = true; }
    if (this.onScore) this.onScore(this.score);
    if (this.score >= this.targetScore) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#18181b'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#3f3f46'; ctx.fillRect(0, 420, w, 120);
    ctx.fillStyle = '#f59e0b'; for (const r of this.ramps) ctx.fillRect(r.x, r.y, r.w, 8);
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.bmx.x - 12, this.bmx.y + 8, 9, 0, Math.PI * 2); ctx.arc(this.bmx.x + 12, this.bmx.y + 8, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: BMX STREET TRIALS`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`TRICK SCORE: ${this.score}/${this.targetScore}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
