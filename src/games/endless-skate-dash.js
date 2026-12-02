// 458 — Endless Skate Dash: Urban Skateboard Ollie & Rail Runner (30 Stages)
export class EndlessSkateDash {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.distance = 0; this.targetDistance = 1800;
    this.skater = { y: 400, vy: 0, grounded: true }; this.cones = [];
    this.handleKeyDown = this.handleKeyDown.bind(this);
  }
  getControls() { return 'Space / W / Up: Ollie Jump | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, p) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetDistance = (p && p.targetDistance) || (1800 + (this.currentLevel - 1) * 150); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.distance = 0; this.score = 0; this.skater = { y: 400, vy: 0, grounded: true };
    this.cones = [{ x: 650 }, { x: 1050 }];
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.listenersAttached = false; }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if ((e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') && !this.paused && this.skater.grounded) {
      e.preventDefault(); this.skater.vy = -11.5; this.skater.grounded = false; if (this.sound) this.sound.jump();
    }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const s = this.skater, sp = 6.5 + this.currentLevel * 0.14;
    if (!s.grounded) { s.vy += 0.52; s.y += s.vy; if (s.y >= 400) { s.y = 400; s.vy = 0; s.grounded = true; } }
    for (const c of this.cones) {
      c.x -= sp; if (c.x < -30) c.x = 980 + Math.random() * 240;
      if (Math.abs(c.x - 160) < 22 && s.y > 372) { this.running = false; if (this.sound) this.sound.impact(); if (this.onGameOver) this.onGameOver(this.score); return; }
    }
    this.distance += sp; this.score += Math.floor(sp); if (this.onScore) this.onScore(this.score);
    if (this.distance >= this.targetDistance) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#334155'; ctx.fillRect(0, 424, w, h - 424);
    ctx.fillStyle = '#f97316'; for (const c of this.cones) ctx.fillRect(c.x - 12, 396, 24, 28);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(146, this.skater.y - 14, 28, 36);
    ctx.fillStyle = '#fbbf24'; ctx.fillRect(140, this.skater.y + 20, 40, 5);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: ENDLESS SKATE DASH`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`DIST: ${Math.floor(this.distance)}/${this.targetDistance}M  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
