// 358 — Castle Siege Architect: Medieval Castle Walls & Volley Defense (30 Stages)
export class CastleSiegeArchitect {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.gold = 150; this.castleHp = 100; this.archers = []; this.siegers = []; this.arrows = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleMouseDown = this.handleMouseDown.bind(this);
  }
  getControls() { return 'Click Rampart / 1: Deploy Archer (50g) | Space: Arrow Volley | P: Pause | R: Restart'; }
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
    this.gold = 150; this.castleHp = 100; this.archers = [{ x: 140, y: h / 2, cd: 0 }]; this.arrows = [];
    this.siegers = Array.from({ length: 6 + Math.floor(this.currentLevel / 2) }, (_, i) => ({
      x: w + i * 70, y: 100 + ((i * 95) % (h - 200)), hp: 40 + this.currentLevel * 4, sp: 1.0 + this.currentLevel * 0.03
    }));
  }
  addArcher() { if (this.gold < 50) return; this.gold -= 50; this.archers.push({ x: 140, y: 100 + Math.random() * 320, cd: 0 }); if (this.sound) this.sound.click(); }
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
  handleMouseDown() { if (this.running && !this.paused) this.addArcher(); }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (e.code === 'Digit1') this.addArcher();
    else if (e.code === 'Space' && !this.paused) {
      e.preventDefault(); if (this.sound) this.sound.shoot();
      for (const a of this.archers) this.arrows.push({ x: a.x, y: a.y, vx: 9.5, vy: 0 });
    }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.score = 0; this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const w = this.canvas.width;
    for (const a of this.archers) {
      if (a.cd > 0) a.cd--;
      else if (this.siegers[0]) { a.cd = 45; const ang = Math.atan2(this.siegers[0].y - a.y, this.siegers[0].x - a.x); this.arrows.push({ x: a.x, y: a.y, vx: Math.cos(ang) * 9, vy: Math.sin(ang) * 9 }); }
    }
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const ar = this.arrows[i]; ar.x += ar.vx; ar.y += ar.vy;
      if (ar.x > w) { this.arrows.splice(i, 1); continue; }
      for (let j = this.siegers.length - 1; j >= 0; j--) {
        if (Math.hypot(ar.x - this.siegers[j].x, ar.y - this.siegers[j].y) < 18) {
          this.siegers[j].hp -= 25; this.arrows.splice(i, 1);
          if (this.siegers[j].hp <= 0) { this.siegers.splice(j, 1); this.score += 80; this.gold += 15; if (this.onScore) this.onScore(this.score); }
          break;
        }
      }
    }
    for (let i = this.siegers.length - 1; i >= 0; i--) {
      this.siegers[i].x -= this.siegers[i].sp;
      if (this.siegers[i].x < 120) {
        this.castleHp -= 18; this.siegers.splice(i, 1); if (this.sound) this.sound.impact();
        if (this.castleHp <= 0) { this.running = false; if (this.onGameOver) this.onGameOver(this.score); return; }
      }
    }
    if (this.siegers.length === 0) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#64748b'; ctx.fillRect(80, 60, 40, h - 120);
    ctx.fillStyle = '#38bdf8'; for (const a of this.archers) { ctx.beginPath(); ctx.arc(a.x, a.y, 12, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ef4444'; for (const s of this.siegers) ctx.fillRect(s.x - 12, s.y - 12, 24, 24);
    ctx.fillStyle = '#fde047'; for (const ar of this.arrows) ctx.fillRect(ar.x - 4, ar.y - 2, 8, 4);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: CASTLE SIEGE ARCHITECT`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`CASTLE: ${this.castleHp}%  |  GOLD: ${this.gold}  |  SIEGERS: ${this.siegers.length}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
