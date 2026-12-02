// 257 — Forest Sprite Quest: Woodland Spirit Flutter-Jump Platformer (30 Stages)
export class ForestSpriteQuest {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {}; this.cameraX = 0; this.goalX = 2000;
    this.sprite = { x: 80, y: 340, vx: 0, vy: 0, r: 14, jumps: 3 }; this.boughs = []; this.dewdrops = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'A/D or Arrows: Glide | W/Up/Space: Flutter Triple-Jump | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.goalX = 1800 + (this.currentLevel - 1) * 120; this.cameraX = 0;
    this.sprite = { x: 80, y: 340, vx: 0, vy: 0, r: 14, jumps: 3 };
    this.boughs = [{ x: 0, y: 410, w: 340, h: 24 }]; this.dewdrops = [];
    let bx = 400, by = 370, i = 0;
    while (bx < this.goalX - 160) {
      const pw = 140 + ((i * 23) % 90); by = Math.max(200, Math.min(430, by + (i % 2 === 0 ? -35 : 30)));
      this.boughs.push({ x: bx, y: by, w: pw, h: 20 });
      this.dewdrops.push({ x: bx + pw / 2, y: by - 30, collected: false });
      bx += pw + 65 + ((i * 17 + this.currentLevel * 4) % 55); i++;
    }
    this.boughs.push({ x: this.goalX - 80, y: 370, w: 260, h: 24 });
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if ((e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') && !this.paused && this.sprite.jumps > 0) {
      e.preventDefault(); this.sprite.vy = -9.5; this.sprite.jumps--; if (this.sound) this.sound.jump();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.score = 0; this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const s = this.sprite, h = this.canvas.height;
    s.vx = ((this.keys['KeyD'] || this.keys['ArrowRight']) ? 4.8 : 0) - ((this.keys['KeyA'] || this.keys['ArrowLeft']) ? 4.8 : 0);
    s.vy += 0.42; const prevB = s.y + s.r; s.x = Math.max(20, s.x + s.vx); s.y += s.vy;
    for (const b of this.boughs) {
      if (s.x + s.r > b.x && s.x - s.r < b.x + b.w && s.vy >= 0 && prevB <= b.y + 12 && s.y + s.r >= b.y) { s.y = b.y - s.r; s.vy = 0; s.jumps = 3; }
    }
    for (const d of this.dewdrops) {
      if (!d.collected && Math.hypot(s.x - d.x, s.y - d.y) < 26) { d.collected = true; this.score += 100; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.coin(); }
    }
    if (s.y > h + 50) { this.running = false; if (this.sound) this.sound.impact(); if (this.onGameOver) this.onGameOver(this.score); return; }
    this.cameraX = Math.max(0, s.x - 260);
    this.score = Math.max(this.score, Math.floor(s.x * 0.25)); if (this.onScore) this.onScore(this.score);
    if (s.x >= this.goalX) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#064e3b'; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.translate(-this.cameraX, 0);
    for (const b of this.boughs) { ctx.fillStyle = '#78350f'; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.fillStyle = '#22c55e'; ctx.fillRect(b.x, b.y, b.w, 6); }
    ctx.fillStyle = '#38bdf8'; for (const d of this.dewdrops) if (!d.collected) { ctx.beginPath(); ctx.arc(d.x, d.y, 7, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fde047'; ctx.fillRect(this.goalX, 310, 24, 60);
    ctx.fillStyle = '#a7f3d0'; ctx.beginPath(); ctx.arc(this.sprite.x, this.sprite.y, this.sprite.r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: FOREST SPRITE QUEST`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`PROGRESS: ${Math.min(100, Math.floor((this.sprite.x / this.goalX) * 100))}%  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
