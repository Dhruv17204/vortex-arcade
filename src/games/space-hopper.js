// 264 — Space Hopper: Low-Gravity Asteroid Hopping (30 Stages)
export class SpaceHopper {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.astro = { x: 140, y: 360, vy: 0, grounded: true }; this.rocks = []; this.stars = []; this.collected = 0; this.target = 6;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'A/D: Thruster Move | W/Space: Moon Hop | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.collected = 0; this.target = 5 + Math.floor(this.currentLevel * 0.35);
    this.astro = { x: 120, y: 380, vy: 0, grounded: true };
    this.rocks = [{ x: 60, y: 420, w: 180 }, { x: 290, y: 360, w: 160 }, { x: 500, y: 300, w: 160 }, { x: 710, y: 370, w: 180 }];
    this.stars = Array.from({ length: this.target }, (_, i) => ({ x: 180 + (i * 120) % 680, y: 180 + (i % 3) * 60, taken: false }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true; if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if ((e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') && !this.paused && this.astro.grounded) {
      this.astro.vy = -10.5; this.astro.grounded = false; if (this.sound) this.sound.hit();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const a = this.astro;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) a.x = Math.max(30, a.x - 4.8);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) a.x = Math.min(930, a.x + 4.8);
    a.vy += 0.28; a.y += a.vy;
    for (const r of this.rocks) {
      if (a.vy > 0 && a.x >= r.x && a.x <= r.x + r.w && a.y + 16 >= r.y && a.y + 16 <= r.y + 18) { a.y = r.y - 16; a.vy = 0; a.grounded = true; }
    }
    for (const s of this.stars) {
      if (!s.taken && Math.hypot(a.x - s.x, a.y - s.y) < 26) { s.taken = true; this.collected++; this.score += 200; if (this.sound) this.sound.coin(); }
    }
    if (a.y > 560) { a.x = 120; a.y = 350; a.vy = 0; }
    if (this.onScore) this.onScore(this.score);
    if (this.collected >= this.target) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#64748b'; for (const r of this.rocks) { ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, 16, 8); ctx.fill(); }
    ctx.fillStyle = '#fde047'; for (const s of this.stars) if (!s.taken) { ctx.beginPath(); ctx.arc(s.x, s.y, 9, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.arc(this.astro.x, this.astro.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: SPACE HOPPER`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`STARS: ${this.collected}/${this.target}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
