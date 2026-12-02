// 007 — Drift District: Japanese Street Drift & Clipping Zone Arena (30 Stages)
export class DriftDistrict {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.targetScore = 600; this.keys = {};
    this.car = { x: 240, y: 270, angle: 0, speed: 0, vx: 0, vy: 0 }; this.zones = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Drive | Space: Handbrake Drift through Zones | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, p) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetScore = (p && p.targetScore) || (600 + (this.currentLevel - 1) * 140); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.car = { x: 240, y: 270, angle: 0, speed: 0, vx: 0, vy: 0 };
    this.zones = [{ x: 480, y: 140, r: 42 }, { x: 760, y: 270, r: 42 }, { x: 480, y: 400, r: 42 }];
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) { this.keys[e.code] = true; if (!this.running) return; if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart(); }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const c = this.car, w = this.canvas.width, h = this.canvas.height;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) c.speed = Math.min(6.5, c.speed + 0.2);
    else if (this.keys['KeyS'] || this.keys['ArrowDown']) c.speed = Math.max(-2, c.speed - 0.25);
    else c.speed *= 0.96;
    const steer = ((this.keys['KeyD'] || this.keys['ArrowRight']) ? 1 : 0) - ((this.keys['KeyA'] || this.keys['ArrowLeft']) ? 1 : 0);
    const drifting = Boolean(this.keys['Space']);
    c.angle += steer * (drifting ? 0.08 : 0.05);
    c.vx = c.vx * (drifting ? 0.92 : 0.78) + Math.cos(c.angle) * c.speed * (drifting ? 0.14 : 0.3);
    c.vy = c.vy * (drifting ? 0.92 : 0.78) + Math.sin(c.angle) * c.speed * (drifting ? 0.14 : 0.3);
    c.x = Math.max(40, Math.min(w - 40, c.x + c.vx)); c.y = Math.max(70, Math.min(h - 40, c.y + c.vy));
    for (const z of this.zones) {
      if (Math.hypot(c.x - z.x, c.y - z.y) < z.r + 12 && Math.abs(c.speed) > 1.5) {
        this.score += drifting ? 12 : 4;
        if (this.onScore) this.onScore(this.score);
        if (this.score >= this.targetScore) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); return; }
      }
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#111827'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 55; ctx.strokeRect(180, 120, w - 360, h - 220);
    for (const z of this.zones) { ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.save(); ctx.translate(this.car.x, this.car.y); ctx.rotate(this.car.angle);
    ctx.fillStyle = '#ef4444'; ctx.fillRect(-18, -10, 36, 20); ctx.restore();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: DRIFT DISTRICT`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#fde047';
    ctx.fillText(`DRIFT SCORE: ${this.score} / ${this.targetScore}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
