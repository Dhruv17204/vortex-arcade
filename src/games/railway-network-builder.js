// 312 — Railway Network Builder: Station Links & Express Dispatch (30 Stages)
export class RailwayNetworkBuilder {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.budget = 300; this.targetScore = 1000;
    this.stations = []; this.trains = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleClick = this.handleClick.bind(this);
  }
  getControls() { return 'Click / 1: Add Station (100$) | Space: Dispatch Express | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.budget = 300; this.targetScore = 900 + this.currentLevel * 180;
    this.stations = [{ x: 160, y: 270 }, { x: 780, y: 270 }];
    this.trains = [{ t: 0, sp: 0.008 }];
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.canvas?.addEventListener('click', this.handleClick); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.canvas?.removeEventListener('click', this.handleClick); this.listenersAttached = false; }
  addStation(x, y) {
    if (this.budget < 100) return;
    this.budget -= 100; this.stations.push({ x, y });
    this.trains.push({ t: 0, sp: 0.008 + Math.random() * 0.005 });
    if (this.sound) this.sound.coin();
  }
  handleClick(e) {
    if (!this.running || this.paused) return;
    const r = this.canvas.getBoundingClientRect();
    this.addStation(((e.clientX - r.left) / r.width) * 960, ((e.clientY - r.top) / r.height) * 540);
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Digit1') this.addStation(240 + (this.stations.length * 110) % 540, 150 + (this.stations.length % 2) * 200);
    else if (e.code === 'Space' && !this.paused) { this.score += 60; this.budget += 20; if (this.sound) this.sound.hit(); }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    for (const tr of this.trains) {
      tr.t += tr.sp;
      if (tr.t >= 1) { tr.t = 0; this.score += 120; this.budget += 35; if (this.sound) this.sound.coin(); }
    }
    if (this.onScore) this.onScore(this.score);
    if (this.score >= this.targetScore) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f291e'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4;
    for (let i = 0; i < this.stations.length - 1; i++) {
      ctx.beginPath(); ctx.moveTo(this.stations[i].x, this.stations[i].y); ctx.lineTo(this.stations[i + 1].x, this.stations[i + 1].y); ctx.stroke();
    }
    for (const s of this.stations) { ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(s.x, s.y, 14, 0, Math.PI * 2); ctx.fill(); }
    for (const tr of this.trains) {
      const a = this.stations[0], b = this.stations[this.stations.length - 1];
      const x = a.x + (b.x - a.x) * tr.t, y = a.y + (b.y - a.y) * tr.t;
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(x - 12, y - 8, 24, 16);
    }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: RAILWAY NETWORK BUILDER`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`BUDGET: $${this.budget}  |  STATIONS: ${this.stations.length}  |  REVENUE: ${this.score}/${this.targetScore}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
