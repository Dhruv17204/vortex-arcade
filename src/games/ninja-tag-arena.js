// 418 — Ninja Tag Arena: Fast-Paced Shinobi Tag Party (30 Stages)
export class NinjaTagArena {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.tags = 0; this.targetTags = 6; this.keys = {};
    this.ninja = { x: 480, y: 270 }; this.rivals = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Sprint | Space: Shadow Dash | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.tags = 0; this.targetTags = 5 + Math.floor(this.currentLevel * 0.4);
    this.ninja = { x: 480, y: 270 };
    this.rivals = Array.from({ length: 3 }, (_, i) => ({ x: 160 + i * 260, y: 140 + (i % 2) * 200, vx: (i % 2 ? 1 : -1) * (2.5 + this.currentLevel * 0.08), vy: 2 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) { this.keys[e.code] = true; if (!this.running) return; if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart(); }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const n = this.ninja, sp = this.keys['Space'] ? 7.5 : 5.2;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) n.x = Math.max(40, n.x - sp);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) n.x = Math.min(920, n.x + sp);
    if (this.keys['KeyW'] || this.keys['ArrowUp']) n.y = Math.max(70, n.y - sp);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) n.y = Math.min(500, n.y + sp);
    for (const r of this.rivals) {
      r.x += r.vx; r.y += r.vy;
      if (r.x < 40 || r.x > 920) r.vx *= -1;
      if (r.y < 70 || r.y > 500) r.vy *= -1;
      if (Math.hypot(n.x - r.x, n.y - r.y) < 30) {
        this.tags++; this.score += 200; r.x = 100 + Math.random() * 760; r.y = 100 + Math.random() * 340;
        if (this.sound) this.sound.coin();
      }
    }
    if (this.onScore) this.onScore(this.score);
    if (this.tags >= this.targetTags) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f43f5e'; for (const r of this.rivals) { ctx.beginPath(); ctx.arc(r.x, r.y, 14, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.ninja.x, this.ninja.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: NINJA TAG ARENA`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`TAGS: ${this.tags}/${this.targetTags}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
