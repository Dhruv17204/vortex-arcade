// 154 — Tennis Grand Rally: Clay, Grass & Hard-Court Singles (30 Stages)
export class TennisGrandRally {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.pPts = 0; this.aiPts = 0; this.keys = {};
    this.player = { x: 140, y: 270, swing: 0 }; this.ai = { x: 820, y: 270 };
    this.ball = { x: 480, y: 270, vx: -5, vy: 2 };
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Court Move | Space: Swing / Power Return | P: Pause | R: Restart'; }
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
    this.player = { x: 140, y: 270, swing: 0 }; this.ai = { x: 820, y: 270 };
    this.ball = { x: 480, y: 270, vx: -5 - this.currentLevel * 0.08, vy: 2.2 };
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (e.code === 'Space' && !this.paused) { e.preventDefault(); this.player.swing = 12; if (this.sound) this.sound.click(); }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const p = this.player, b = this.ball, h = this.canvas.height, w = this.canvas.width;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) p.y = Math.max(85, p.y - 5);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) p.y = Math.min(h - 85, p.y + 5);
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) p.x = Math.max(60, p.x - 4);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) p.x = Math.min(w * 0.45, p.x + 4);
    if (p.swing > 0) p.swing--;

    const aiSpeed = 2.6 + this.currentLevel * 0.1;
    if (this.ai.y < b.y - 8) this.ai.y += aiSpeed; else if (this.ai.y > b.y + 8) this.ai.y -= aiSpeed;
    this.ai.y = Math.max(85, Math.min(h - 85, this.ai.y));

    b.x += b.vx; b.y += b.vy;
    if (b.y < 75 || b.y > h - 75) { b.vy *= -1; if (this.sound) this.sound.bounce(); }
    if (b.vx < 0 && Math.hypot(b.x - p.x, b.y - p.y) < (p.swing > 0 ? 44 : 26)) {
      b.vx = Math.abs(b.vx) * (p.swing > 0 ? 1.12 : 1.0);
      b.vy = (b.y - p.y) * 0.16;
      this.score += p.swing > 0 ? 60 : 30;
      if (this.onScore) this.onScore(this.score);
      if (this.sound) this.sound.batHit();
    }
    if (b.vx > 0 && Math.hypot(b.x - this.ai.x, b.y - this.ai.y) < 30) {
      b.vx = -Math.min(11, Math.abs(b.vx)); b.vy = (b.y - this.ai.y) * 0.14;
      if (this.sound) this.sound.batHit();
    }
    if (b.x < 30) {
      this.aiPts++; b.x = w / 2; b.y = h / 2; b.vx = 5; b.vy = 2;
      if (this.sound) this.sound.impact();
      if (this.aiPts >= 5) { this.running = false; if (this.onGameOver) this.onGameOver(this.score); }
    } else if (b.x > w - 30) {
      this.pPts++; this.score += 200; if (this.onScore) this.onScore(this.score);
      b.x = w / 2; b.y = h / 2; b.vx = -5; b.vy = -2;
      if (this.sound) this.sound.score();
      if (this.pPts >= 5) {
        this.running = false; if (this.sound) this.sound.levelUp();
        if (this.onStageComplete) this.onStageComplete(this.score, this.aiPts <= 1 ? 3 : 2, this.currentLevel);
      }
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    const surfaces = ['#b45309', '#15803d', '#1d4ed8'];
    ctx.fillStyle = surfaces[(this.currentLevel - 1) % 3]; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.strokeRect(50, 70, w - 100, h - 140);
    ctx.beginPath(); ctx.moveTo(w / 2, 70); ctx.lineTo(w / 2, h - 70); ctx.stroke();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.player.x, this.player.y, 15, 0, Math.PI * 2); ctx.fill();
    if (this.player.swing > 0) { ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(this.player.x, this.player.y, 32, -1, 1); ctx.stroke(); }
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(this.ai.x, this.ai.y, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(this.ball.x, this.ball.y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel}/30: TENNIS GRAND RALLY`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText(`PLAYER ${this.pPts} - ${this.aiPts} RIVAL  (FIRST TO 5)`, 20, 50);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
