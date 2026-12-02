// 303 — Airport Manager: Airfield Runways & Gate Operations Sim (30 Stages)
export class AirportManager {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.targetRevenue = 600; this.flightsCleared = 0; this.spawnCd = 60;
    this.gates = []; this.waitingPlanes = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleMouseDown = this.handleMouseDown.bind(this);
  }
  getControls() { return 'Click / 1-3: Assign Waiting Flight to Gate | Space: Fast Dispatch Ready Gate | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, profile) {
    this.currentLevel = Math.max(1, Math.min(30, lvl || 1));
    this.targetRevenue = (profile && profile.targetScore) || (600 + (this.currentLevel - 1) * 150);
    this.setupStage();
  }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.flightsCleared = 0; this.spawnCd = 40;
    this.gates = [
      { id: 1, x: 220, y: 150, plane: null, timer: 0 },
      { id: 2, x: 460, y: 150, plane: null, timer: 0 },
      { id: 3, x: 700, y: 150, plane: null, timer: 0 }
    ];
    this.waitingPlanes = [{ code: 'VX-101', patience: 100 }];
  }
  assignGate(idx) {
    const g = this.gates[idx];
    if (!g) return;
    if (!g.plane && this.waitingPlanes.length > 0) {
      g.plane = this.waitingPlanes.shift();
      g.timer = 110;
      if (this.sound) this.sound.click();
    } else if (g.plane && g.timer <= 0) {
      g.plane = null;
      this.flightsCleared++;
      this.score += 180;
      if (this.onScore) this.onScore(this.score);
      if (this.sound) this.sound.coin();
      if (this.score >= this.targetRevenue) {
        this.running = false; if (this.sound) this.sound.levelUp();
        if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel);
      }
    }
  }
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
  handleMouseDown(e) {
    if (!this.canvas || !this.running || this.paused) return;
    const rect = this.canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / (rect.width || 1)) * this.canvas.width;
    const my = ((e.clientY - rect.top) / (rect.height || 1)) * this.canvas.height;
    this.gates.forEach((g, i) => { if (Math.hypot(mx - g.x, my - g.y) < 70) this.assignGate(i); });
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code === 'Digit1') this.assignGate(0);
    else if (e.code === 'Digit2') this.assignGate(1);
    else if (e.code === 'Digit3') this.assignGate(2);
    else if (e.code === 'Space') { e.preventDefault(); this.gates.forEach((g, i) => { if (g.plane && g.timer <= 0) this.assignGate(i); }); }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    this.spawnCd--;
    if (this.spawnCd <= 0 && this.waitingPlanes.length < 4) {
      this.spawnCd = Math.max(70, 150 - this.currentLevel * 3);
      this.waitingPlanes.push({ code: `VX-${100 + Math.floor(Math.random() * 899)}`, patience: 100 });
    }
    for (const g of this.gates) { if (g.plane && g.timer > 0) g.timer--; }
    for (let i = this.waitingPlanes.length - 1; i >= 0; i--) {
      this.waitingPlanes[i].patience -= 0.06 + this.currentLevel * 0.002;
      if (this.waitingPlanes[i].patience <= 0) {
        this.running = false; if (this.sound) this.sound.impact();
        if (this.onGameOver) this.onGameOver(this.score);
        return;
      }
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#334155'; ctx.fillRect(60, 290, w - 120, 70);
    for (const g of this.gates) {
      ctx.fillStyle = g.plane ? (g.timer <= 0 ? '#22c55e' : '#f59e0b') : '#0f172a';
      ctx.fillRect(g.x - 65, g.y - 45, 130, 90);
      ctx.strokeStyle = '#64748b'; ctx.strokeRect(g.x - 65, g.y - 45, 130, 90);
      ctx.fillStyle = '#fff'; ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText(`GATE ${g.id}`, g.x - 24, g.y - 18);
      ctx.fillText(g.plane ? (g.timer <= 0 ? 'READY [CLICK]' : `BOARDING ${Math.ceil(g.timer / 30)}s`) : 'OPEN', g.x - 45, g.y + 12);
    }
    ctx.fillStyle = '#cbd5e1'; ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText(`INBOUND QUEUE (${this.waitingPlanes.length}): ${this.waitingPlanes.map(p => p.code).join(', ')}`, 70, 420);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel}/30: AIRPORT MANAGER`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#38bdf8';
    ctx.fillText(`REVENUE: $${this.score} / $${this.targetRevenue}  |  FLIGHTS: ${this.flightsCleared}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
