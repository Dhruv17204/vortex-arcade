// 157 — Badminton Blitz: Singles Shuttlecock Rally Court (30 Stages)
export class BadmintonBlitz {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.pPts = 0; this.aiPts = 0; this.keys = {};
    this.p1 = { x: 220, y: 420 }; this.ai = { x: 740, y: 420 }; this.shuttle = { x: 250, y: 220, vx: 4.5, vy: -3 };
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'A/D or Left/Right: Move | Space: Smash Shuttlecock | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() { this.pPts = 0; this.aiPts = 0; this.score = 0; this.p1 = { x: 220, y: 420 }; this.ai = { x: 740, y: 420 }; this.shuttle = { x: 260, y: 220, vx: 4.5, vy: -3 }; }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (e.code === 'Space' && !this.paused && Math.hypot(this.shuttle.x - this.p1.x, this.shuttle.y - this.p1.y) < 75) {
      e.preventDefault(); this.shuttle.vx = 7.5; this.shuttle.vy = -8;
      this.score += 50; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.batHit();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const w = this.canvas.width, s = this.shuttle;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) this.p1.x = Math.max(40, this.p1.x - 5.2);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) this.p1.x = Math.min(w / 2 - 24, this.p1.x + 5.2);
    const aiSp = 3 + this.currentLevel * 0.09;
    if (this.ai.x < Math.max(w / 2 + 28, s.x)) this.ai.x += aiSp; else if (this.ai.x > Math.max(w / 2 + 28, s.x)) this.ai.x -= aiSp;
    s.vy += 0.22; s.vx *= 0.994; s.x += s.vx; s.y += s.vy;
    if (s.x < 16 || s.x > w - 16) s.vx *= -1;
    if (Math.abs(s.x - w / 2) < 10 && s.y > 290) s.vx *= -1;
    if (Math.hypot(s.x - this.ai.x, s.y - this.ai.y) < 42 && s.vx > 0) { s.vx = -6.5; s.vy = -8.5; if (this.sound) this.sound.batHit(); }
    if (s.y > 445) {
      if (s.x < w / 2) { this.aiPts++; s.x = 260; if (this.sound) this.sound.impact(); }
      else { this.pPts++; this.score += 200; if (this.onScore) this.onScore(this.score); s.x = 700; if (this.sound) this.sound.score(); }
      s.y = 220; s.vx = s.x < w / 2 ? 4.5 : -4.5; s.vy = -3;
      if (this.aiPts >= 5) { this.running = false; if (this.onGameOver) this.onGameOver(this.score); }
      else if (this.pPts >= 5) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#065f46'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fff'; ctx.fillRect(w / 2 - 3, 290, 6, 160);
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.p1.x, this.p1.y, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(this.ai.x, this.ai.y, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(this.shuttle.x, this.shuttle.y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: BADMINTON BLITZ (${this.pPts}-${this.aiPts})`, 20, 35);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
