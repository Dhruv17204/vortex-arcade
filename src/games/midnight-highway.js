// 006 — Midnight Highway: Night Escape Through Roadblocks & Traffic (30 Stages)
export class MidnightHighway {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.distance = 0; this.targetDistance = 1800; this.lane = 1;
    this.lanes = [300, 420, 540, 660]; this.car = { x: 420, y: 420, speed: 9, nitro: 100 }; this.blocks = [];
    this.handleKeyDown = this.handleKeyDown.bind(this);
  }
  getControls() { return 'A/D or Left/Right: Switch Lane | W/Space: Nitro | S: Brake | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, p) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetDistance = (p && p.targetDistance) || (1800 + (this.currentLevel - 1) * 150); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.distance = 0; this.score = 0; this.lane = 1; this.car = { x: this.lanes[1], y: 420, speed: 9 + this.currentLevel * 0.2, nitro: 100 };
    this.blocks = Array.from({ length: 5 + Math.floor(this.currentLevel / 5) }, (_, i) => ({ lane: (i * 3 + this.currentLevel) % 4, y: -120 - i * 190 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.listenersAttached = false; }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if ((e.code === 'KeyA' || e.code === 'ArrowLeft') && this.lane > 0) { this.lane--; if (this.sound) this.sound.click(); }
    else if ((e.code === 'KeyD' || e.code === 'ArrowRight') && this.lane < 3) { this.lane++; if (this.sound) this.sound.click(); }
    else if ((e.code === 'Space' || e.code === 'KeyW') && this.car.nitro >= 20) { this.car.nitro -= 20; this.car.speed += 5; if (this.sound) this.sound.turbo(); }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    this.car.x += (this.lanes[this.lane] - this.car.x) * 0.25;
    this.car.speed = Math.max(9 + this.currentLevel * 0.18, this.car.speed * 0.985);
    this.car.nitro = Math.min(100, this.car.nitro + 0.15);
    for (const b of this.blocks) {
      b.y += this.car.speed;
      if (b.y > 560) { b.y = -140; b.lane = Math.floor(Math.random() * 4); }
      if (Math.abs(this.car.x - this.lanes[b.lane]) < 34 && Math.abs(this.car.y - b.y) < 42) {
        this.running = false; if (this.sound) this.sound.impact(); if (this.onGameOver) this.onGameOver(this.score); return;
      }
    }
    this.distance += this.car.speed * 0.7; this.score += Math.floor(this.car.speed * 0.5);
    if (this.onScore) this.onScore(this.score);
    if (this.distance >= this.targetDistance) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1e293b'; ctx.fillRect(230, 0, 500, h);
    ctx.fillStyle = '#ef4444'; for (const b of this.blocks) ctx.fillRect(this.lanes[b.lane] - 24, b.y - 16, 48, 32);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(this.car.x - 18, this.car.y - 30, 36, 60);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: MIDNIGHT HIGHWAY`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#38bdf8';
    ctx.fillText(`DIST: ${Math.floor(this.distance)}/${this.targetDistance}M  |  NITRO: ${Math.floor(this.car.nitro)}%`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
