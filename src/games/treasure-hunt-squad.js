// 409 — Treasure Hunt Squad: Co-op / AI Island Treasure Hunt (30 Stages)
export class TreasureHuntSquad {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.p1 = { x: 140, y: 270 }; this.ally = { x: 140, y: 330 }; this.chests = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Explore Map | Space: Dig Treasure Chests | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    const w = this.canvas ? this.canvas.width : 960, h = this.canvas ? this.canvas.height : 540;
    this.p1 = { x: 120, y: h / 2 - 20 }; this.ally = { x: 120, y: h / 2 + 20 };
    this.chests = Array.from({ length: 4 + Math.floor(this.currentLevel / 6) }, (_, i) => ({
      x: 240 + ((i * 170 + this.currentLevel * 29) % (w - 320)), y: 90 + ((i * 115) % (h - 180)), dug: false
    }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (e.code === 'Space' && !this.paused) {
      e.preventDefault();
      for (const c of this.chests) if (!c.dug && Math.hypot(c.x - this.p1.x, c.y - this.p1.y) < 42) { c.dug = true; this.score += 150; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.coin(); }
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.score = 0; this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const p = this.p1, w = this.canvas.width, h = this.canvas.height;
    let mx = ((this.keys['KeyD'] || this.keys['ArrowRight']) ? 1 : 0) - ((this.keys['KeyA'] || this.keys['ArrowLeft']) ? 1 : 0);
    let my = ((this.keys['KeyS'] || this.keys['ArrowDown']) ? 1 : 0) - ((this.keys['KeyW'] || this.keys['ArrowUp']) ? 1 : 0);
    p.x = Math.max(30, Math.min(w - 30, p.x + mx * 4.2)); p.y = Math.max(60, Math.min(h - 30, p.y + my * 4.2));
    const target = this.chests.find(c => !c.dug);
    if (target) {
      const dx = target.x - this.ally.x, dy = target.y - this.ally.y, d = Math.hypot(dx, dy) || 1;
      this.ally.x += (dx / d) * 2.1; this.ally.y += (dy / d) * 2.1;
      if (d < 20) { target.dug = true; this.score += 100; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.coin(); }
    }
    for (const c of this.chests) if (!c.dug && Math.hypot(c.x - p.x, c.y - p.y) < 26) { c.dug = true; this.score += 150; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.coin(); }
    if (this.chests.every(c => c.dug)) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f766e'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fde68a'; ctx.fillRect(40, 60, w - 80, h - 100);
    for (const c of this.chests) { ctx.fillStyle = c.dug ? '#78350f' : '#f59e0b'; ctx.fillRect(c.x - 12, c.y - 10, 24, 20); }
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.p1.x, this.p1.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.arc(this.ally.x, this.ally.y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: TREASURE HUNT SQUAD`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`CHESTS: ${this.chests.filter(c => c.dug).length}/${this.chests.length}  |  SCORE: ${this.score}`, 20, 50);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
