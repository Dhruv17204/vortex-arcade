// 306 — Supermarket Empire: Shelf Restocking & Checkout Store Sim (30 Stages)
export class SupermarketEmpire {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.targetRevenue = 500; this.aisles = []; this.checkoutQueue = 2; this.cd = 60;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleMouseDown = this.handleMouseDown.bind(this);
  }
  getControls() { return 'Click / 1-3: Restock Aisles | Space: Ring Up Checkout | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, p) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetRevenue = (p && p.targetScore) || (500 + (this.currentLevel - 1) * 140); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.checkoutQueue = 2; this.cd = 70;
    this.aisles = [{ id: 1, x: 220, y: 180, stock: 80 }, { id: 2, x: 480, y: 180, stock: 60 }, { id: 3, x: 740, y: 180, stock: 90 }];
  }
  restock(i) { if (this.aisles[i]) { this.aisles[i].stock = 100; if (this.sound) this.sound.click(); } }
  ringUp() {
    if (this.checkoutQueue <= 0) return;
    this.checkoutQueue--; this.score += 125; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.coin();
    if (this.score >= this.targetRevenue) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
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
    this.aisles.forEach((a, i) => { if (Math.hypot(mx - a.x, my - a.y) < 70) this.restock(i); });
    if (my > 340) this.ringUp();
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code === 'Digit1') this.restock(0);
    else if (e.code === 'Digit2') this.restock(1);
    else if (e.code === 'Digit3') this.restock(2);
    else if (e.code === 'Space') { e.preventDefault(); this.ringUp(); }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    for (const a of this.aisles) a.stock = Math.max(0, a.stock - (0.04 + this.currentLevel * 0.002));
    this.cd--;
    if (this.cd <= 0) {
      this.cd = Math.max(45, 110 - this.currentLevel * 2);
      if (this.aisles.some(a => a.stock > 10)) this.checkoutQueue = Math.min(8, this.checkoutQueue + 1);
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, w, h);
    for (const a of this.aisles) {
      ctx.fillStyle = a.stock > 30 ? '#0f766e' : '#b91c1c'; ctx.fillRect(a.x - 65, a.y - 45, 130, 90);
      ctx.fillStyle = '#fff'; ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText(`AISLE ${a.id}: ${Math.floor(a.stock)}%`, a.x - 45, a.y + 5);
    }
    ctx.fillStyle = '#334155'; ctx.fillRect(160, 350, w - 320, 90);
    ctx.fillStyle = '#fde047'; ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.fillText(`CHECKOUT QUEUE: ${this.checkoutQueue} SHOPPERS [PRESS SPACE]`, 260, 400);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: SUPERMARKET EMPIRE`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#38bdf8';
    ctx.fillText(`REVENUE: $${this.score} / $${this.targetRevenue}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
