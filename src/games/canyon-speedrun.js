// 017 — Canyon Speedrun: Red-Rock Gorge Turbo Racing (30 Stages)
export class CanyonSpeedrun {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.distance = 0; this.targetDistance = 2000; this.keys = {};
    this.car = { x: 480, y: 420, speed: 9 }; this.hazards = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'W/S: Throttle/Brake | A/D: Steer Canyon | Space: Nitro Boost | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, p) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetDistance = (p && p.targetDistance) || (2000 + (this.currentLevel - 1) * 150); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.distance = 0; this.score = 0; this.car = { x: 480, y: 420, speed: 9 };
    this.hazards = Array.from({ length: 4 }, (_, i) => ({ x: 270 + i * 130, y: -120 - i * 160 }));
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
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) c.x = Math.max(245, c.x - 5.5);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) c.x = Math.min(715, c.x + 5.5);
    c.speed = this.keys['Space'] ? 14 : (this.keys['KeyW'] ? 11.5 : 8.5 + this.currentLevel * 0.1);
    for (const h of this.hazards) {
      h.y += c.speed * 1.15;
      if (h.y > 570) { h.y = -110; h.x = 260 + Math.random() * 440; this.score += 75; }
      if (Math.hypot(c.x - h.x, c.y - h.y) < 32) { c.speed = 4.5; h.y = -140; if (this.sound) this.sound.impact(); }
    }
    this.distance += c.speed * 0.72; this.score += Math.floor(c.speed * 0.5);
    if (this.onScore) this.onScore(this.score);
    if (this.distance >= this.targetDistance) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#7c2d12'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#292524'; ctx.fillRect(220, 0, 520, h);
    ctx.fillStyle = '#fb923c'; for (const hz of this.hazards) { ctx.beginPath(); ctx.arc(hz.x, hz.y, 16, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(this.car.x - 14, this.car.y - 24, 28, 48);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: CANYON SPEEDRUN`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`DIST: ${Math.floor(this.distance)}/${this.targetDistance}M  |  SPEED: ${Math.floor(this.car.speed * 20)} KM/H`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
