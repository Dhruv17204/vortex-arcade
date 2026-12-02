// 255 — Cloud Kingdom Runner: Floating Sky Islands & Moving Platforms (30 Stages)
export class CloudKingdomRunner {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {}; this.cameraX = 0; this.goalX = 2000;
    this.player = { x: 80, y: 340, vx: 0, vy: 0, w: 26, h: 36, jumps: 2 };
    this.clouds = []; this.gems = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'A/D or Arrows: Move | W/Up/Space: Cloud Double-Jump | P: Pause | R: Restart'; }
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
    this.player = { x: 80, y: 340, vx: 0, vy: 0, w: 26, h: 36, jumps: 2 };
    this.clouds = [{ x: 0, y: 420, w: 340, h: 24, dy: 0 }]; this.gems = [];
    let cx = 400, cy = 380, i = 0;
    while (cx < this.goalX - 160) {
      const pw = 140 + ((i * 23) % 90);
      cy = Math.max(200, Math.min(430, cy + (i % 2 === 0 ? -35 : 30)));
      this.clouds.push({ x: cx, y: cy, w: pw, h: 22, dy: i % 3 === 0 ? 0.8 : 0, baseY: cy, phase: i });
      this.gems.push({ x: cx + pw / 2, y: cy - 32, collected: false });
      cx += pw + 65 + ((i * 17 + this.currentLevel * 4) % 55); i++;
    }
    this.clouds.push({ x: this.goalX - 80, y: 380, w: 260, h: 28, dy: 0 });
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if ((e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') && !this.paused && this.player.jumps > 0) {
      e.preventDefault(); this.player.vy = -10.5; this.player.jumps--; if (this.sound) this.sound.jump();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.score = 0; this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const p = this.player, h = this.canvas.height;
    p.vx = ((this.keys['KeyD'] || this.keys['ArrowRight']) ? 4.8 : 0) - ((this.keys['KeyA'] || this.keys['ArrowLeft']) ? 4.8 : 0);
    p.vy += 0.48;
    const prevB = p.y + p.h; p.x = Math.max(20, p.x + p.vx); p.y += p.vy;
    for (const cl of this.clouds) {
      if (cl.dy) { cl.phase += 0.04; cl.y = cl.baseY + Math.sin(cl.phase) * 28; }
      if (p.x + p.w > cl.x && p.x < cl.x + cl.w && p.vy >= 0 && prevB <= cl.y + 12 && p.y + p.h >= cl.y) {
        p.y = cl.y - p.h; p.vy = 0; p.jumps = 2;
      }
    }
    for (const g of this.gems) {
      if (!g.collected && Math.hypot(p.x + p.w / 2 - g.x, p.y + p.h / 2 - g.y) < 26) {
        g.collected = true; this.score += 100; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.coin();
      }
    }
    if (p.y > h + 50) { this.running = false; if (this.sound) this.sound.impact(); if (this.onGameOver) this.onGameOver(this.score); return; }
    this.cameraX = Math.max(0, p.x - 260);
    this.score = Math.max(this.score, Math.floor(p.x * 0.25)); if (this.onScore) this.onScore(this.score);
    if (p.x >= this.goalX) { this.running = false; this.score += 300; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0284c7'; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.translate(-this.cameraX, 0);
    for (const cl of this.clouds) { ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.roundRect(cl.x, cl.y, cl.w, cl.h, 12); ctx.fill(); }
    ctx.fillStyle = '#fde047'; for (const g of this.gems) { if (!g.collected) { ctx.beginPath(); ctx.arc(g.x, g.y, 8, 0, Math.PI * 2); ctx.fill(); } }
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(this.goalX, 320, 26, 60);
    ctx.fillStyle = '#ec4899'; ctx.fillRect(this.player.x, this.player.y, this.player.w, this.player.h);
    ctx.restore();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel}/30: CLOUD KINGDOM RUNNER`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText(`PROGRESS: ${Math.min(100, Math.floor((this.player.x / this.goalX) * 100))}%  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
