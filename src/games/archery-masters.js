// 168 — Archery Masters: Precision Target Range (30 Stages)
export class ArcheryMasters {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.hits = 0; this.targetHits = 6;
    this.aim = 0; this.arrows = []; this.board = { x: 820, y: 270, vy: 2.5 }; this.keys = {};
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'W/S or Up/Down: Aim Bow | Space: Loose Arrow | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.hits = 0; this.targetHits = 5 + Math.floor(this.currentLevel * 0.35);
    this.aim = 0; this.arrows = []; this.board = { x: 820, y: 270, vy: 2.2 + this.currentLevel * 0.1 };
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true; if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Space' && !this.paused) {
      this.arrows.push({ x: 130, y: 270, vx: Math.cos(this.aim) * 14, vy: Math.sin(this.aim) * 14 });
      if (this.sound) this.sound.shoot();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) this.aim = Math.max(-0.6, this.aim - 0.04);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) this.aim = Math.min(0.6, this.aim + 0.04);
    this.board.y += this.board.vy;
    if (this.board.y < 100 || this.board.y > 460) this.board.vy *= -1;
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const a = this.arrows[i]; a.x += a.vx; a.y += a.vy;
      if (Math.hypot(a.x - this.board.x, a.y - this.board.y) < 34) {
        this.arrows.splice(i, 1); this.hits++; this.score += 200; if (this.sound) this.sound.coin();
      } else if (a.x > 960 || a.y < 0 || a.y > 540) this.arrows.splice(i, 1);
    }
    if (this.onScore) this.onScore(this.score);
    if (this.hits >= this.targetHits) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#064e3b'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(this.board.x, this.board.y, 28, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(this.board.x, this.board.y, 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(110, 270); ctx.lineTo(110 + Math.cos(this.aim) * 44, 270 + Math.sin(this.aim) * 44); ctx.stroke();
    ctx.fillStyle = '#fde047'; for (const a of this.arrows) ctx.fillRect(a.x - 8, a.y - 2, 16, 4);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: ARCHERY MASTERS`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`BULLSEYES: ${this.hits}/${this.targetHits}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
