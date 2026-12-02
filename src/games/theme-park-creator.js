// 310 — Theme Park Creator: Rides, Stalls & Guest Happiness Tycoon (30 Stages)
export class ThemeParkCreator {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.cash = 300; this.targetScore = 1000; this.attractions = []; this.guests = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleClick = this.handleClick.bind(this);
  }
  getControls() { return 'Click / 1-2: Build Coaster (120$) or Ferris Wheel (150$) | Space: Boost Parade | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.cash = 300 + this.currentLevel * 20; this.targetScore = 900 + this.currentLevel * 200;
    this.attractions = [{ x: 260, y: 260, type: 'ferris', r: 38 }];
    this.guests = Array.from({ length: 12 }, (_, i) => ({ x: 140 + i * 55, y: 420 + (i % 2) * 20, vx: (Math.random() - 0.5) * 1.8 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.canvas?.addEventListener('click', this.handleClick); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.canvas?.removeEventListener('click', this.handleClick); this.listenersAttached = false; }
  build(x, y, type) {
    const cost = type === 'ferris' ? 150 : 120;
    if (this.cash < cost) return;
    this.cash -= cost; this.attractions.push({ x, y, type, r: type === 'ferris' ? 38 : 30 });
    this.guests.push({ x, y: y + 50, vx: 1.4 });
    if (this.sound) this.sound.coin();
  }
  handleClick(e) {
    if (!this.running || this.paused) return;
    const r = this.canvas.getBoundingClientRect();
    this.build(((e.clientX - r.left) / r.width) * 960, ((e.clientY - r.top) / r.height) * 540, this.attractions.length % 2 ? 'coaster' : 'ferris');
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause();
    else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Digit1') this.build(180 + (this.attractions.length * 140) % 640, 220 + (this.attractions.length % 2) * 90, 'coaster');
    else if (e.code === 'Digit2') this.build(180 + (this.attractions.length * 140) % 640, 220 + (this.attractions.length % 2) * 90, 'ferris');
    else if (e.code === 'Space') { this.score += 35; this.cash += 15; if (this.sound) this.sound.hit(); }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    for (const g of this.guests) { g.x += g.vx; if (g.x < 60 || g.x > 900) g.vx *= -1; }
    this.cash += this.attractions.length * 0.25;
    this.score += Math.floor(this.attractions.length * 0.8 + this.guests.length * 0.15);
    if (this.onScore) this.onScore(this.score);
    if (this.score >= this.targetScore) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#064e3b'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#475569'; ctx.fillRect(40, 390, w - 80, 65);
    for (const a of this.attractions) {
      ctx.strokeStyle = a.type === 'ferris' ? '#f472b6' : '#38bdf8'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(a.x, a.y, 7, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fde047'; for (const g of this.guests) { ctx.beginPath(); ctx.arc(g.x, g.y, 6, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: THEME PARK CREATOR`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`CASH: $${Math.floor(this.cash)}  |  RIDES: ${this.attractions.length}  |  FUN: ${this.score}/${this.targetScore}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
