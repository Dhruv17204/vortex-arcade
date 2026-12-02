// 012 — Snowline Rally: Alpine Ice-Drift Championship (30 Stages)
export class SnowlineRally {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.distance = 0; this.targetDistance = 1800; this.keys = {};
    this.car = { x: 480, y: 420, vx: 0, speed: 7.5 }; this.rocks = []; this.scroll = 0;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'W/S: Throttle/Brake | A/D: Ice-Drift Steer | Space: Rally Boost | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, p) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetDistance = (p && p.targetDistance) || (1800 + (this.currentLevel - 1) * 140); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.distance = 0; this.score = 0; this.scroll = 0; this.car = { x: 480, y: 420, vx: 0, speed: 8 };
    this.rocks = Array.from({ length: 4 }, (_, i) => ({ x: 280 + i * 125, y: -120 - i * 160 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) { this.keys[e.code] = true; if (!this.running) return; if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart(); }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const c = this.car;
    const steer = (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) - (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0);
    c.vx = c.vx * 0.88 + steer * 1.1;
    c.x = Math.max(240, Math.min(720, c.x + c.vx));
    c.speed = this.keys['Space'] ? 13 : (this.keys['KeyW'] ? 11 : 8 + this.currentLevel * 0.1);
    this.scroll = (this.scroll + c.speed * 1.4) % 50;
    for (const r of this.rocks) {
      r.y += c.speed * 1.25;
      if (r.y > 570) { r.y = -100; r.x = 260 + Math.random() * 440; this.score += 75; }
      if (Math.hypot(c.x - r.x, c.y - r.y) < 30) { c.speed = 4; r.y = -120; if (this.sound) this.sound.impact(); }
    }
    this.distance += c.speed * 0.7; this.score += Math.floor(c.speed * 0.45);
    if (this.onScore) this.onScore(this.score);
    if (this.distance >= this.targetDistance) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0c4a6e'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e0f2fe'; ctx.fillRect(220, 0, 520, h);
    ctx.fillStyle = '#94a3b8'; for (const r of this.rocks) { ctx.beginPath(); ctx.arc(r.x, r.y, 16, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ef4444'; ctx.fillRect(this.car.x - 14, this.car.y - 24, 28, 48);
    ctx.fillStyle = '#0f172a'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: SNOWLINE RALLY`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`DIST: ${Math.floor(this.distance)}/${this.targetDistance}M  |  SPEED: ${Math.floor(this.car.speed * 18)} KM/H`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
