// 058 — Sky Kingdoms: Floating Citadel Rune Puzzle & Exploration (30 Stages)
export class SkyKingdoms {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.explorer = { x: 120, y: 270 }; this.runes = []; this.sentinels = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Explore Citadels | Space: Activate Rune Aura | P: Pause | R: Restart'; }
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
    this.explorer = { x: 100, y: h / 2 };
    this.runes = Array.from({ length: 4 + Math.floor(this.currentLevel / 8) }, (_, i) => ({ x: 220 + i * 150, y: 120 + ((i * 110) % (h - 240)), active: false }));
    this.sentinels = Array.from({ length: 3 + Math.floor(this.currentLevel / 5) }, (_, i) => ({ x: 320 + i * 160, y: 100 + i * 70, vy: i % 2 === 0 ? 1.5 : -1.5 }));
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
      for (const r of this.runes) if (!r.active && Math.hypot(r.x - this.explorer.x, r.y - this.explorer.y) < 55) { r.active = true; this.score += 150; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.coin(); }
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.score = 0; this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const p = this.explorer, w = this.canvas.width, h = this.canvas.height;
    let mx = ((this.keys['KeyD'] || this.keys['ArrowRight']) ? 1 : 0) - ((this.keys['KeyA'] || this.keys['ArrowLeft']) ? 1 : 0);
    let my = ((this.keys['KeyS'] || this.keys['ArrowDown']) ? 1 : 0) - ((this.keys['KeyW'] || this.keys['ArrowUp']) ? 1 : 0);
    p.x = Math.max(40, Math.min(w - 40, p.x + mx * 4)); p.y = Math.max(60, Math.min(h - 40, p.y + my * 4));
    for (const r of this.runes) if (!r.active && Math.hypot(r.x - p.x, r.y - p.y) < 28) { r.active = true; this.score += 150; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.coin(); }
    for (const s of this.sentinels) {
      s.y += s.vy; if (s.y < 80 || s.y > h - 80) s.vy *= -1;
      if (Math.hypot(s.x - p.x, s.y - p.y) < 24) { this.running = false; if (this.sound) this.sound.impact(); if (this.onGameOver) this.onGameOver(this.score); return; }
    }
    if (this.runes.every(r => r.active)) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0369a1'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e0f2fe'; ctx.fillRect(60, 70, w - 120, h - 130);
    for (const r of this.runes) { ctx.fillStyle = r.active ? '#22c55e' : '#f59e0b'; ctx.beginPath(); ctx.arc(r.x, r.y, 14, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ef4444'; for (const s of this.sentinels) ctx.fillRect(s.x - 12, s.y - 12, 24, 24);
    ctx.fillStyle = '#1d4ed8'; ctx.beginPath(); ctx.arc(this.explorer.x, this.explorer.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: SKY KINGDOMS`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`RUNES: ${this.runes.filter(r => r.active).length}/${this.runes.length}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
