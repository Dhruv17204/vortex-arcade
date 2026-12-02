// 414 — Survival Island Crew: Campfire & Resource Co-op (30 Stages)
export class SurvivalIslandCrew {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.fire = 100; this.gathered = 0; this.target = 6; this.keys = {};
    this.crew = { x: 480, y: 270 }; this.logs = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Gather Timber | Space: Stoke Campfire | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.fire = 100; this.gathered = 0; this.target = 5 + Math.floor(this.currentLevel * 0.4);
    this.crew = { x: 480, y: 270 };
    this.logs = Array.from({ length: this.target }, () => ({ x: 90 + Math.random() * 780, y: 95 + Math.random() * 380, taken: false }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true; if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Space' && !this.paused) { this.fire = Math.min(100, this.fire + 12); if (this.sound) this.sound.hit(); }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const c = this.crew;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) c.x = Math.max(40, c.x - 5);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) c.x = Math.min(920, c.x + 5);
    if (this.keys['KeyW'] || this.keys['ArrowUp']) c.y = Math.max(70, c.y - 5);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) c.y = Math.min(500, c.y + 5);
    this.fire -= 0.04 + this.currentLevel * 0.002;
    for (const l of this.logs) {
      if (!l.taken && Math.hypot(c.x - l.x, c.y - l.y) < 28) { l.taken = true; this.gathered++; this.fire = Math.min(100, this.fire + 18); this.score += 200; if (this.sound) this.sound.coin(); }
    }
    if (this.onScore) this.onScore(this.score);
    if (this.fire <= 0) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); }
    else if (this.gathered >= this.target) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#064e3b'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.arc(480, 270, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b45309'; for (const l of this.logs) if (!l.taken) ctx.fillRect(l.x - 14, l.y - 6, 28, 12);
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.crew.x, this.crew.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: SURVIVAL ISLAND CREW`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`FIRE: ${Math.max(0, Math.floor(this.fire))}%  |  LOGS: ${this.gathered}/${this.target}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
