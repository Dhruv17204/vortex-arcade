// 212 — Phantom Ops: Tactical Recon Marksman (30 Stages)
export class PhantomOps {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.targetsLeft = 8; this.reticle = { x: 480, y: 270 }; this.drones = []; this.keys = {};
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this); this.handleClick = this.handleClick.bind(this);
  }
  getControls() { return 'WASD / Arrows: Aim Scope | Space / Click: Suppressed Shot | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.targetsLeft = 6 + Math.floor(this.currentLevel * 0.5);
    this.reticle = { x: 480, y: 270 };
    this.drones = Array.from({ length: 4 }, (_, i) => ({ x: 160 + i * 200, y: 140 + (i % 2) * 200, vx: (i % 2 ? 1 : -1) * (1.8 + this.currentLevel * 0.08) }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.canvas?.addEventListener('click', this.handleClick); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.canvas?.removeEventListener('click', this.handleClick); this.listenersAttached = false; }
  fireAt(x, y) {
    if (this.sound) this.sound.shoot();
    for (const d of this.drones) {
      if (Math.hypot(x - d.x, y - d.y) < 30) {
        this.targetsLeft--; this.score += 180; d.x = 100 + Math.random() * 760; d.y = 100 + Math.random() * 340;
        if (this.sound) this.sound.impact(); break;
      }
    }
    if (this.onScore) this.onScore(this.score);
    if (this.targetsLeft <= 0) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  handleClick(e) {
    if (!this.running || this.paused) return;
    const r = this.canvas.getBoundingClientRect();
    this.reticle.x = ((e.clientX - r.left) / r.width) * 960;
    this.reticle.y = ((e.clientY - r.top) / r.height) * 540;
    this.fireAt(this.reticle.x, this.reticle.y);
  }
  handleKeyDown(e) {
    this.keys[e.code] = true; if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Space' && !this.paused) this.fireAt(this.reticle.x, this.reticle.y);
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) this.reticle.x = Math.max(40, this.reticle.x - 6);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) this.reticle.x = Math.min(920, this.reticle.x + 6);
    if (this.keys['KeyW'] || this.keys['ArrowUp']) this.reticle.y = Math.max(70, this.reticle.y - 6);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) this.reticle.y = Math.min(500, this.reticle.y + 6);
    for (const d of this.drones) { d.x += d.vx; if (d.x < 60 || d.x > 900) d.vx *= -1; }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, w, h);
    for (const d of this.drones) { ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(d.x, d.y, 16, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(this.reticle.x, this.reticle.y, 24, 0, Math.PI * 2); ctx.moveTo(this.reticle.x - 32, this.reticle.y); ctx.lineTo(this.reticle.x + 32, this.reticle.y); ctx.moveTo(this.reticle.x, this.reticle.y - 32); ctx.lineTo(this.reticle.x, this.reticle.y + 32); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: PHANTOM OPS`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`DRONES REMAINING: ${this.targetsLeft}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
