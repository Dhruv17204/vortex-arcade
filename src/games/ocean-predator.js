// 217 — Ocean Predator: Abyssal Sub Torpedo Hunter (30 Stages)
export class OceanPredator {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.sub = { x: 140, y: 270, hp: 100 }; this.torpedoes = []; this.targets = []; this.kills = 0; this.goal = 10;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Pilot Sub | Space: Fire Torpedo | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.kills = 0; this.goal = 8 + this.currentLevel * 2;
    this.sub = { x: 140, y: 270, hp: 100 }; this.torpedoes = [];
    this.targets = Array.from({ length: 4 + Math.floor(this.currentLevel / 5) }, (_, i) => ({ x: 920 + i * 90, y: 90 + Math.random() * 380, sp: 1.6 + this.currentLevel * 0.08 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true; if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Space' && !this.paused) { this.torpedoes.push({ x: this.sub.x + 22, y: this.sub.y, vx: 11 }); if (this.sound) this.sound.shoot(); }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const s = this.sub;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) s.y = Math.max(70, s.y - 5);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) s.y = Math.min(500, s.y + 5);
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) s.x = Math.max(50, s.x - 4.5);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) s.x = Math.min(480, s.x + 4.5);
    this.torpedoes = this.torpedoes.filter(t => t.x < 970);
    for (const t of this.torpedoes) t.x += t.vx;
    for (const tg of this.targets) {
      tg.x -= tg.sp;
      if (tg.x < 30 || Math.hypot(tg.x - s.x, tg.y - s.y) < 26) { s.hp -= 15; tg.x = 940; tg.y = 80 + Math.random() * 400; if (this.sound) this.sound.hit(); }
      for (let j = this.torpedoes.length - 1; j >= 0; j--) {
        if (Math.hypot(this.torpedoes[j].x - tg.x, this.torpedoes[j].y - tg.y) < 24) {
          this.torpedoes.splice(j, 1); tg.x = 950; tg.y = 80 + Math.random() * 400; this.kills++; this.score += 120;
          if (this.sound) this.sound.impact(); break;
        }
      }
    }
    if (this.onScore) this.onScore(this.score);
    if (s.hp <= 0) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); }
    else if (this.kills >= this.goal) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#082f49'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.ellipse(this.sub.x, this.sub.y, 20, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fde047'; for (const t of this.torpedoes) ctx.fillRect(t.x - 6, t.y - 2, 12, 4);
    ctx.fillStyle = '#ef4444'; for (const tg of this.targets) { ctx.beginPath(); ctx.arc(tg.x, tg.y, 14, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: OCEAN PREDATOR`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`HULL: ${this.sub.hp}%  |  TARGETS: ${this.kills}/${this.goal}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
