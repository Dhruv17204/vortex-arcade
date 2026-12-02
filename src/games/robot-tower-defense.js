// 360 — Robot Tower Defense: Automated Defense Units vs Hostile Machines (30 Stages)
export class RobotTowerDefense {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.energy = 150; this.coreHp = 100; this.bots = []; this.hostiles = []; this.lasers = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleMouseDown = this.handleMouseDown.bind(this);
  }
  getControls() { return 'Click / 1: Deploy Laser Bot (50e) | Space: EMP Pulse | P: Pause | R: Restart'; }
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
    this.energy = 150; this.coreHp = 100; this.bots = [{ x: 200, y: h / 2, cd: 0 }]; this.lasers = [];
    this.hostiles = Array.from({ length: 6 + Math.floor(this.currentLevel / 3) }, (_, i) => ({
      x: w + i * 75, y: 100 + ((i * 90) % (h - 200)), hp: 40 + this.currentLevel * 4, sp: 1.1 + this.currentLevel * 0.03
    }));
  }
  deployBot() { if (this.energy < 50) return; this.energy -= 50; this.bots.push({ x: 180 + Math.random() * 120, y: 100 + Math.random() * 340, cd: 0 }); if (this.sound) this.sound.click(); }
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
  handleMouseDown() { if (this.running && !this.paused) this.deployBot(); }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (e.code === 'Digit1') this.deployBot();
    else if (e.code === 'Space' && !this.paused) {
      e.preventDefault(); if (this.sound) this.sound.laser();
      for (const b of this.bots) this.lasers.push({ x: b.x, y: b.y, vx: 10, vy: 0 });
    }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.score = 0; this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const w = this.canvas.width;
    for (const b of this.bots) {
      if (b.cd > 0) b.cd--; else if (this.hostiles[0]) { b.cd = 35; const a = Math.atan2(this.hostiles[0].y - b.y, this.hostiles[0].x - b.x); this.lasers.push({ x: b.x, y: b.y, vx: Math.cos(a) * 10, vy: Math.sin(a) * 10 }); }
    }
    for (let i = this.lasers.length - 1; i >= 0; i--) {
      const l = this.lasers[i]; l.x += l.vx; l.y += l.vy;
      if (l.x > w) { this.lasers.splice(i, 1); continue; }
      for (let j = this.hostiles.length - 1; j >= 0; j--) {
        if (Math.hypot(l.x - this.hostiles[j].x, l.y - this.hostiles[j].y) < 18) {
          this.hostiles[j].hp -= 25; this.lasers.splice(i, 1);
          if (this.hostiles[j].hp <= 0) { this.hostiles.splice(j, 1); this.score += 90; this.energy += 20; if (this.onScore) this.onScore(this.score); }
          break;
        }
      }
    }
    for (let i = this.hostiles.length - 1; i >= 0; i--) {
      this.hostiles[i].x -= this.hostiles[i].sp;
      if (this.hostiles[i].x < 100) { this.coreHp -= 20; this.hostiles.splice(i, 1); if (this.sound) this.sound.impact(); if (this.coreHp <= 0) { this.running = false; if (this.onGameOver) this.onGameOver(this.score); return; } }
    }
    if (this.hostiles.length === 0) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(70, 60, 26, h - 120);
    ctx.fillStyle = '#22c55e'; for (const b of this.bots) { ctx.beginPath(); ctx.arc(b.x, b.y, 13, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ef4444'; for (const hs of this.hostiles) ctx.fillRect(hs.x - 12, hs.y - 12, 24, 24);
    ctx.fillStyle = '#fde047'; for (const l of this.lasers) ctx.fillRect(l.x - 4, l.y - 2, 8, 4);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: ROBOT TOWER DEFENSE`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`CORE: ${this.coreHp}%  |  ENERGY: ${this.energy}  |  WAVES: ${this.hostiles.length}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
