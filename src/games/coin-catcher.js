// 456 — Coin Catcher: Falling Gold Coins & Bomb Dodging Arcade (30 Stages)
export class CoinCatcher {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.targetScore = 500; this.lives = 3; this.keys = {};
    this.basket = { x: 480, w: 90 }; this.items = []; this.cd = 30;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'A/D or Left/Right: Move Basket | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, p) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetScore = (p && p.targetScore) || (500 + (this.currentLevel - 1) * 120); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() { this.score = 0; this.lives = 3; this.basket = { x: 480, w: 92 }; this.items = []; this.cd = 20; }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const w = this.canvas.width, h = this.canvas.height;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) this.basket.x = Math.max(60, this.basket.x - 7);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) this.basket.x = Math.min(w - 60, this.basket.x + 7);
    this.cd--;
    if (this.cd <= 0) {
      this.cd = Math.max(14, 34 - this.currentLevel);
      this.items.push({ x: 60 + Math.random() * (w - 120), y: -20, vy: 3.5 + this.currentLevel * 0.12, bomb: Math.random() < 0.25 });
    }
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i]; it.y += it.vy;
      if (it.y > 440 && it.y < 490 && Math.abs(it.x - this.basket.x) < this.basket.w / 2 + 10) {
        this.items.splice(i, 1);
        if (it.bomb) {
          this.lives--; if (this.sound) this.sound.impact();
          if (this.lives <= 0) { this.running = false; if (this.onGameOver) this.onGameOver(this.score); return; }
        } else {
          this.score += 100; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.coin();
          if (this.score >= this.targetScore) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); return; }
        }
      } else if (it.y > h + 20) this.items.splice(i, 1);
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#1e1b4b'; ctx.fillRect(0, 0, w, h);
    for (const it of this.items) {
      ctx.fillStyle = it.bomb ? '#ef4444' : '#fde047';
      ctx.beginPath(); ctx.arc(it.x, it.y, 12, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(this.basket.x - this.basket.w / 2, 460, this.basket.w, 22);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: COIN CATCHER`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#fde047';
    ctx.fillText(`SCORE: ${this.score} / ${this.targetScore}  |  LIVES: ${this.lives}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
