// 359 — Desert Kingdom Wars: Oasis Outpost & Caravan Defense (30 Stages)
export class DesertKingdomWars {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.gold = 140; this.oasisHp = 100; this.guards = []; this.raiders = []; this.arrows = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleMouseDown = this.handleMouseDown.bind(this);
  }
  getControls() { return 'Click / 1: Deploy Oasis Guard (50g) | Space: Volley | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    const w = this.canvas ? this.canvas.width : 960, h = this.canvas ? this.canvas.height : 540;
    this.gold = 140; this.oasisHp = 100; this.guards = [{ x: 180, y: h / 2, cd: 0 }]; this.arrows = [];
    this.raiders = Array.from({ length: 5 + Math.floor(this.currentLevel / 3) }, (_, i) => ({
      x: w + i * 75, y: 110 + ((i * 90) % (h - 220)), hp: 35 + this.currentLevel * 4, sp: 1.1 + this.currentLevel * 0.03
    }));
  }
  addGuard() { if (this.gold < 50) return; this.gold -= 50; this.guards.push({ x: 180 + Math.random() * 80, y: 110 + Math.random() * 320, cd: 0 }); if (this.sound) this.sound.click(); }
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
  handleMouseDown() { if (this.running && !this.paused) this.addGuard(); }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (e.code === 'Digit1') this.addGuard();
    else if (e.code === 'Space' && !this.paused) { e.preventDefault(); for (const g of this.guards) this.arrows.push({ x: g.x, y: g.y, vx: 9, vy: 0 }); if (this.sound) this.sound.shoot(); }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.score = 0; this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const w = this.canvas.width;
    for (const g of this.guards) {
      if (g.cd > 0) g.cd--; else if (this.raiders[0]) { g.cd = 40; const a = Math.atan2(this.raiders[0].y - g.y, this.raiders[0].x - g.x); this.arrows.push({ x: g.x, y: g.y, vx: Math.cos(a) * 9, vy: Math.sin(a) * 9 }); }
    }
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const a = this.arrows[i]; a.x += a.vx; a.y += a.vy;
      if (a.x > w) { this.arrows.splice(i, 1); continue; }
      for (let j = this.raiders.length - 1; j >= 0; j--) {
        if (Math.hypot(a.x - this.raiders[j].x, a.y - this.raiders[j].y) < 18) {
          this.raiders[j].hp -= 25; this.arrows.splice(i, 1);
          if (this.raiders[j].hp <= 0) { this.raiders.splice(j, 1); this.score += 90; this.gold += 20; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.coin(); }
          break;
        }
      }
    }
    for (let i = this.raiders.length - 1; i >= 0; i--) {
      this.raiders[i].x -= this.raiders[i].sp;
      if (this.raiders[i].x < 110) { this.oasisHp -= 20; this.raiders.splice(i, 1); if (this.sound) this.sound.impact(); if (this.oasisHp <= 0) { this.running = false; if (this.onGameOver) this.onGameOver(this.score); return; } }
    }
    if (this.raiders.length === 0) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#92400e'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0ea5e9'; ctx.beginPath(); ctx.arc(90, h / 2, 48, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc'; for (const g of this.guards) { ctx.beginPath(); ctx.arc(g.x, g.y, 12, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ef4444'; for (const r of this.raiders) ctx.fillRect(r.x - 12, r.y - 12, 24, 24);
    ctx.fillStyle = '#fde047'; for (const a of this.arrows) ctx.fillRect(a.x - 3, a.y - 2, 7, 4);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: DESERT KINGDOM WARS`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`OASIS HP: ${this.oasisHp}%  |  GOLD: ${this.gold}  |  RAIDERS: ${this.raiders.length}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
