// 305 — Farmstead Valley: Crop Growing, Watering & Harvest Valley Sim (30 Stages)
export class FarmsteadValley {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.targetRevenue = 450; this.plots = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleMouseDown = this.handleMouseDown.bind(this);
  }
  getControls() { return 'Click Plot / 1-6: Plant, Water & Harvest Crops | Space: Harvest All Ready | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, prof) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetRevenue = (prof && prof.targetScore) || (450 + (this.currentLevel - 1) * 120); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0;
    this.plots = Array.from({ length: 6 }, (_, i) => ({
      x: 220 + (i % 3) * 200, y: 180 + Math.floor(i / 3) * 160,
      state: 'empty', growth: 0
    }));
  }
  interactPlot(i) {
    const pl = this.plots[i];
    if (!pl) return;
    if (pl.state === 'empty') { pl.state = 'growing'; pl.growth = 0; if (this.sound) this.sound.click(); }
    else if (pl.state === 'ready') {
      pl.state = 'empty'; pl.growth = 0; this.score += 120;
      if (this.onScore) this.onScore(this.score);
      if (this.sound) this.sound.coin();
      if (this.score >= this.targetRevenue) {
        this.running = false; if (this.sound) this.sound.levelUp();
        if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel);
      }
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
    this.plots.forEach((p, i) => { if (Math.hypot(mx - p.x, my - p.y) < 60) this.interactPlot(i); });
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code.startsWith('Digit')) { const idx = Number(e.code.slice(5)) - 1; if (idx >= 0 && idx < 6) this.interactPlot(idx); }
    else if (e.code === 'Space') { e.preventDefault(); this.plots.forEach((p, i) => { if (p.state === 'ready' || p.state === 'empty') this.interactPlot(i); }); }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    for (const pl of this.plots) {
      if (pl.state === 'growing') { pl.growth += 1.2; if (pl.growth >= 100) pl.state = 'ready'; }
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#365314'; ctx.fillRect(0, 0, w, h);
    for (const pl of this.plots) {
      ctx.fillStyle = pl.state === 'empty' ? '#78350f' : (pl.state === 'growing' ? '#4d7c0f' : '#eab308');
      ctx.fillRect(pl.x - 55, pl.y - 45, 110, 90);
      ctx.fillStyle = '#fff'; ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText(pl.state === 'ready' ? 'HARVEST!' : (pl.state === 'growing' ? `${Math.floor(pl.growth)}%` : 'PLANT'), pl.x - 32, pl.y + 5);
    }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel}/30: FARMSTEAD VALLEY`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#fde047';
    ctx.fillText(`VALLEY GOLD: $${this.score} / $${this.targetRevenue}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
