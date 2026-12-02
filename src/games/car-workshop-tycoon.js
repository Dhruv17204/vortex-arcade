// 308 — Car Workshop Tycoon: Service Bays, Diagnostics & Repair Sim (30 Stages)
export class CarWorkshopTycoon {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.targetRevenue = 500; this.bays = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleMouseDown = this.handleMouseDown.bind(this);
  }
  getControls() { return 'Click Bay / 1-3: Repair & Deliver Vehicles | Space: Service Ready Bay | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, p) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetRevenue = (p && p.targetScore) || (500 + (this.currentLevel - 1) * 140); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0;
    this.bays = [{ id: 1, x: 220, y: 240, prog: 0, state: 'broken' }, { id: 2, x: 480, y: 240, prog: 0, state: 'broken' }, { id: 3, x: 740, y: 240, prog: 0, state: 'broken' }];
  }
  serviceBay(i) {
    const b = this.bays[i]; if (!b) return;
    if (b.state === 'broken') { b.state = 'repairing'; b.prog = 0; if (this.sound) this.sound.click(); }
    else if (b.state === 'done') {
      b.state = 'broken'; b.prog = 0; this.score += 175; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.coin();
      if (this.score >= this.targetRevenue) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
    }
  }
  attachListeners() {
    if (this.listenersAttached) return;
    window.addEventListener('keydown', this.handleKeyDown);
    if (this.canvas) this.canvas.addEventListener('mousedown', this.handleMouseDown);
    this.listenersAttached = true;
  }
  detachListeners() {
    if (!this.listenersAttached) return;
    window.removeEventListener('keydown', this.handleKeyDown);
    if (this.canvas) this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    this.listenersAttached = false;
  }
  handleMouseDown(e) {
    if (!this.canvas || !this.running || this.paused) return;
    const rect = this.canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / (rect.width || 1)) * this.canvas.width;
    const my = ((e.clientY - rect.top) / (rect.height || 1)) * this.canvas.height;
    this.bays.forEach((b, i) => { if (Math.hypot(mx - b.x, my - b.y) < 75) this.serviceBay(i); });
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code === 'Digit1') this.serviceBay(0);
    else if (e.code === 'Digit2') this.serviceBay(1);
    else if (e.code === 'Digit3') this.serviceBay(2);
    else if (e.code === 'Space') { e.preventDefault(); this.bays.forEach((b, i) => { if (b.state !== 'repairing') this.serviceBay(i); }); }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    for (const b of this.bays) if (b.state === 'repairing') { b.prog += 1.4; if (b.prog >= 100) b.state = 'done'; }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#1f2937'; ctx.fillRect(0, 0, w, h);
    for (const b of this.bays) {
      ctx.fillStyle = b.state === 'done' ? '#22c55e' : (b.state === 'repairing' ? '#f59e0b' : '#ef4444');
      ctx.fillRect(b.x - 65, b.y - 50, 130, 100);
      ctx.fillStyle = '#fff'; ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText(`BAY ${b.id}`, b.x - 20, b.y - 12);
      ctx.fillText(b.state === 'done' ? 'DELIVER!' : (b.state === 'repairing' ? `${Math.floor(b.prog)}%` : 'REPAIR'), b.x - 28, b.y + 15);
    }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: CAR WORKSHOP TYCOON`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#fde047';
    ctx.fillText(`REVENUE: $${this.score} / $${this.targetRevenue}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
