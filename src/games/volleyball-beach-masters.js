// 155 — Volleyball Beach Masters: Sunlit Sand Court 2D Physics Volleyball (30 Stages)
export class VolleyballBeachMasters {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.pPts = 0; this.aiPts = 0; this.keys = {};
    this.p1 = { x: 220, y: 430, vy: 0, grounded: true };
    this.ai = { x: 740, y: 430, vy: 0, grounded: true };
    this.ball = { x: 240, y: 200, vx: 3, vy: 0 };
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'A/D: Move | W/Space: Jump & Spike | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.pPts = 0; this.aiPts = 0; this.score = 0;
    this.p1 = { x: 220, y: 430, vy: 0, grounded: true };
    this.ai = { x: 740, y: 430, vy: 0, grounded: true };
    this.ball = { x: 240, y: 180, vx: 3.2, vy: 0 };
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if ((e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') && !this.paused && this.p1.grounded) {
      e.preventDefault(); this.p1.vy = -11; this.p1.grounded = false; if (this.sound) this.sound.jump();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const w = this.canvas.width, p = this.p1, b = this.ball;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) p.x = Math.max(40, p.x - 5);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) p.x = Math.min(w / 2 - 28, p.x + 5);
    if (!p.grounded) { p.vy += 0.5; p.y += p.vy; if (p.y >= 430) { p.y = 430; p.vy = 0; p.grounded = true; } }

    const aiSp = 3 + this.currentLevel * 0.08;
    if (this.ai.x < Math.max(w / 2 + 30, b.x)) this.ai.x += aiSp; else if (this.ai.x > Math.max(w / 2 + 30, b.x)) this.ai.x -= aiSp;
    this.ai.x = Math.max(w / 2 + 28, Math.min(w - 40, this.ai.x));

    b.vy += 0.25; b.x += b.vx; b.y += b.vy;
    if (b.x < 16 || b.x > w - 16) b.vx *= -1;
    if (b.y < 16) { b.y = 16; b.vy *= -0.8; }
    if (Math.abs(b.x - w / 2) < 12 && b.y > 300) { b.vx *= -1; b.x = b.x < w / 2 ? w / 2 - 14 : w / 2 + 14; }

    for (const pl of [p, this.ai]) {
      if (Math.hypot(b.x - pl.x, b.y - pl.y) < 34) {
        b.vy = -9.5; b.vx = (b.x - pl.x) * 0.22 + (pl === p ? 2.5 : -2.5);
        if (pl === p) { this.score += 30; if (this.onScore) this.onScore(this.score); }
        if (this.sound) this.sound.bounce();
      }
    }
    if (b.y > 445) {
      if (b.x < w / 2) { this.aiPts++; b.x = 240; if (this.sound) this.sound.impact(); }
      else { this.pPts++; this.score += 200; if (this.onScore) this.onScore(this.score); b.x = 720; if (this.sound) this.sound.score(); }
      b.y = 180; b.vx = b.x < w / 2 ? 3 : -3; b.vy = 0;
      if (this.aiPts >= 5) { this.running = false; if (this.onGameOver) this.onGameOver(this.score); }
      else if (this.pPts >= 5) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(0, 0, w, 450);
    ctx.fillStyle = '#fde68a'; ctx.fillRect(0, 450, w, h - 450);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(w / 2 - 4, 300, 8, 150);
    ctx.fillStyle = '#0284c7'; ctx.beginPath(); ctx.arc(this.p1.x, this.p1.y, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e11d48'; ctx.beginPath(); ctx.arc(this.ai.x, this.ai.y, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(this.ball.x, this.ball.y, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel}/30: VOLLEYBALL BEACH MASTERS`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText(`PLAYER ${this.pPts} - ${this.aiPts} RIVAL (FIRST TO 5)`, 20, 50);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
