// 307 — Space Colony Architect: Habitat Domes, Solar & Hydroponics Sim (30 Stages)
export class SpaceColonyArchitect {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.targetPop = 60; this.credits = 200; this.power = 20; this.o2 = 20; this.tool = 'dome';
    this.plots = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleMouseDown = this.handleMouseDown.bind(this);
  }
  getControls() { return '1: Habitat Dome 2: Solar Array 3: Hydroponics | Click Plot: Build | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetPop = 40 + this.currentLevel * 8; this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.credits = 220; this.power = 15; this.o2 = 15;
    this.plots = Array.from({ length: 8 }, (_, i) => ({ x: 180 + (i % 4) * 190, y: 180 + Math.floor(i / 4) * 160, kind: null }));
  }
  buildPlot(i) {
    const pl = this.plots[i]; if (!pl || pl.kind) return;
    const cost = this.tool === 'dome' ? 60 : 45;
    if (this.credits < cost) return;
    this.credits -= cost; pl.kind = this.tool;
    if (this.tool === 'dome') { this.score += 15; if (this.onScore) this.onScore(this.score); }
    else if (this.tool === 'solar') this.power += 25;
    else this.o2 += 25;
    if (this.sound) this.sound.click();
    if (this.score >= this.targetPop && this.power >= 20 && this.o2 >= 20) {
      this.running = false; if (this.sound) this.sound.levelUp();
      if (this.onStageComplete) this.onStageComplete(this.score * 10, 3, this.currentLevel);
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
    this.plots.forEach((p, i) => { if (Math.hypot(mx - p.x, my - p.y) < 58) this.buildPlot(i); });
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (e.code === 'Digit1') this.tool = 'dome';
    else if (e.code === 'Digit2') this.tool = 'solar';
    else if (e.code === 'Digit3') this.tool = 'hydro';
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() { if (!this.running || this.paused) return; this.credits = Math.min(500, this.credits + 0.15); }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#451a03'; ctx.fillRect(0, 0, w, h);
    for (const p of this.plots) {
      ctx.fillStyle = p.kind === 'dome' ? '#38bdf8' : (p.kind === 'solar' ? '#fbbf24' : (p.kind === 'hydro' ? '#22c55e' : '#78350f'));
      ctx.beginPath(); ctx.arc(p.x, p.y, 44, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: SPACE COLONY ARCHITECT`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#fde047';
    ctx.fillText(`POP: ${this.score}/${this.targetPop}  |  POWER: ${this.power}  |  O2: ${this.o2}  |  CREDITS: ${Math.floor(this.credits)}  |  TOOL: ${this.tool.toUpperCase()}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
