// 160 — Golf Legends: Fairway Drive & Precision Putting (30 Holes)
export class GolfLegends {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.strokes = 0; this.angle = -0.25; this.power = 12;
    this.ball = { x: 160, y: 290, vx: 0, vy: 0 }; this.hole = { x: 780, y: 270 }; this.bunker = { x: 480, y: 280, r: 54 };
    this.handleKeyDown = this.handleKeyDown.bind(this);
  }
  getControls() { return 'A/D or Left/Right: Aim | W/S: Power | Space: Putt/Drive | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.strokes = 0; this.angle = 0; this.power = 12;
    this.ball = { x: 140, y: 280, vx: 0, vy: 0 };
    this.hole = { x: 740 + (this.currentLevel % 4) * 35, y: 150 + ((this.currentLevel * 53) % 240) };
    this.bunker = { x: 460, y: 220 + ((this.currentLevel * 37) % 130), r: 44 + (this.currentLevel % 3) * 10 };
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.listenersAttached = false; }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.angle -= 0.12;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') this.angle += 0.12;
    if (e.code === 'KeyW' || e.code === 'ArrowUp') this.power = Math.min(20, this.power + 1.5);
    if (e.code === 'KeyS' || e.code === 'ArrowDown') this.power = Math.max(4, this.power - 1.5);
    if (e.code === 'Space' && Math.hypot(this.ball.vx, this.ball.vy) < 0.4) {
      this.ball.vx = Math.cos(this.angle) * this.power; this.ball.vy = Math.sin(this.angle) * this.power;
      this.strokes++; if (this.sound) this.sound.hit();
    }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const b = this.ball;
    b.x += b.vx; b.y += b.vy;
    const inSand = Math.hypot(b.x - this.bunker.x, b.y - this.bunker.y) < this.bunker.r;
    const drag = inSand ? 0.88 : 0.965;
    b.vx *= drag; b.vy *= drag;
    if (Math.abs(b.vx) < 0.08 && Math.abs(b.vy) < 0.08) { b.vx = 0; b.vy = 0; }
    if (b.x < 50 || b.x > 910) { b.vx *= -0.8; b.x = Math.max(50, Math.min(910, b.x)); }
    if (b.y < 70 || b.y > 490) { b.vy *= -0.8; b.y = Math.max(70, Math.min(490, b.y)); }
    if (Math.hypot(b.x - this.hole.x, b.y - this.hole.y) < 18) {
      this.score = Math.max(100, 1000 - this.strokes * 120);
      if (this.onScore) this.onScore(this.score);
      this.running = false; if (this.sound) this.sound.levelUp();
      if (this.onStageComplete) this.onStageComplete(this.score, this.strokes <= 3 ? 3 : 2, this.currentLevel);
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#064e3b'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#15803d'; ctx.beginPath(); ctx.roundRect(44, 64, w - 88, h - 108, 28); ctx.fill();
    ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(this.bunker.x, this.bunker.y, this.bunker.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(this.hole.x, this.hole.y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(this.hole.x, this.hole.y); ctx.lineTo(this.hole.x, this.hole.y - 42); ctx.stroke();
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.moveTo(this.hole.x, this.hole.y - 42); ctx.lineTo(this.hole.x + 22, this.hole.y - 34); ctx.lineTo(this.hole.x, this.hole.y - 26); ctx.closePath(); ctx.fill();
    if (Math.hypot(this.ball.vx, this.ball.vy) < 0.4) {
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(this.ball.x, this.ball.y); ctx.lineTo(this.ball.x + Math.cos(this.angle) * (this.power * 6), this.ball.y + Math.sin(this.angle) * (this.power * 6)); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(this.ball.x, this.ball.y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`HOLE ${this.currentLevel}/30: GOLF LEGENDS`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`STROKES: ${this.strokes}  |  POWER: ${this.power.toFixed(0)}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
