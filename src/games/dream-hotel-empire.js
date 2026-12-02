// 304 — Dream Hotel Empire: Resort Hospitality & Suite Management Sim (30 Stages)
export class DreamHotelEmpire {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.targetRevenue = 500; this.spawnCd = 50;
    this.suites = []; this.lobbyGuests = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleMouseDown = this.handleMouseDown.bind(this);
  }
  getControls() { return 'Click / 1-3: Check-In or Clean Suite | Space: Express Service | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, profile) {
    this.currentLevel = Math.max(1, Math.min(30, lvl || 1));
    this.targetRevenue = (profile && profile.targetScore) || (500 + (this.currentLevel - 1) * 140);
    this.setupStage();
  }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.spawnCd = 45;
    this.suites = [
      { id: 1, x: 220, y: 170, state: 'clean', timer: 0 },
      { id: 2, x: 480, y: 170, state: 'clean', timer: 0 },
      { id: 3, x: 740, y: 170, state: 'clean', timer: 0 }
    ];
    this.lobbyGuests = [{ patience: 100 }];
  }
  interactSuite(idx) {
    const s = this.suites[idx];
    if (!s) return;
    if (s.state === 'clean' && this.lobbyGuests.length > 0) {
      this.lobbyGuests.shift(); s.state = 'occupied'; s.timer = 110;
      if (this.sound) this.sound.click();
    } else if (s.state === 'dirty') {
      s.state = 'clean'; this.score += 160;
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
    this.suites.forEach((s, i) => { if (Math.hypot(mx - s.x, my - s.y) < 75) this.interactSuite(i); });
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code === 'Digit1') this.interactSuite(0);
    else if (e.code === 'Digit2') this.interactSuite(1);
    else if (e.code === 'Digit3') this.interactSuite(2);
    else if (e.code === 'Space') { e.preventDefault(); this.suites.forEach((s, i) => { if (s.state !== 'occupied') this.interactSuite(i); }); }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    this.spawnCd--;
    if (this.spawnCd <= 0 && this.lobbyGuests.length < 4) {
      this.spawnCd = Math.max(70, 150 - this.currentLevel * 3);
      this.lobbyGuests.push({ patience: 100 });
    }
    for (const s of this.suites) {
      if (s.state === 'occupied') { s.timer--; if (s.timer <= 0) s.state = 'dirty'; }
    }
    for (let i = this.lobbyGuests.length - 1; i >= 0; i--) {
      this.lobbyGuests[i].patience -= 0.06 + this.currentLevel * 0.002;
      if (this.lobbyGuests[i].patience <= 0) {
        this.running = false; if (this.sound) this.sound.impact();
        if (this.onGameOver) this.onGameOver(this.score);
        return;
      }
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#2e1f1b'; ctx.fillRect(0, 0, w, h);
    for (const s of this.suites) {
      ctx.fillStyle = s.state === 'clean' ? '#0f766e' : (s.state === 'occupied' ? '#b45309' : '#64748b');
      ctx.fillRect(s.x - 70, s.y - 50, 140, 100);
      ctx.fillStyle = '#fff'; ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText(`SUITE ${s.id}`, s.x - 28, s.y - 16);
      ctx.fillText(s.state.toUpperCase(), s.x - 32, s.y + 14);
    }
    ctx.fillStyle = '#fde68a'; ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillText(`LOBBY QUEUE: ${this.lobbyGuests.length} GUESTS WAITING`, 80, 390);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel}/30: DREAM HOTEL EMPIRE`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#fde047';
    ctx.fillText(`REVENUE: $${this.score} / $${this.targetRevenue}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
