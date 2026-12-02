// 164 — Skatepark Legends: Vert Ramp Tricks & Rail Grinds (30 Stages)
export class SkateparkLegends {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.targetScore = 1000; this.keys = {};
    this.skater = { x: 480, y: 400, vy: 0, grounded: true, spin: 0 }; this.rails = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'A/D: Carve Park | W/Space: Kickflip Trick | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.targetScore = 900 + this.currentLevel * 180;
    this.skater = { x: 480, y: 400, vy: 0, grounded: true, spin: 0 };
    this.rails = [{ x: 220, y: 340, w: 180 }, { x: 560, y: 310, w: 200 }];
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true; if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if ((e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') && !this.paused && this.skater.grounded) {
      this.skater.vy = -12; this.skater.grounded = false; this.skater.spin = 1;
      this.score += 140; if (this.sound) this.sound.coin();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const s = this.skater;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) s.x = Math.max(40, s.x - 6);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) s.x = Math.min(920, s.x + 6);
    s.vy += 0.55; s.y += s.vy;
    for (const r of this.rails) {
      if (s.vy > 0 && s.x >= r.x && s.x <= r.x + r.w && Math.abs(s.y + 18 - r.y) < 12) {
        s.y = r.y - 18; s.vy = 0; s.grounded = true; this.score += 8;
      }
    }
    if (s.y >= 400) { s.y = 400; s.vy = 0; s.grounded = true; s.spin = 0; }
    if (this.onScore) this.onScore(this.score);
    if (this.score >= this.targetScore) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#334155'; ctx.fillRect(0, 420, w, 120);
    ctx.fillStyle = '#38bdf8'; for (const r of this.rails) ctx.fillRect(r.x, r.y, r.w, 8);
    ctx.fillStyle = '#facc15'; ctx.fillRect(this.skater.x - 18, this.skater.y + 8, 36, 7);
    ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(this.skater.x, this.skater.y - 6, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: SKATEPARK LEGENDS`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`TRICK SCORE: ${this.score}/${this.targetScore}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
