// 011 — Monster Truck Mayhem: Off-Road Crusher & Ramp Stunts (30 Stages)
export class MonsterTruckMayhem {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.distance = 0; this.targetDistance = 1800; this.keys = {};
    this.truck = { x: 480, y: 410, speed: 7, air: 0 }; this.wrecks = []; this.ramps = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'W/S: Throttle/Brake | A/D: Steer Truck | Space: Nitro Jump | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, p) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetDistance = (p && p.targetDistance) || (1800 + (this.currentLevel - 1) * 140); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.distance = 0; this.score = 0; this.truck = { x: 480, y: 410, speed: 7.5, air: 0 };
    this.wrecks = Array.from({ length: 4 }, (_, i) => ({ x: 260 + i * 140, y: -120 - i * 150 }));
    this.ramps = [{ x: 380, y: -220 }, { x: 580, y: -480 }];
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true; if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Space' && this.truck.air <= 0) { this.truck.air = 28; if (this.sound) this.sound.hit(); }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const t = this.truck;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) t.x = Math.max(220, t.x - 5.5);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) t.x = Math.min(740, t.x + 5.5);
    t.speed = this.keys['KeyW'] ? 11.5 : (this.keys['KeyS'] ? 5 : 8 + this.currentLevel * 0.1);
    if (t.air > 0) t.air--;
    for (const r of this.ramps) {
      r.y += t.speed * 1.2; if (r.y > 580) { r.y = -180; r.x = 240 + Math.random() * 480; }
      if (Math.hypot(t.x - r.x, t.y - r.y) < 38) { t.air = 36; this.score += 120; if (this.sound) this.sound.coin(); r.y = -240; }
    }
    for (const w of this.wrecks) {
      w.y += t.speed * 1.2; if (w.y > 580) { w.y = -120; w.x = 240 + Math.random() * 480; }
      if (Math.hypot(t.x - w.x, t.y - w.y) < 38) {
        if (t.air > 0) { this.score += 150; w.y = -160; if (this.sound) this.sound.impact(); }
        else { t.speed = 4; w.y = -160; if (this.sound) this.sound.hit(); }
      }
    }
    this.distance += t.speed * 0.7; this.score += Math.floor(t.speed * 0.4);
    if (this.onScore) this.onScore(this.score);
    if (this.distance >= this.targetDistance) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#451a03'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#78350f'; ctx.fillRect(200, 0, 560, h);
    ctx.fillStyle = '#facc15'; for (const r of this.ramps) ctx.fillRect(r.x - 26, r.y - 12, 52, 24);
    ctx.fillStyle = '#64748b'; for (const wk of this.wrecks) ctx.fillRect(wk.x - 20, wk.y - 14, 40, 28);
    const s = 1 + (this.truck.air > 0 ? 0.25 : 0);
    ctx.save(); ctx.translate(this.truck.x, this.truck.y); ctx.scale(s, s);
    ctx.fillStyle = '#0f172a'; ctx.fillRect(-24, -22, 10, 16); ctx.fillRect(14, -22, 10, 16); ctx.fillRect(-24, 6, 10, 16); ctx.fillRect(14, 6, 10, 16);
    ctx.fillStyle = '#ef4444'; ctx.fillRect(-16, -24, 32, 48); ctx.restore();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: MONSTER TRUCK MAYHEM`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`DIST: ${Math.floor(this.distance)}/${this.targetDistance}M  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
