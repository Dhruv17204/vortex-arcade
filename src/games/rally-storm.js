// 005 — Rally Storm: Muddy Forest & Alpine Dirt Rally Racing (30 Stages)
export class RallyStorm {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.distance = 0; this.targetDistance = 1600; this.keys = {};
    this.car = { x: 480, y: 420, vx: 0, speed: 0, drift: 0 };
    this.roadX = 480; this.roadPhase = 0; this.hazards = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'W/Up: Throttle | S/Down: Brake | A/D: Rally Steer | Space: Handbrake Drift | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, prof) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetDistance = (prof && prof.targetDistance) || (1600 + (this.currentLevel - 1) * 160); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.distance = 0; this.score = 0; this.roadPhase = 0;
    this.car = { x: 480, y: 420, vx: 0, speed: 6, drift: 0 };
    this.hazards = Array.from({ length: 4 + Math.floor(this.currentLevel / 5) }, (_, i) => ({
      y: -150 - i * 240, offset: ((i * 73 + this.currentLevel * 29) % 240) - 120
    }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause();
    else if (e.code === 'KeyR') this.restart();
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const c = this.car, h = this.canvas.height;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) c.speed = Math.min(14 + this.currentLevel * 0.15, c.speed + 0.25);
    else if (this.keys['KeyS'] || this.keys['ArrowDown']) c.speed = Math.max(3, c.speed - 0.35);
    else c.speed = Math.max(5, c.speed * 0.99);

    const steer = ((this.keys['KeyD'] || this.keys['ArrowRight']) ? 1 : 0) - ((this.keys['KeyA'] || this.keys['ArrowLeft']) ? 1 : 0);
    const drifting = Boolean(this.keys['Space']);
    c.vx = c.vx * 0.85 + steer * (drifting ? 1.4 : 1.0);
    c.x += c.vx * 4.2;
    this.roadPhase += c.speed * 0.018;
    this.roadX = 480 + Math.sin(this.roadPhase) * (95 + Math.min(80, this.currentLevel * 3));

    const offRoad = Math.abs(c.x - this.roadX) > 155;
    if (offRoad) c.speed *= 0.96;
    if (drifting && Math.abs(steer) > 0) { this.score += 4; if (this.sound && Math.random() < 0.08) this.sound.turbo(); }

    for (const hz of this.hazards) {
      hz.y += c.speed * 0.9;
      if (hz.y > h + 40) { hz.y = -120; hz.offset = (Math.random() - 0.5) * 220; }
      const hx = this.roadX + hz.offset;
      if (Math.hypot(c.x - hx, c.y - hz.y) < 32) {
        c.speed = 3; this.score = Math.max(0, this.score - 40);
        if (this.sound) this.sound.impact();
        hz.y = -160;
      }
    }
    this.distance += c.speed * 0.7; this.score += Math.floor(c.speed * 0.4);
    if (this.onScore) this.onScore(this.score);
    if (this.distance >= this.targetDistance) {
      this.running = false; if (this.sound) this.sound.levelUp();
      if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel);
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    const biomes = ['#14532d', '#1e3a5f', '#78350f'];
    ctx.fillStyle = biomes[Math.floor((this.currentLevel - 1) / 10) % 3]; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#785a3c'; ctx.fillRect(this.roadX - 160, 0, 320, h);
    ctx.fillStyle = '#57534e'; for (const hz of this.hazards) { ctx.beginPath(); ctx.arc(this.roadX + hz.offset, hz.y, 16, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(this.car.x - 16, this.car.y - 26, 32, 52);
    ctx.fillStyle = '#0f172a'; ctx.fillRect(this.car.x - 12, this.car.y - 12, 24, 14);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel}/30: RALLY STORM`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#fde047';
    ctx.fillText(`DIST: ${Math.floor(this.distance)}/${this.targetDistance}M  |  SPEED: ${Math.floor(this.car.speed * 14)} KM/H`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
