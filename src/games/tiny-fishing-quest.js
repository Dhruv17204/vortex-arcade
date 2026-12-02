// 465 — Tiny Fishing Quest: Cast Hook & Catch Rare Fish (30 Stages)
export class TinyFishingQuest {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.targetScore = 800; this.hook = { x: 480, y: 120, vy: 0 }; this.fish = []; this.keys = {};
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'A/D: Steer Hook | Space / W / S: Cast & Reel Hook | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.targetScore = 700 + this.currentLevel * 140;
    this.hook = { x: 480, y: 160 };
    this.fish = Array.from({ length: 6 }, (_, i) => ({ x: 140 + i * 130, y: 220 + (i % 3) * 85, vx: (i % 2 ? 1 : -1) * (1.8 + this.currentLevel * 0.06) }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) { this.keys[e.code] = true; if (!this.running) return; if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart(); }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const hk = this.hook;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) hk.x = Math.max(50, hk.x - 5.5);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) hk.x = Math.min(910, hk.x + 5.5);
    if (this.keys['KeyS'] || this.keys['ArrowDown'] || this.keys['Space']) hk.y = Math.min(490, hk.y + 5.5);
    if (this.keys['KeyW'] || this.keys['ArrowUp']) hk.y = Math.max(110, hk.y - 5.5);
    for (const f of this.fish) {
      f.x += f.vx; if (f.x < 50 || f.x > 910) f.vx *= -1;
      if (Math.hypot(hk.x - f.x, hk.y - f.y) < 28) {
        this.score += 150; f.x = Math.random() < 0.5 ? 60 : 900; f.y = 200 + Math.random() * 260;
        if (this.sound) this.sound.coin();
      }
    }
    if (this.onScore) this.onScore(this.score);
    if (this.score >= this.targetScore) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0c4a6e'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(0, 0, w, 90);
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(this.hook.x, 90); ctx.lineTo(this.hook.x, this.hook.y); ctx.stroke();
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(this.hook.x, this.hook.y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fb923c'; for (const f of this.fish) { ctx.beginPath(); ctx.ellipse(f.x, f.y, 16, 10, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#0f172a'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: TINY FISHING QUEST`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`CATCH SCORE: ${this.score}/${this.targetScore}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
