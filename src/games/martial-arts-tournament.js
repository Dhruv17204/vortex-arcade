// 163 — Martial Arts Tournament: Dojo Strike & Counter Duel (30 Stages)
export class MartialArtsTournament {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.player = { x: 350, y: 290, hp: 100, kick: 0 }; this.rival = { x: 610, y: 290, hp: 90 };
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'A/D: Footwork | Space: Flying Kick | S: Block | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.player = { x: 350, y: 290, hp: 100, kick: 0 };
    this.rival = { x: 610, y: 290, hp: 85 + this.currentLevel * 8 };
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true; if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Space' && !this.paused) {
      this.player.kick = 10; if (this.sound) this.sound.hit();
      if (Math.abs(this.player.x - this.rival.x) < 115) { this.rival.hp -= 20; this.score += 140; if (this.sound) this.sound.impact(); }
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const p = this.player, r = this.rival;
    if (p.kick > 0) p.kick--;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) p.x = Math.max(140, p.x - 4.8);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) p.x = Math.min(r.x - 42, p.x + 4.8);
    r.x += Math.sign(p.x + 68 - r.x) * (1.8 + this.currentLevel * 0.05);
    if (Math.abs(p.x - r.x) < 92 && Math.random() < 0.03) { if (!this.keys['KeyS']) p.hp -= 10; if (this.sound) this.sound.hit(); }
    if (this.onScore) this.onScore(this.score);
    if (p.hp <= 0) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); }
    else if (r.hp <= 0) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#451a03'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#78350f'; ctx.fillRect(100, 340, 760, 80);
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.player.x, this.player.y, 22, 0, Math.PI * 2); ctx.fill();
    if (this.player.kick > 0) { ctx.fillStyle = '#fef08a'; ctx.fillRect(this.player.x + 20, this.player.y - 6, 36, 12); }
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(this.rival.x, this.rival.y, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`ROUND ${this.currentLevel}/30: MARTIAL ARTS TOURNAMENT`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`YOU: ${this.player.hp}%  |  RIVAL: ${Math.max(0, Math.floor(this.rival.hp))} HP`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
