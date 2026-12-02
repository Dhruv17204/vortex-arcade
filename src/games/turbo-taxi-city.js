// 014 — Turbo Taxi City: Urban Fare Pickup & Drop-Off Racing (30 Stages)
export class TurboTaxiCity {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.fares = 0; this.targetFares = 4; this.keys = {};
    this.taxi = { x: 480, y: 400, speed: 5 }; this.hasFare = false; this.zone = { x: 240, y: 160 }; this.traffic = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Drive Taxi | Space: Turbo Horn | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.fares = 0; this.targetFares = 3 + Math.floor(this.currentLevel * 0.3);
    this.taxi = { x: 480, y: 420 }; this.hasFare = false;
    this.zone = { x: 180 + Math.random() * 600, y: 120 + Math.random() * 280 };
    this.traffic = Array.from({ length: 4 }, (_, i) => ({ x: 160 + i * 190, y: 160 + (i % 2) * 180, vx: (i % 2 ? 1 : -1) * (2 + this.currentLevel * 0.08) }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) { this.keys[e.code] = true; if (!this.running) return; if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart(); }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const t = this.taxi, sp = this.keys['Space'] ? 7 : 5;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) t.x = Math.max(40, t.x - sp);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) t.x = Math.min(920, t.x + sp);
    if (this.keys['KeyW'] || this.keys['ArrowUp']) t.y = Math.max(70, t.y - sp);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) t.y = Math.min(500, t.y + sp);
    for (const c of this.traffic) {
      c.x += c.vx; if (c.x < 50 || c.x > 910) c.vx *= -1;
      if (Math.hypot(t.x - c.x, t.y - c.y) < 28) { t.x = 480; t.y = 440; if (this.sound) this.sound.impact(); }
    }
    if (Math.hypot(t.x - this.zone.x, t.y - this.zone.y) < 34) {
      if (!this.hasFare) { this.hasFare = true; this.score += 100; }
      else { this.hasFare = false; this.fares++; this.score += 250; }
      this.zone = { x: 100 + Math.random() * 760, y: 100 + Math.random() * 360 };
      if (this.sound) this.sound.coin();
    }
    if (this.onScore) this.onScore(this.score);
    if (this.fares >= this.targetFares) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = this.hasFare ? '#34d399' : '#facc15'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(this.zone.x, this.zone.y, 24, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ef4444'; for (const c of this.traffic) ctx.fillRect(c.x - 16, c.y - 10, 32, 20);
    ctx.fillStyle = '#facc15'; ctx.fillRect(this.taxi.x - 16, this.taxi.y - 11, 32, 22);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: TURBO TAXI CITY`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`FARES: ${this.fares}/${this.targetFares}  |  STATUS: ${this.hasFare ? 'DROP OFF' : 'PICK UP'}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
