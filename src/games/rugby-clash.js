// 158 — Rugby Clash: Pitch Sprint, Tackle Dodge & Try Line Touchdown (30 Stages)
export class RugbyClash {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.runner = { x: 90, y: 270, dashCd: 0 }; this.defenders = []; this.tryX = 870;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Sprint | Space: Stiff-Arm / Sidestep Dash | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    const w = this.canvas ? this.canvas.width : 960, h = this.canvas ? this.canvas.height : 540;
    this.runner = { x: 80, y: h / 2, dashCd: 0 }; this.tryX = w - 80;
    this.defenders = Array.from({ length: 4 + Math.floor(this.currentLevel / 4) }, (_, i) => ({
      x: 240 + ((i * 130) % (w - 360)), y: 90 + ((i * 95) % (h - 180)), sp: 1.4 + this.currentLevel * 0.04
    }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (e.code === 'Space' && !this.paused && this.runner.dashCd <= 0) {
      e.preventDefault(); this.runner.x += 48; this.runner.dashCd = 40; if (this.sound) this.sound.turbo();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.score = 0; this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const p = this.runner, h = this.canvas.height;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) p.y = Math.max(70, p.y - 4.2);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) p.y = Math.min(h - 70, p.y + 4.2);
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) p.x = Math.max(40, p.x - 4.2);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) p.x += 4.2;
    if (p.dashCd > 0) p.dashCd--;
    this.score = Math.max(this.score, Math.floor(p.x * 0.5)); if (this.onScore) this.onScore(this.score);
    for (const d of this.defenders) {
      const dx = p.x - d.x, dy = p.y - d.y, dist = Math.hypot(dx, dy) || 1;
      if (dist < 260) { d.x += (dx / dist) * d.sp; d.y += (dy / dist) * d.sp; }
      if (dist < 24) { this.running = false; if (this.sound) this.sound.impact(); if (this.onGameOver) this.onGameOver(this.score); return; }
    }
    if (p.x >= this.tryX) { this.running = false; this.score += 500; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#15803d'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(this.tryX, 60, 6, h - 120);
    ctx.fillStyle = '#ef4444'; for (const d of this.defenders) { ctx.beginPath(); ctx.arc(d.x, d.y, 14, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.runner.x, this.runner.y, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: RUGBY CLASH`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`TRY LINE: ${Math.max(0, Math.floor(this.tryX - this.runner.x))}M  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
