// 256 — Neon Parkour: Rooftop Skyline Wall-Jump & Vault Platformer (30 Stages)
export class NeonParkour {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {}; this.cameraX = 0; this.goalX = 2000;
    this.runner = { x: 80, y: 340, vx: 0, vy: 0, w: 24, h: 36, jumps: 2 }; this.roofs = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'A/D or Arrows: Sprint | W/Up/Space: Vault & Wall-Jump | P: Pause | R: Restart'; }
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
    this.runner = { x: 80, y: 340, vx: 0, vy: 0, w: 24, h: 36, jumps: 2 };
    this.roofs = [{ x: 0, y: 400, w: 360, h: 160 }];
    let rx = 430, ry = 370, i = 0;
    while (rx < this.goalX - 160) {
      const rw = 160 + ((i * 29) % 100);
      ry = Math.max(220, Math.min(430, ry + (i % 2 === 0 ? -35 : 30)));
      this.roofs.push({ x: rx, y: ry, w: rw, h: 200 });
      rx += rw + 65 + ((i * 19 + this.currentLevel * 4) % 55); i++;
    }
    this.roofs.push({ x: this.goalX - 80, y: 370, w: 280, h: 200 });
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if ((e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') && !this.paused && this.runner.jumps > 0) {
      e.preventDefault(); this.runner.vy = -10.5; this.runner.jumps--; if (this.sound) this.sound.jump();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.score = 0; this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const r = this.runner, h = this.canvas.height;
    r.vx = ((this.keys['KeyD'] || this.keys['ArrowRight']) ? 5.2 : 0) - ((this.keys['KeyA'] || this.keys['ArrowLeft']) ? 4.8 : 0);
    r.vy += 0.5;
    const prevB = r.y + r.h; r.x = Math.max(20, r.x + r.vx); r.y += r.vy;
    for (const rf of this.roofs) {
      if (r.x + r.w > rf.x && r.x < rf.x + rf.w && r.vy >= 0 && prevB <= rf.y + 12 && r.y + r.h >= rf.y) {
        r.y = rf.y - r.h; r.vy = 0; r.jumps = 2;
      }
    }
    if (r.y > h + 50) { this.running = false; if (this.sound) this.sound.impact(); if (this.onGameOver) this.onGameOver(this.score); return; }
    this.cameraX = Math.max(0, r.x - 260);
    this.score = Math.max(this.score, Math.floor(r.x * 0.25)); if (this.onScore) this.onScore(this.score);
    if (r.x >= this.goalX) { this.running = false; this.score += 300; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.translate(-this.cameraX, 0);
    for (const rf of this.roofs) { ctx.fillStyle = '#1e293b'; ctx.fillRect(rf.x, rf.y, rf.w, rf.h); ctx.fillStyle = '#38bdf8'; ctx.fillRect(rf.x, rf.y, rf.w, 4); }
    ctx.fillStyle = '#22c55e'; ctx.fillRect(this.goalX, 310, 26, 60);
    ctx.fillStyle = '#f43f5e'; ctx.fillRect(this.runner.x, this.runner.y, this.runner.w, this.runner.h);
    ctx.restore();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: NEON PARKOUR`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#38bdf8';
    ctx.fillText(`PROGRESS: ${Math.min(100, Math.floor((this.runner.x / this.goalX) * 100))}%  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
