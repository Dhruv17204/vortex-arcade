// 309 — Zoo Life Manager: Wildlife Habitats, Feeding & Visitor Park Sim (30 Stages)
export class ZooLifeManager {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.targetRevenue = 500; this.habitats = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleMouseDown = this.handleMouseDown.bind(this);
  }
  getControls() { return 'Click Habitat / 1-3: Feed Animals & Welcome Visitors | Space: Feed All | P: Pause | R: Restart'; }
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
    this.habitats = [
      { name: 'SAVANNA', x: 220, y: 240, food: 70, color: '#d97706' },
      { name: 'ARCTIC', x: 480, y: 240, food: 55, color: '#0284c7' },
      { name: 'JUNGLE', x: 740, y: 240, food: 80, color: '#15803d' }
    ];
  }
  feedHabitat(i) {
    const hb = this.habitats[i]; if (!hb) return;
    hb.food = 100; this.score += 130; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.coin();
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
    this.habitats.forEach((h, i) => { if (Math.hypot(mx - h.x, my - h.y) < 75) this.feedHabitat(i); });
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code === 'Digit1') this.feedHabitat(0);
    else if (e.code === 'Digit2') this.feedHabitat(1);
    else if (e.code === 'Digit3') this.feedHabitat(2);
    else if (e.code === 'Space') { e.preventDefault(); this.feedHabitat(Math.floor(Math.random() * 3)); }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    for (const hb of this.habitats) hb.food = Math.max(0, hb.food - (0.04 + this.currentLevel * 0.002));
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#14532d'; ctx.fillRect(0, 0, w, h);
    for (const hb of this.habitats) {
      ctx.fillStyle = hb.color; ctx.fillRect(hb.x - 68, hb.y - 52, 136, 104);
      ctx.fillStyle = '#fff'; ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText(hb.name, hb.x - 32, hb.y - 12);
      ctx.fillText(`CARE: ${Math.floor(hb.food)}%`, hb.x - 35, hb.y + 16);
    }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: ZOO LIFE MANAGER`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#fde047';
    ctx.fillText(`PARK REVENUE: $${this.score} / $${this.targetRevenue}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
