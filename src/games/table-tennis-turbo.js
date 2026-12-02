// 156 — Table Tennis Turbo: Fast Spin Paddle Tournament (30 Stages)
export class TableTennisTurbo {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.pPts = 0; this.aiPts = 0; this.keys = {};
    this.p1 = { y: 270 }; this.ai = { y: 270 }; this.ball = { x: 480, y: 270, vx: -6, vy: 2.5 };
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'W/S or Up/Down: Move Paddle | Space: Turbo Spin Smash | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() { this.pPts = 0; this.aiPts = 0; this.score = 0; this.p1 = { y: 270 }; this.ai = { y: 270 }; this.ball = { x: 480, y: 270, vx: -6, vy: 2.5 }; }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const w = this.canvas.width, h = this.canvas.height, b = this.ball;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) this.p1.y = Math.max(90, this.p1.y - 6.5);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) this.p1.y = Math.min(h - 90, this.p1.y + 6.5);
    const aiSp = 3.2 + this.currentLevel * 0.1;
    if (this.ai.y < b.y - 6) this.ai.y += aiSp; else if (this.ai.y > b.y + 6) this.ai.y -= aiSp;
    this.ai.y = Math.max(90, Math.min(h - 90, this.ai.y));
    b.x += b.vx; b.y += b.vy;
    if (b.y < 75 || b.y > h - 75) { b.vy *= -1; if (this.sound) this.sound.bounce(); }
    if (b.vx < 0 && b.x < 105 && b.x > 80 && Math.abs(b.y - this.p1.y) < 48) {
      b.vx = Math.abs(b.vx) * (this.keys['Space'] ? 1.15 : 1.03); b.vy = (b.y - this.p1.y) * 0.16;
      this.score += 40; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.batHit();
    }
    if (b.vx > 0 && b.x > w - 105 && b.x < w - 80 && Math.abs(b.y - this.ai.y) < 48) {
      b.vx = -Math.min(12, Math.abs(b.vx)); b.vy = (b.y - this.ai.y) * 0.15; if (this.sound) this.sound.batHit();
    }
    if (b.x < 50) { this.aiPts++; b.x = w / 2; b.y = h / 2; b.vx = 6; if (this.aiPts >= 5) { this.running = false; if (this.onGameOver) this.onGameOver(this.score); } }
    else if (b.x > w - 50) { this.pPts++; this.score += 200; if (this.onScore) this.onScore(this.score); b.x = w / 2; b.y = h / 2; b.vx = -6; if (this.pPts >= 5) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); } }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1d4ed8'; ctx.fillRect(60, 70, w - 120, h - 140);
    ctx.fillStyle = '#fff'; ctx.fillRect(w / 2 - 2, 70, 4, h - 140);
    ctx.fillStyle = '#ef4444'; ctx.fillRect(85, this.p1.y - 42, 14, 84);
    ctx.fillStyle = '#fbbf24'; ctx.fillRect(w - 99, this.ai.y - 42, 14, 84);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(this.ball.x, this.ball.y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: TABLE TENNIS TURBO (${this.pPts}-${this.aiPts})`, 20, 35);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
