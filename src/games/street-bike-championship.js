// 013 — Street Bike Championship: Superbike Lane-Split & Wheelie Boost (30 Stages)
export class StreetBikeChampionship {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.distance = 0; this.targetDistance = 2000; this.keys = {};
    this.bike = { x: 480, y: 420, speed: 9 }; this.traffic = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'W/S: Throttle/Brake | A/D: Lean & Steer | Space: Wheelie Boost | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, p) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetDistance = (p && p.targetDistance) || (2000 + (this.currentLevel - 1) * 150); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.distance = 0; this.score = 0; this.bike = { x: 480, y: 420, speed: 9 };
    this.traffic = Array.from({ length: 5 }, (_, i) => ({ x: 280 + (i * 95) % 400, y: -120 - i * 140, sp: 5 + i * 0.4 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) { this.keys[e.code] = true; if (!this.running) return; if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart(); }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const b = this.bike;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) b.x = Math.max(250, b.x - 6);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) b.x = Math.min(710, b.x + 6);
    b.speed = this.keys['Space'] ? 15 : (this.keys['KeyW'] ? 12 : 9 + this.currentLevel * 0.1);
    for (const t of this.traffic) {
      t.y += b.speed - t.sp * 0.5;
      if (t.y > 570) { t.y = -110; t.x = 260 + Math.random() * 440; this.score += 80; }
      if (Math.abs(b.x - t.x) < 22 && Math.abs(b.y - t.y) < 38) { b.speed = 4; t.y = -130; if (this.sound) this.sound.impact(); }
    }
    this.distance += b.speed * 0.72; this.score += Math.floor(b.speed * 0.5);
    if (this.onScore) this.onScore(this.score);
    if (this.distance >= this.targetDistance) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#334155'; ctx.fillRect(230, 0, 500, h);
    ctx.fillStyle = '#ef4444'; for (const t of this.traffic) ctx.fillRect(t.x - 14, t.y - 22, 28, 44);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(this.bike.x - 7, this.bike.y - 20, 14, 40);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: STREET BIKE CHAMPIONSHIP`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`DIST: ${Math.floor(this.distance)}/${this.targetDistance}M  |  SPEED: ${Math.floor(this.bike.speed * 20)} KM/H`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
