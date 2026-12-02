// 061 — Ironwood Rangers: Forest Outpost Bow Combat (30 Stages)
export class IronwoodRangers {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.ranger = { x: 160, y: 270, hp: 100 }; this.arrows = []; this.beasts = []; this.cleared = 0; this.target = 10;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Patrol Woods | Space: Loose Arrow | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.cleared = 0; this.target = 8 + this.currentLevel * 2;
    this.ranger = { x: 140, y: 270, hp: 100 }; this.arrows = [];
    this.beasts = Array.from({ length: 4 + Math.floor(this.currentLevel / 4) }, (_, i) => ({ x: 920 + i * 90, y: 90 + Math.random() * 380, sp: 1.5 + this.currentLevel * 0.08 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true; if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Space' && !this.paused) { this.arrows.push({ x: this.ranger.x + 18, y: this.ranger.y, vx: 12 }); if (this.sound) this.sound.shoot(); }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const r = this.ranger;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) r.y = Math.max(70, r.y - 5);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) r.y = Math.min(500, r.y + 5);
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) r.x = Math.max(50, r.x - 4.5);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) r.x = Math.min(480, r.x + 4.5);
    this.arrows = this.arrows.filter(a => a.x < 970);
    for (const a of this.arrows) a.x += a.vx;
    for (const b of this.beasts) {
      b.x -= b.sp;
      if (b.x < 30 || Math.hypot(b.x - r.x, b.y - r.y) < 24) { r.hp -= 15; b.x = 940; b.y = 80 + Math.random() * 400; if (this.sound) this.sound.hit(); }
      for (let j = this.arrows.length - 1; j >= 0; j--) {
        if (Math.hypot(this.arrows[j].x - b.x, this.arrows[j].y - b.y) < 22) {
          this.arrows.splice(j, 1); b.x = 950; b.y = 80 + Math.random() * 400; this.cleared++; this.score += 120;
          if (this.sound) this.sound.impact(); break;
        }
      }
    }
    if (this.onScore) this.onScore(this.score);
    if (r.hp <= 0) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); }
    else if (this.cleared >= this.target) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#052e16'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.arc(this.ranger.x, this.ranger.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fde047'; for (const a of this.arrows) ctx.fillRect(a.x - 8, a.y - 2, 16, 4);
    ctx.fillStyle = '#a855f7'; for (const b of this.beasts) { ctx.beginPath(); ctx.arc(b.x, b.y, 14, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: IRONWOOD RANGERS`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`HP: ${this.ranger.hp}%  |  BEASTS CLEARED: ${this.cleared}/${this.target}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
