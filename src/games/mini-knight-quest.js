// 263 — Mini Knight Quest: Battlement Hop & Crown Collect (30 Stages)
export class MiniKnightQuest {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.knight = { x: 100, y: 390, vy: 0, grounded: true }; this.crowns = []; this.slimes = []; this.collected = 0; this.target = 5;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'A/D: Move Knight | W/Space: Jump | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.collected = 0; this.target = 4 + Math.floor(this.currentLevel * 0.35);
    this.knight = { x: 90, y: 390, vy: 0, grounded: true };
    this.crowns = Array.from({ length: this.target }, (_, i) => ({ x: 180 + (i * 145) % 680, y: 310 - (i % 2) * 50, taken: false }));
    this.slimes = Array.from({ length: 2 + Math.floor(this.currentLevel / 6) }, (_, i) => ({ x: 320 + i * 210, vx: (i % 2 ? 1 : -1) * (1.8 + this.currentLevel * 0.07) }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true; if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if ((e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') && !this.paused && this.knight.grounded) {
      this.knight.vy = -12; this.knight.grounded = false; if (this.sound) this.sound.hit();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const k = this.knight;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) k.x = Math.max(40, k.x - 4.8);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) k.x = Math.min(920, k.x + 4.8);
    k.vy += 0.6; k.y += k.vy;
    if (k.y >= 390) { k.y = 390; k.vy = 0; k.grounded = true; }
    for (const c of this.crowns) {
      if (!c.taken && Math.hypot(k.x - c.x, k.y - c.y) < 28) { c.taken = true; this.collected++; this.score += 200; if (this.sound) this.sound.coin(); }
    }
    for (const s of this.slimes) {
      s.x += s.vx; if (s.x < 120 || s.x > 880) s.vx *= -1;
      if (Math.hypot(k.x - s.x, k.y - 404) < 26 && k.vy >= 0) {
        if (k.y < 385) { s.x = -500; this.score += 150; k.vy = -8; if (this.sound) this.sound.impact(); }
        else { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); return; }
      }
    }
    if (this.onScore) this.onScore(this.score);
    if (this.collected >= this.target) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#475569'; ctx.fillRect(0, 420, w, 120);
    ctx.fillStyle = '#facc15'; for (const c of this.crowns) if (!c.taken) { ctx.beginPath(); ctx.arc(c.x, c.y, 10, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#22c55e'; for (const s of this.slimes) if (s.x > 0) { ctx.beginPath(); ctx.arc(s.x, 406, 14, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(this.knight.x - 12, this.knight.y - 16, 24, 34);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: MINI KNIGHT QUEST`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`CROWNS: ${this.collected}/${this.target}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
