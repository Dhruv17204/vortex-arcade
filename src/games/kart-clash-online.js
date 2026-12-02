// 405 — Kart Clash Online: Compact Kart Racing with Item Boosts (Local AI, 30 Stages)
export class KartClashOnline {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.distance = 0; this.targetDistance = 2200; this.keys = {};
    this.kart = { x: 480, y: 420, speed: 6, boost: 0 }; this.rivals = []; this.pads = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Drive Kart | Space: Item Boost | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, prof) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetDistance = (prof && prof.targetDistance) || (2200 + (this.currentLevel - 1) * 140); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.distance = 0; this.score = 0; this.kart = { x: 480, y: 420, speed: 6, boost: 40 };
    this.rivals = [
      { x: 340, y: 300, color: '#ef4444', sp: 5.5 + this.currentLevel * 0.08 },
      { x: 480, y: 240, color: '#22c55e', sp: 5.7 + this.currentLevel * 0.08 },
      { x: 620, y: 320, color: '#a855f7', sp: 5.3 + this.currentLevel * 0.08 }
    ];
    this.pads = [{ x: 380, y: -120 }, { x: 560, y: -320 }];
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (e.code === 'Space' && !this.paused && this.kart.boost > 0) {
      e.preventDefault(); this.kart.boost = 0; this.kart.speed = 13; if (this.sound) this.sound.turbo();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const k = this.kart, h = this.canvas.height;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) k.x = Math.max(250, k.x - 5);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) k.x = Math.min(710, k.x + 5);
    if (this.keys['KeyW'] || this.keys['ArrowUp']) k.speed = Math.min(11, k.speed + 0.18);
    else k.speed = Math.max(6, k.speed * 0.985);
    for (const r of this.rivals) {
      r.y += (k.speed - r.sp) * 1.4;
      if (r.y > h + 40) r.y = -60;
      if (r.y < -80) r.y = h + 20;
    }
    for (const p of this.pads) {
      p.y += k.speed;
      if (p.y > h + 30) { p.y = -120; p.x = 280 + Math.random() * 400; }
      if (Math.hypot(k.x - p.x, k.y - p.y) < 32) { k.boost = 40; this.score += 100; p.y = -150; if (this.sound) this.sound.coin(); }
    }
    this.distance += k.speed; this.score += Math.floor(k.speed * 0.5);
    if (this.onScore) this.onScore(this.score);
    if (this.distance >= this.targetDistance) {
      this.running = false; if (this.sound) this.sound.levelUp();
      if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel);
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#15803d'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#334155'; ctx.fillRect(230, 0, 500, h);
    ctx.fillStyle = '#fde047'; for (const p of this.pads) ctx.fillRect(p.x - 14, p.y - 14, 28, 28);
    for (const r of this.rivals) { ctx.fillStyle = r.color; ctx.fillRect(r.x - 14, r.y - 20, 28, 40); }
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(this.kart.x - 15, this.kart.y - 22, 30, 44);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel}/30: KART CLASH ONLINE (LOCAL AI)`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#fde047';
    ctx.fillText(`DIST: ${Math.floor(this.distance)}/${this.targetDistance}M  |  ITEM: ${this.kart.boost > 0 ? 'BOOST READY [SPACE]' : 'NONE'}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
