// 062 — Moonlight Samurai: Katana Slash & Ronin Duel (30 Stages)
export class MoonlightSamurai {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.samurai = { x: 480, y: 270, hp: 100, slash: 0 }; this.ronins = []; this.defeated = 0; this.target = 10;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Dash | Space: Katana Slash | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.defeated = 0; this.target = 8 + this.currentLevel * 2;
    this.samurai = { x: 480, y: 270, hp: 100, slash: 0 };
    this.ronins = Array.from({ length: 4 + Math.floor(this.currentLevel / 5) }, (_, i) => ({ x: i % 2 ? 60 : 900, y: 110 + i * 75, sp: 1.7 + this.currentLevel * 0.06 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true; if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Space' && !this.paused) {
      this.samurai.slash = 12; if (this.sound) this.sound.shoot();
      for (const r of this.ronins) {
        if (Math.hypot(r.x - this.samurai.x, r.y - this.samurai.y) < 88) {
          this.defeated++; this.score += 150; r.x = Math.random() < 0.5 ? 30 : 930; r.y = 80 + Math.random() * 400;
          if (this.sound) this.sound.impact();
        }
      }
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const s = this.samurai; if (s.slash > 0) s.slash--;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) s.x = Math.max(40, s.x - 5);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) s.x = Math.min(920, s.x + 5);
    if (this.keys['KeyW'] || this.keys['ArrowUp']) s.y = Math.max(70, s.y - 5);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) s.y = Math.min(500, s.y + 5);
    for (const r of this.ronins) {
      const d = Math.hypot(s.x - r.x, s.y - r.y) || 1;
      r.x += ((s.x - r.x) / d) * r.sp; r.y += ((s.y - r.y) / d) * r.sp;
      if (d < 24) { s.hp -= 1.2; if (this.sound && Math.random() < 0.08) this.sound.hit(); }
    }
    if (this.onScore) this.onScore(this.score);
    if (s.hp <= 0) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); }
    else if (this.defeated >= this.target) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(226,232,240,0.12)'; ctx.beginPath(); ctx.arc(780, 120, 64, 0, Math.PI * 2); ctx.fill();
    if (this.samurai.slash > 0) { ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(this.samurai.x, this.samurai.y, 72, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.samurai.x, this.samurai.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ef4444'; for (const r of this.ronins) { ctx.beginPath(); ctx.arc(r.x, r.y, 13, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: MOONLIGHT SAMURAI`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`HP: ${Math.max(0, Math.floor(this.samurai.hp))}%  |  RONIN: ${this.defeated}/${this.target}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
