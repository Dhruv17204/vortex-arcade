// 316 — Wildlife Sanctuary: Savanna Reserve & Ranger Care (30 Stages)
export class WildlifeSanctuary {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.funds = 260; this.targetScore = 1000;
    this.reserves = []; this.animals = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleClick = this.handleClick.bind(this);
  }
  getControls() { return 'Click / 1: Build Reserve (100$) | Space: Ranger Patrol | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.funds = 260; this.targetScore = 900 + this.currentLevel * 180;
    this.reserves = [{ x: 240, y: 240 }, { x: 480, y: 240 }];
    this.animals = Array.from({ length: 5 }, (_, i) => ({ x: 160 + i * 140, y: 380, vx: (i % 2 ? 1 : -1) * 1.4 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.canvas?.addEventListener('click', this.handleClick); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.canvas?.removeEventListener('click', this.handleClick); this.listenersAttached = false; }
  addReserve(x, y) {
    if (this.funds < 100) return;
    this.funds -= 100; this.reserves.push({ x, y });
    this.animals.push({ x, y: y + 60, vx: 1.5 });
    if (this.sound) this.sound.coin();
  }
  handleClick(e) {
    if (!this.running || this.paused) return;
    const r = this.canvas.getBoundingClientRect();
    this.addReserve(((e.clientX - r.left) / r.width) * 960, ((e.clientY - r.top) / r.height) * 540);
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Digit1') this.addReserve(220 + (this.reserves.length * 130) % 520, 220);
    else if (e.code === 'Space' && !this.paused) { this.score += 65; this.funds += 25; if (this.sound) this.sound.hit(); }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    for (const a of this.animals) { a.x += a.vx; if (a.x < 60 || a.x > 900) a.vx *= -1; }
    this.funds += this.reserves.length * 0.2; this.score += Math.floor(this.reserves.length * 0.9);
    if (this.onScore) this.onScore(this.score);
    if (this.score >= this.targetScore) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#365314'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#15803d'; for (const r of this.reserves) { ctx.beginPath(); ctx.arc(r.x, r.y, 44, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fde047'; for (const a of this.animals) { ctx.beginPath(); ctx.arc(a.x, a.y, 8, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: WILDLIFE SANCTUARY`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`FUNDS: $${Math.floor(this.funds)}  |  RESERVES: ${this.reserves.length}  |  CARE: ${this.score}/${this.targetScore}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
