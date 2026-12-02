// 008 — Desert Velocity: Dune Buggy Canyon & Sand Jump Racing (30 Stages)
export class DesertVelocity {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.distance = 0; this.targetDistance = 1800; this.keys = {};
    this.buggy = { x: 480, y: 420, speed: 8 }; this.rocks = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'W/S: Throttle/Brake | A/D: Steer Buggy | Space: Dune Turbo | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, p) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetDistance = (p && p.targetDistance) || (1800 + (this.currentLevel - 1) * 150); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.distance = 0; this.score = 0; this.buggy = { x: 480, y: 420, speed: 8 };
    this.rocks = Array.from({ length: 5 + Math.floor(this.currentLevel / 5) }, (_, i) => ({ x: 240 + ((i * 130) % 480), y: -100 - i * 190 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) { this.keys[e.code] = true; if (!this.running) return; if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart(); }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const b = this.buggy;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) b.x = Math.max(220, b.x - 5.5);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) b.x = Math.min(740, b.x + 5.5);
    b.speed = this.keys['Space'] || this.keys['KeyW'] ? 13 : 8.5 + this.currentLevel * 0.12;
    for (const r of this.rocks) {
      r.y += b.speed; if (r.y > 560) { r.y = -80; r.x = 220 + Math.random() * 520; }
      if (Math.hypot(b.x - r.x, b.y - r.y) < 30) { b.speed = 3; r.y = -120; if (this.sound) this.sound.impact(); }
    }
    this.distance += b.speed * 0.7; this.score += Math.floor(b.speed * 0.5); if (this.onScore) this.onScore(this.score);
    if (this.distance >= this.targetDistance) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#9a3412'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d97706'; ctx.fillRect(200, 0, 560, h);
    ctx.fillStyle = '#57534e'; for (const r of this.rocks) { ctx.beginPath(); ctx.arc(r.x, r.y, 16, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(this.buggy.x - 16, this.buggy.y - 24, 32, 48);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: DESERT VELOCITY`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`DIST: ${Math.floor(this.distance)}/${this.targetDistance}M`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
