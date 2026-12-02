// 415 — Racing Drone Rivals: Neon Gate FPV Drone Duel (30 Stages)
export class RacingDroneRivals {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.gates = 0; this.targetGates = 8; this.keys = {};
    this.drone = { x: 480, y: 270 }; this.gate = { x: 700, y: 200 };
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Fly Drone | Space: Turbo Thrust | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.gates = 0; this.targetGates = 6 + Math.floor(this.currentLevel * 0.4);
    this.drone = { x: 200, y: 270 }; this.gate = { x: 700, y: 200 };
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) { this.keys[e.code] = true; if (!this.running) return; if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart(); }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const d = this.drone, sp = this.keys['Space'] ? 7.5 : 5.2;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) d.x = Math.max(40, d.x - sp);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) d.x = Math.min(920, d.x + sp);
    if (this.keys['KeyW'] || this.keys['ArrowUp']) d.y = Math.max(70, d.y - sp);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) d.y = Math.min(500, d.y + sp);
    if (Math.hypot(d.x - this.gate.x, d.y - this.gate.y) < 34) {
      this.gates++; this.score += 180;
      this.gate = { x: 120 + Math.random() * 720, y: 100 + Math.random() * 340 };
      if (this.sound) this.sound.coin();
    }
    if (this.onScore) this.onScore(this.score);
    if (this.gates >= this.targetGates) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#34d399'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(this.gate.x, this.gate.y, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.drone.x, this.drone.y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: RACING DRONE RIVALS`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`GATES: ${this.gates}/${this.targetGates}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
