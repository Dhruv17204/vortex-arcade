// 063 — Lost Civilization: Ancient Ruin Tablets & Guardian Traps (30 Stages)
export class LostCivilization {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.hero = { x: 480, y: 270, hp: 100 }; this.tablets = []; this.guards = []; this.collected = 0; this.target = 6;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Explore Ruins | Space: Torch Dash | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.collected = 0; this.target = 5 + Math.floor(this.currentLevel * 0.4);
    this.hero = { x: 480, y: 270, hp: 100 };
    this.tablets = Array.from({ length: this.target }, () => ({ x: 90 + Math.random() * 780, y: 95 + Math.random() * 380, taken: false }));
    this.guards = Array.from({ length: 3 + Math.floor(this.currentLevel / 5) }, (_, i) => ({ x: 140 + i * 180, y: 120 + (i % 2) * 260, vx: (i % 2 ? 1 : -1) * (2 + this.currentLevel * 0.08), vy: 1.6 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) { this.keys[e.code] = true; if (!this.running) return; if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart(); }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const h = this.hero, sp = this.keys['Space'] ? 6.5 : 4.5;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) h.x = Math.max(40, h.x - sp);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) h.x = Math.min(920, h.x + sp);
    if (this.keys['KeyW'] || this.keys['ArrowUp']) h.y = Math.max(70, h.y - sp);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) h.y = Math.min(500, h.y + sp);
    for (const t of this.tablets) {
      if (!t.taken && Math.hypot(h.x - t.x, h.y - t.y) < 26) { t.taken = true; this.collected++; this.score += 180; if (this.sound) this.sound.coin(); }
    }
    for (const g of this.guards) {
      g.x += g.vx; g.y += g.vy;
      if (g.x < 40 || g.x > 920) g.vx *= -1;
      if (g.y < 70 || g.y > 500) g.vy *= -1;
      if (Math.hypot(h.x - g.x, h.y - g.y) < 25) { h.hp -= 1.2; if (this.sound && Math.random() < 0.08) this.sound.hit(); }
    }
    if (this.onScore) this.onScore(this.score);
    if (h.hp <= 0) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); }
    else if (this.collected >= this.target) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#064e3b'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#facc15'; for (const t of this.tablets) if (!t.taken) ctx.fillRect(t.x - 10, t.y - 12, 20, 24);
    ctx.fillStyle = '#ef4444'; for (const g of this.guards) { ctx.beginPath(); ctx.arc(g.x, g.y, 13, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.hero.x, this.hero.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: LOST CIVILIZATION`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`TABLETS: ${this.collected}/${this.target}  |  HP: ${Math.max(0, Math.floor(this.hero.hp))}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
