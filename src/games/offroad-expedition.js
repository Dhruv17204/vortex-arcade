// 015 — Offroad Expedition: 4x4 Trail & Mud Checkpoint Racing (30 Stages)
export class OffroadExpedition {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.distance = 0; this.targetDistance = 1800; this.keys = {};
    this.rig = { x: 480, y: 420, speed: 7 }; this.boulders = []; this.flags = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'W/S: Throttle/Brake | A/D: Steer 4x4 | Space: Diff-Lock Boost | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, p) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetDistance = (p && p.targetDistance) || (1800 + (this.currentLevel - 1) * 140); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.distance = 0; this.score = 0; this.rig = { x: 480, y: 420, speed: 7.5 };
    this.boulders = Array.from({ length: 4 }, (_, i) => ({ x: 260 + i * 130, y: -120 - i * 160 }));
    this.flags = Array.from({ length: 2 }, (_, i) => ({ x: 340 + i * 240, y: -260 - i * 300 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) { this.keys[e.code] = true; if (!this.running) return; if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart(); }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const r = this.rig;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) r.x = Math.max(230, r.x - 5.2);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) r.x = Math.min(730, r.x + 5.2);
    r.speed = this.keys['Space'] ? 12.5 : (this.keys['KeyW'] ? 10.5 : 7.5 + this.currentLevel * 0.1);
    for (const f of this.flags) {
      f.y += r.speed * 1.2; if (f.y > 570) { f.y = -150; f.x = 260 + Math.random() * 440; }
      if (Math.hypot(r.x - f.x, r.y - f.y) < 34) { this.score += 120; f.y = -200; if (this.sound) this.sound.coin(); }
    }
    for (const b of this.boulders) {
      b.y += r.speed * 1.2; if (b.y > 570) { b.y = -110; b.x = 250 + Math.random() * 460; this.score += 65; }
      if (Math.hypot(r.x - b.x, r.y - b.y) < 32) { r.speed = 4; b.y = -140; if (this.sound) this.sound.impact(); }
    }
    this.distance += r.speed * 0.7; this.score += Math.floor(r.speed * 0.45);
    if (this.onScore) this.onScore(this.score);
    if (this.distance >= this.targetDistance) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#3f2e18'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#78350f'; ctx.fillRect(210, 0, 540, h);
    ctx.fillStyle = '#22c55e'; for (const f of this.flags) { ctx.beginPath(); ctx.arc(f.x, f.y, 12, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#94a3b8'; for (const b of this.boulders) { ctx.beginPath(); ctx.arc(b.x, b.y, 17, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#f97316'; ctx.fillRect(this.rig.x - 16, this.rig.y - 24, 32, 48);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: OFFROAD EXPEDITION`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`DIST: ${Math.floor(this.distance)}/${this.targetDistance}M  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
