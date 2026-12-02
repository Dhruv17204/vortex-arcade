// 462 — Jelly Jump: Bouncy Pad Vertical Climber (30 Stages)
export class JellyJump {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.targetScore = 900; this.keys = {};
    this.jelly = { x: 480, y: 380, vy: -8 }; this.pads = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'A/D or Left/Right: Steer Jelly | Space: Super Bounce | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.targetScore = 800 + this.currentLevel * 140;
    this.jelly = { x: 480, y: 360, vy: -9 };
    this.pads = Array.from({ length: 7 }, (_, i) => ({ x: 180 + (i * 130) % 620, y: 460 - i * 65 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) { this.keys[e.code] = true; if (!this.running) return; if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart(); }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const j = this.jelly;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) j.x = Math.max(40, j.x - 5.5);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) j.x = Math.min(920, j.x + 5.5);
    j.vy += 0.38; j.y += j.vy;
    for (const p of this.pads) {
      if (j.vy > 0 && Math.abs(j.x - p.x) < 46 && Math.abs(j.y + 14 - p.y) < 14) {
        j.vy = this.keys['Space'] ? -13 : -10.5; this.score += 100; if (this.sound) this.sound.coin();
      }
      p.y += 1.2 + this.currentLevel * 0.04;
      if (p.y > 530) { p.y = 70; p.x = 140 + Math.random() * 680; }
    }
    if (j.y > 560) { j.y = 260; j.vy = -10; }
    if (this.onScore) this.onScore(this.score);
    if (this.score >= this.targetScore) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#1e1b4b'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#34d399'; for (const p of this.pads) { ctx.beginPath(); ctx.roundRect(p.x - 40, p.y - 6, 80, 12, 6); ctx.fill(); }
    ctx.fillStyle = '#f472b6'; ctx.beginPath(); ctx.arc(this.jelly.x, this.jelly.y, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: JELLY JUMP`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`SCORE: ${this.score}/${this.targetScore}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
