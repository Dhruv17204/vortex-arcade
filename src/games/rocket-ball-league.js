// 411 — Rocket Ball League: Turbo Car Arena Soccer (30 Stages)
export class RocketBallLeague {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.goals = 0; this.targetGoals = 3; this.keys = {};
    this.car = { x: 200, y: 270, vx: 0, vy: 0 }; this.ai = { x: 760, y: 270 }; this.ball = { x: 480, y: 270, vx: 0, vy: 0 };
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Drive Car | Space: Rocket Boost | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.goals = 0; this.targetGoals = 2 + Math.floor(this.currentLevel / 5);
    this.car = { x: 200, y: 270, vx: 0, vy: 0 }; this.ai = { x: 760, y: 270 }; this.ball = { x: 480, y: 270, vx: 0, vy: 0 };
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) { this.keys[e.code] = true; if (!this.running) return; if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart(); }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const c = this.car, sp = this.keys['Space'] ? 7.5 : 5;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) c.x = Math.max(40, c.x - sp);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) c.x = Math.min(920, c.x + sp);
    if (this.keys['KeyW'] || this.keys['ArrowUp']) c.y = Math.max(70, c.y - sp);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) c.y = Math.min(490, c.y + sp);
    this.ai.y += Math.sign(this.ball.y - this.ai.y) * (2.6 + this.currentLevel * 0.08);
    const b = this.ball; b.x += b.vx; b.y += b.vy; b.vx *= 0.985; b.vy *= 0.985;
    if (b.y < 70 || b.y > 490) b.vy *= -1;
    if (Math.hypot(c.x - b.x, c.y - b.y) < 30) { const a = Math.atan2(b.y - c.y, b.x - c.x); b.vx = Math.cos(a) * 10; b.vy = Math.sin(a) * 10; if (this.sound) this.sound.hit(); }
    if (Math.hypot(this.ai.x - b.x, this.ai.y - b.y) < 30) { b.vx = -8; b.vy = (Math.random() - 0.5) * 6; if (this.sound) this.sound.hit(); }
    if (b.x > 925 && b.y > 190 && b.y < 350) {
      this.goals++; this.score += 300; b.x = 480; b.y = 270; b.vx = 0; b.vy = 0;
      if (this.sound) this.sound.coin();
    } else if (b.x < 35 || b.x > 925) b.vx *= -1;
    if (this.onScore) this.onScore(this.score);
    if (this.goals >= this.targetGoals) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#065f46'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; ctx.strokeRect(30, 65, w - 60, h - 105);
    ctx.fillStyle = '#facc15'; ctx.fillRect(925, 190, 12, 160);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(this.car.x - 16, this.car.y - 12, 32, 24);
    ctx.fillStyle = '#ef4444'; ctx.fillRect(this.ai.x - 16, this.ai.y - 12, 32, 24);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(this.ball.x, this.ball.y, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: ROCKET BALL LEAGUE`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`GOALS: ${this.goals}/${this.targetGoals}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
