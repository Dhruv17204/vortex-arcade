// 253 — Robo Jump City: Futuristic Skyline Bot Platformer (30 Stages)
export class RoboJumpCity {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {}; this.cameraX = 0; this.goalX = 2100;
    this.bot = { x: 80, y: 340, vx: 0, vy: 0, w: 26, h: 34, jumps: 2 };
    this.platforms = []; this.cells = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'A / D or Arrows: Move | W / Up / Space: Thruster Double-Jump | P: Pause | R: Restart'; }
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
    this.bot = { x: 80, y: 340, vx: 0, vy: 0, w: 26, h: 34, jumps: 2 };
    this.platforms = [{ x: 0, y: 420, w: 360, h: 120 }]; this.cells = [];
    let cx = 420, cy = 380, i = 0;
    while (cx < this.goalX - 160) {
      const pw = 150 + ((i * 29) % 110);
      cy = Math.max(220, Math.min(430, cy + (i % 2 === 0 ? -35 : 30)));
      this.platforms.push({ x: cx, y: cy, w: pw, h: 20 });
      this.cells.push({ x: cx + pw / 2, y: cy - 30, collected: false });
      cx += pw + 60 + ((i * 19 + this.currentLevel * 5) % 60); i++;
    }
    this.platforms.push({ x: this.goalX - 80, y: 380, w: 260, h: 160 });
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if ((e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') && !this.paused && this.bot.jumps > 0) {
      e.preventDefault(); this.bot.vy = -10.5; this.bot.jumps--;
      if (this.sound) this.sound.jump();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.score = 0; this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const b = this.bot, h = this.canvas.height;
    b.vx = ((this.keys['KeyD'] || this.keys['ArrowRight']) ? 4.8 : 0) - ((this.keys['KeyA'] || this.keys['ArrowLeft']) ? 4.8 : 0);
    b.vy += 0.5;
    const prevB = b.y + b.h;
    b.x = Math.max(20, b.x + b.vx); b.y += b.vy;
    for (const pl of this.platforms) {
      if (b.x + b.w > pl.x && b.x < pl.x + pl.w && b.vy >= 0 && prevB <= pl.y + 10 && b.y + b.h >= pl.y) {
        b.y = pl.y - b.h; b.vy = 0; b.jumps = 2;
      }
    }
    for (const c of this.cells) {
      if (!c.collected && Math.hypot(b.x + b.w / 2 - c.x, b.y + b.h / 2 - c.y) < 24) {
        c.collected = true; this.score += 100; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.coin();
      }
    }
    if (b.y > h + 50) { this.running = false; if (this.sound) this.sound.impact(); if (this.onGameOver) this.onGameOver(this.score); return; }
    this.cameraX = Math.max(0, b.x - 260);
    this.score = Math.max(this.score, Math.floor(b.x * 0.25)); if (this.onScore) this.onScore(this.score);
    if (b.x >= this.goalX) {
      this.running = false; this.score += 300; if (this.onScore) this.onScore(this.score);
      if (this.sound) this.sound.levelUp();
      if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel);
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.translate(-this.cameraX, 0);
    for (const pl of this.platforms) { ctx.fillStyle = '#334155'; ctx.fillRect(pl.x, pl.y, pl.w, pl.h); ctx.fillStyle = '#38bdf8'; ctx.fillRect(pl.x, pl.y, pl.w, 4); }
    ctx.fillStyle = '#fde047'; for (const c of this.cells) { if (!c.collected) { ctx.beginPath(); ctx.arc(c.x, c.y, 8, 0, Math.PI * 2); ctx.fill(); } }
    ctx.fillStyle = '#22c55e'; ctx.fillRect(this.goalX, 320, 28, 60);
    ctx.fillStyle = '#60a5fa'; ctx.fillRect(this.bot.x, this.bot.y, this.bot.w, this.bot.h);
    ctx.fillStyle = '#0f172a'; ctx.fillRect(this.bot.x + 4, this.bot.y + 6, 18, 8);
    ctx.restore();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel}/30: ROBO JUMP CITY`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#38bdf8';
    ctx.fillText(`PROGRESS: ${Math.min(100, Math.floor((this.bot.x / this.goalX) * 100))}%  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
