// 260 — Rocket Boots Hero: Sky Platform Jetpack Adventure (30 Stages)
export class RocketBootsHero {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.hero = { x: 110, y: 400, vx: 0, vy: 0, fuel: 100 }; this.platforms = []; this.stars = []; this.collected = 0; this.target = 6;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'A/D or Arrows: Move | W/Space: Rocket Thrust | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.collected = 0; this.target = 5 + Math.floor(this.currentLevel * 0.35);
    this.hero = { x: 110, y: 390, vx: 0, vy: 0, fuel: 100 };
    this.platforms = [
      { x: 40, y: 450, w: 180 }, { x: 260, y: 380, w: 150 }, { x: 450, y: 300, w: 160 },
      { x: 650, y: 360, w: 140 }, { x: 780, y: 240, w: 140 }
    ];
    this.stars = Array.from({ length: this.target }, (_, i) => ({ x: 160 + (i * 115) % 720, y: 150 + ((i * 67) % 240), taken: false }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) { this.keys[e.code] = true; if (!this.running) return; if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart(); }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const h = this.hero;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) h.vx = -4.5;
    else if (this.keys['KeyD'] || this.keys['ArrowRight']) h.vx = 4.5;
    else h.vx *= 0.85;
    if ((this.keys['KeyW'] || this.keys['ArrowUp'] || this.keys['Space']) && h.fuel > 0) { h.vy = Math.max(-7, h.vy - 0.85); h.fuel = Math.max(0, h.fuel - 0.9); }
    h.vy = Math.min(9, h.vy + 0.35);
    h.x = Math.max(20, Math.min(940, h.x + h.vx)); h.y += h.vy;
    for (const p of this.platforms) {
      if (h.vy > 0 && h.x >= p.x && h.x <= p.x + p.w && h.y + 18 >= p.y && h.y + 18 <= p.y + 18) {
        h.y = p.y - 18; h.vy = 0; h.fuel = Math.min(100, h.fuel + 2.5);
      }
    }
    for (const s of this.stars) {
      if (!s.taken && Math.hypot(h.x - s.x, h.y - s.y) < 26) { s.taken = true; this.collected++; this.score += 180; if (this.sound) this.sound.coin(); }
    }
    if (this.onScore) this.onScore(this.score);
    if (h.y > 570) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); }
    else if (this.collected >= this.target) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0c4a6e'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#38bdf8'; for (const p of this.platforms) { ctx.beginPath(); ctx.roundRect(p.x, p.y, p.w, 14, 6); ctx.fill(); }
    ctx.fillStyle = '#fde047'; for (const s of this.stars) if (!s.taken) { ctx.beginPath(); ctx.arc(s.x, s.y, 9, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.roundRect(this.hero.x - 11, this.hero.y - 18, 22, 34, 8); ctx.fill();
    ctx.fillStyle = '#e0f2fe'; ctx.fillRect(this.hero.x - 6, this.hero.y - 12, 12, 9);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: ROCKET BOOTS HERO`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`STARS: ${this.collected}/${this.target}  |  FUEL: ${Math.floor(this.hero.fuel)}%`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
