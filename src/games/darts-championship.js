// 169 — Darts Championship: Precision 3-Ring Dartboard (30 Stages)
export class DartsChampionship {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.targetScore = 600;
    this.aim = { x: 480, y: 270, vx: 4.5, vy: 3.2 }; this.darts = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleClick = this.handleClick.bind(this);
  }
  getControls() { return 'Space / Click: Throw Dart at Bullseye | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.targetScore = 500 + this.currentLevel * 80;
    this.aim = { x: 480, y: 270, vx: 4 + this.currentLevel * 0.12, vy: 3 + this.currentLevel * 0.08 };
    this.darts = [];
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.canvas?.addEventListener('click', this.handleClick); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.canvas?.removeEventListener('click', this.handleClick); this.listenersAttached = false; }
  throwDart(x, y) {
    const d = Math.hypot(x - 480, y - 270);
    const pts = d < 32 ? 250 : (d < 85 ? 150 : (d < 140 ? 75 : 20));
    this.darts.push({ x, y }); this.score += pts;
    if (this.sound) this.sound.coin();
    if (this.onScore) this.onScore(this.score);
    if (this.score >= this.targetScore) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  handleClick(e) {
    if (!this.running || this.paused) return;
    const r = this.canvas.getBoundingClientRect();
    this.throwDart(((e.clientX - r.left) / r.width) * 960, ((e.clientY - r.top) / r.height) * 540);
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Space' && !this.paused) this.throwDart(this.aim.x, this.aim.y);
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    this.aim.x += this.aim.vx; this.aim.y += this.aim.vy;
    if (this.aim.x < 340 || this.aim.x > 620) this.aim.vx *= -1;
    if (this.aim.y < 130 || this.aim.y > 410) this.aim.vy *= -1;
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#18181b'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.arc(480, 270, 140, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(480, 270, 85, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(480, 270, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#38bdf8'; for (const dt of this.darts) { ctx.beginPath(); ctx.arc(dt.x, dt.y, 5, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(this.aim.x, this.aim.y, 16, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: DARTS CHAMPIONSHIP`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`SCORE: ${this.score}/${this.targetScore}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
