// 068 — Frostfang Valley: Glacial Shards & Ice Wolf Defense (30 Stages)
export class FrostfangValley {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.hero = { x: 480, y: 270, hp: 100 }; this.shards = []; this.wolves = []; this.collected = 0; this.target = 6;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Explore Valley | Space: Frost Dash | P: Pause | R: Restart'; }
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
    this.shards = Array.from({ length: this.target }, () => ({ x: 90 + Math.random() * 780, y: 95 + Math.random() * 380, taken: false }));
    this.wolves = Array.from({ length: 3 + Math.floor(this.currentLevel / 5) }, (_, i) => ({ x: 160 + i * 180, y: 120 + (i % 2) * 260, vx: (i % 2 ? 1 : -1) * (2.2 + this.currentLevel * 0.08), vy: 1.8 }));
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
    for (const s of this.shards) {
      if (!s.taken && Math.hypot(h.x - s.x, h.y - s.y) < 26) { s.taken = true; this.collected++; this.score += 180; if (this.sound) this.sound.coin(); }
    }
    for (const w of this.wolves) {
      w.x += w.vx; w.y += w.vy;
      if (w.x < 40 || w.x > 920) w.vx *= -1;
      if (w.y < 70 || w.y > 500) w.vy *= -1;
      if (Math.hypot(h.x - w.x, h.y - w.y) < 25) { h.hp -= 1.2; if (this.sound && Math.random() < 0.08) this.sound.hit(); }
    }
    if (this.onScore) this.onScore(this.score);
    if (h.hp <= 0) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); }
    else if (this.collected >= this.target) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0c4a6e'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#38bdf8'; for (const s of this.shards) if (!s.taken) { ctx.beginPath(); ctx.arc(s.x, s.y, 10, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ef4444'; for (const wf of this.wolves) { ctx.beginPath(); ctx.arc(wf.x, wf.y, 13, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(this.hero.x, this.hero.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: FROSTFANG VALLEY`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`SHARDS: ${this.collected}/${this.target}  |  HP: ${Math.max(0, Math.floor(this.hero.hp))}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
