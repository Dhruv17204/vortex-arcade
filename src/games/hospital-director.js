// 311 — Hospital Director: Triage Bays & Med-Tech Management (30 Stages)
export class HospitalDirector {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.funds = 250; this.treated = 0; this.target = 10;
    this.bays = []; this.patients = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleClick = this.handleClick.bind(this);
  }
  getControls() { return 'Click / 1: Open Med Bay (100$) | Space: Treat Patients | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.funds = 250; this.treated = 0; this.target = 8 + this.currentLevel * 2;
    this.bays = [{ x: 240, y: 260 }, { x: 460, y: 260 }];
    this.patients = Array.from({ length: 4 }, (_, i) => ({ x: 160 + i * 160, y: 420 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.canvas?.addEventListener('click', this.handleClick); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.canvas?.removeEventListener('click', this.handleClick); this.listenersAttached = false; }
  addBay(x, y) {
    if (this.funds < 100) return;
    this.funds -= 100; this.bays.push({ x, y });
    if (this.sound) this.sound.coin();
  }
  handleClick(e) {
    if (!this.running || this.paused) return;
    const r = this.canvas.getBoundingClientRect();
    this.addBay(((e.clientX - r.left) / r.width) * 960, ((e.clientY - r.top) / r.height) * 540);
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Digit1') this.addBay(220 + (this.bays.length * 130) % 520, 220 + (this.bays.length % 2) * 90);
    else if (e.code === 'Space' && !this.paused) {
      this.treated += this.bays.length; this.funds += 35 * this.bays.length; this.score += 120 * this.bays.length;
      if (this.sound) this.sound.coin();
    }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    if (Math.random() < 0.025) { this.treated++; this.funds += 25; this.score += 75; }
    if (this.onScore) this.onScore(this.score);
    if (this.treated >= this.target) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    for (const b of this.bays) {
      ctx.fillStyle = '#1e293b'; ctx.fillRect(b.x - 45, b.y - 30, 90, 60);
      ctx.fillStyle = '#ef4444'; ctx.fillRect(b.x - 10, b.y - 3, 20, 6); ctx.fillRect(b.x - 3, b.y - 10, 6, 20);
    }
    ctx.fillStyle = '#38bdf8'; for (const p of this.patients) { ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: HOSPITAL DIRECTOR`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`FUNDS: $${this.funds}  |  BAYS: ${this.bays.length}  |  TREATED: ${this.treated}/${this.target}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
