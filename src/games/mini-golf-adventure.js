// 161 — Mini Golf Adventure: Trick-Shot Bumper & Windmill Course (30 Holes)
export class MiniGolfAdventure {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.putts = 0; this.angle = 0; this.power = 11;
    this.ball = { x: 150, y: 280, vx: 0, vy: 0 }; this.cup = { x: 800, y: 270 }; this.wall = { x: 480, y: 180, w: 24, h: 160 };
    this.handleKeyDown = this.handleKeyDown.bind(this);
  }
  getControls() { return 'A/D: Aim Putt | W/S: Power | Space: Strike | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.putts = 0; this.angle = 0; this.power = 11;
    this.ball = { x: 150, y: 280, vx: 0, vy: 0 };
    this.cup = { x: 780, y: 140 + ((this.currentLevel * 43) % 260) };
    this.wall = { x: 470, y: 170 + ((this.currentLevel * 29) % 100), w: 22, h: 150 };
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.listenersAttached = false; }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.angle -= 0.14;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') this.angle += 0.14;
    if (e.code === 'KeyW' || e.code === 'ArrowUp') this.power = Math.min(18, this.power + 1.5);
    if (e.code === 'KeyS' || e.code === 'ArrowDown') this.power = Math.max(4, this.power - 1.5);
    if (e.code === 'Space' && Math.hypot(this.ball.vx, this.ball.vy) < 0.3) {
      this.ball.vx = Math.cos(this.angle) * this.power; this.ball.vy = Math.sin(this.angle) * this.power;
      this.putts++; if (this.sound) this.sound.hit();
    }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const b = this.ball, w = this.wall;
    b.x += b.vx; b.y += b.vy; b.vx *= 0.968; b.vy *= 0.968;
    if (Math.hypot(b.vx, b.vy) < 0.1) { b.vx = 0; b.vy = 0; }
    if (b.x < 60 || b.x > 900) { b.vx *= -0.85; b.x = Math.max(60, Math.min(900, b.x)); }
    if (b.y < 80 || b.y > 480) { b.vy *= -0.85; b.y = Math.max(80, Math.min(480, b.y)); }
    if (b.x > w.x - 8 && b.x < w.x + w.w + 8 && b.y > w.y && b.y < w.y + w.h) { b.vx *= -0.9; if (this.sound) this.sound.impact(); }
    if (Math.hypot(b.x - this.cup.x, b.y - this.cup.y) < 17) {
      this.score = Math.max(150, 950 - this.putts * 100);
      if (this.onScore) this.onScore(this.score);
      this.running = false; if (this.sound) this.sound.levelUp();
      if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel);
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#1e1b4b'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#10b981'; ctx.beginPath(); ctx.roundRect(50, 72, w - 100, h - 120, 18); ctx.fill();
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(this.wall.x, this.wall.y, this.wall.w, this.wall.h);
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(this.cup.x, this.cup.y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(this.ball.x, this.ball.y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`HOLE ${this.currentLevel}/30: MINI GOLF ADVENTURE`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`PUTTS: ${this.putts}  |  POWER: ${this.power.toFixed(0)}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
