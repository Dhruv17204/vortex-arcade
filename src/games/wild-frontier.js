// 067 — Wild Frontier: Mesa Sharpshooter & Outlaw Showdown (30 Stages)
export class WildFrontier {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.hero = { x: 160, y: 270, hp: 100 }; this.shots = []; this.outlaws = []; this.cleared = 0; this.target = 10;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Move | Space: Quickdraw Shot | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.cleared = 0; this.target = 8 + this.currentLevel * 2;
    this.hero = { x: 140, y: 270, hp: 100 }; this.shots = [];
    this.outlaws = Array.from({ length: 4 + Math.floor(this.currentLevel / 5) }, (_, i) => ({ x: 920 + i * 90, y: 90 + Math.random() * 380, sp: 1.6 + this.currentLevel * 0.08 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true; if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Space' && !this.paused) { this.shots.push({ x: this.hero.x + 18, y: this.hero.y, vx: 12 }); if (this.sound) this.sound.shoot(); }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const h = this.hero;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) h.y = Math.max(70, h.y - 5);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) h.y = Math.min(500, h.y + 5);
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) h.x = Math.max(50, h.x - 4.5);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) h.x = Math.min(480, h.x + 4.5);
    this.shots = this.shots.filter(s => s.x < 970);
    for (const s of this.shots) s.x += s.vx;
    for (const o of this.outlaws) {
      o.x -= o.sp;
      if (o.x < 30 || Math.hypot(o.x - h.x, o.y - h.y) < 24) { h.hp -= 15; o.x = 940; o.y = 80 + Math.random() * 400; if (this.sound) this.sound.hit(); }
      for (let j = this.shots.length - 1; j >= 0; j--) {
        if (Math.hypot(this.shots[j].x - o.x, this.shots[j].y - o.y) < 22) {
          this.shots.splice(j, 1); o.x = 950; o.y = 80 + Math.random() * 400; this.cleared++; this.score += 120;
          if (this.sound) this.sound.impact(); break;
        }
      }
    }
    if (this.onScore) this.onScore(this.score);
    if (h.hp <= 0) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); }
    else if (this.cleared >= this.target) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#451a03'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.hero.x, this.hero.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fde047'; for (const s of this.shots) ctx.fillRect(s.x - 6, s.y - 2, 12, 4);
    ctx.fillStyle = '#ef4444'; for (const o of this.outlaws) { ctx.beginPath(); ctx.arc(o.x, o.y, 14, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: WILD FRONTIER`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`HP: ${this.hero.hp}%  |  OUTLAWS: ${this.cleared}/${this.target}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
