// 069 — Ghost Lantern: Haunted Manor Spirit Pulse (30 Stages)
export class GhostLantern {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.hero = { x: 480, y: 270, hp: 100, pulse: 0 }; this.wisps = []; this.ghosts = []; this.collected = 0; this.target = 6;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Explore Manor | Space: Lantern Pulse | P: Pause | R: Restart'; }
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
    this.hero = { x: 480, y: 270, hp: 100, pulse: 0 };
    this.wisps = Array.from({ length: this.target }, () => ({ x: 90 + Math.random() * 780, y: 95 + Math.random() * 380, taken: false }));
    this.ghosts = Array.from({ length: 3 + Math.floor(this.currentLevel / 5) }, (_, i) => ({ x: 160 + i * 180, y: 120 + (i % 2) * 260, vx: (i % 2 ? 1 : -1) * (2 + this.currentLevel * 0.08), vy: 1.7 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true; if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Space' && this.hero.pulse <= 0) {
      this.hero.pulse = 25;
      for (const g of this.ghosts) if (Math.hypot(g.x - this.hero.x, g.y - this.hero.y) < 110) { g.vx *= -1; g.vy *= -1; g.x += (g.x - this.hero.x) * 0.5; this.score += 30; }
      if (this.sound) this.sound.shoot();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const h = this.hero; if (h.pulse > 0) h.pulse--;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) h.x = Math.max(40, h.x - 4.5);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) h.x = Math.min(920, h.x + 4.5);
    if (this.keys['KeyW'] || this.keys['ArrowUp']) h.y = Math.max(70, h.y - 4.5);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) h.y = Math.min(500, h.y + 4.5);
    for (const w of this.wisps) {
      if (!w.taken && Math.hypot(h.x - w.x, h.y - w.y) < 26) { w.taken = true; this.collected++; this.score += 180; if (this.sound) this.sound.coin(); }
    }
    for (const g of this.ghosts) {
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
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#38bdf8'; for (const wp of this.wisps) if (!wp.taken) { ctx.beginPath(); ctx.arc(wp.x, wp.y, 9, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#a855f7'; for (const g of this.ghosts) { ctx.beginPath(); ctx.arc(g.x, g.y, 13, 0, Math.PI * 2); ctx.fill(); }
    if (this.hero.pulse > 0) { ctx.strokeStyle = 'rgba(250,204,21,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(this.hero.x, this.hero.y, 110 - this.hero.pulse * 3, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(this.hero.x, this.hero.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: GHOST LANTERN`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`WISPS: ${this.collected}/${this.target}  |  HP: ${Math.max(0, Math.floor(this.hero.hp))}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
