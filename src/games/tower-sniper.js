// 214 — Tower Sniper: High-Ground Marksman Overwatch (30 Stages)
export class TowerSniper {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.remaining = 8; this.scope = { x: 480, y: 270 }; this.raiders = []; this.keys = {};
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this); this.handleClick = this.handleClick.bind(this);
  }
  getControls() { return 'WASD / Arrows: Aim Scope | Space / Click: Sniper Shot | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.remaining = 6 + Math.floor(this.currentLevel * 0.5);
    this.scope = { x: 480, y: 270 };
    this.raiders = Array.from({ length: 4 }, (_, i) => ({ x: 140 + i * 200, y: 150 + (i % 2) * 190, vx: (i % 2 ? 1 : -1) * (1.8 + this.currentLevel * 0.07) }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.canvas?.addEventListener('click', this.handleClick); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.canvas?.removeEventListener('click', this.handleClick); this.listenersAttached = false; }
  shoot(x, y) {
    if (this.sound) this.sound.shoot();
    for (const r of this.raiders) {
      if (Math.hypot(x - r.x, y - r.y) < 30) {
        this.remaining--; this.score += 180; r.x = 100 + Math.random() * 760; r.y = 120 + Math.random() * 320;
        if (this.sound) this.sound.impact(); break;
      }
    }
    if (this.onScore) this.onScore(this.score);
    if (this.remaining <= 0) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  handleClick(e) {
    if (!this.running || this.paused) return;
    const r = this.canvas.getBoundingClientRect();
    this.scope.x = ((e.clientX - r.left) / r.width) * 960;
    this.scope.y = ((e.clientY - r.top) / r.height) * 540;
    this.shoot(this.scope.x, this.scope.y);
  }
  handleKeyDown(e) {
    this.keys[e.code] = true; if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Space' && !this.paused) this.shoot(this.scope.x, this.scope.y);
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) this.scope.x = Math.max(40, this.scope.x - 6);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) this.scope.x = Math.min(920, this.scope.x + 6);
    if (this.keys['KeyW'] || this.keys['ArrowUp']) this.scope.y = Math.max(70, this.scope.y - 6);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) this.scope.y = Math.min(500, this.scope.y + 6);
    for (const r of this.raiders) { r.x += r.vx; if (r.x < 60 || r.x > 900) r.vx *= -1; }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#1c1917'; ctx.fillRect(0, 0, w, h);
    for (const r of this.raiders) { ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(r.x, r.y, 15, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(this.scope.x, this.scope.y, 26, 0, Math.PI * 2); ctx.moveTo(this.scope.x - 34, this.scope.y); ctx.lineTo(this.scope.x + 34, this.scope.y); ctx.moveTo(this.scope.x, this.scope.y - 34); ctx.lineTo(this.scope.x, this.scope.y + 34); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: TOWER SNIPER`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`TARGETS: ${this.remaining}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
