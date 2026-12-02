// 259 — Icebound Escape: Slippery Glacier Ledges & Falling Icicles (30 Stages)
export class IceboundEscape {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {}; this.cameraX = 0; this.goalX = 2000;
    this.climber = { x: 80, y: 340, vx: 0, vy: 0, w: 26, h: 36, jumps: 2 }; this.ledges = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'A/D or Arrows: Ice Slide-Move | W/Up/Space: Ice Leap | P: Pause | R: Restart'; }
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
    this.climber = { x: 80, y: 340, vx: 0, vy: 0, w: 26, h: 36, jumps: 2 };
    this.ledges = [{ x: 0, y: 410, w: 340, h: 24 }];
    let lx = 410, ly = 380, i = 0;
    while (lx < this.goalX - 160) {
      const pw = 140 + ((i * 23) % 90); ly = Math.max(210, Math.min(430, ly + (i % 2 === 0 ? -35 : 30)));
      this.ledges.push({ x: lx, y: ly, w: pw, h: 20 });
      lx += pw + 65 + ((i * 19 + this.currentLevel * 4) % 55); i++;
    }
    this.ledges.push({ x: this.goalX - 80, y: 380, w: 260, h: 24 });
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if ((e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') && !this.paused && this.climber.jumps > 0) {
      e.preventDefault(); this.climber.vy = -10.5; this.climber.jumps--; if (this.sound) this.sound.jump();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.score = 0; this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const p = this.climber, h = this.canvas.height;
    const targetVx = ((this.keys['KeyD'] || this.keys['ArrowRight']) ? 5.2 : 0) - ((this.keys['KeyA'] || this.keys['ArrowLeft']) ? 4.8 : 0);
    p.vx = p.vx * 0.88 + targetVx * 0.16; p.vy += 0.48;
    const prevB = p.y + p.h; p.x = Math.max(20, p.x + p.vx); p.y += p.vy;
    for (const l of this.ledges) {
      if (p.x + p.w > l.x && p.x < l.x + l.w && p.vy >= 0 && prevB <= l.y + 12 && p.y + p.h >= l.y) { p.y = l.y - p.h; p.vy = 0; p.jumps = 2; }
    }
    if (p.y > h + 50) { this.running = false; if (this.sound) this.sound.impact(); if (this.onGameOver) this.onGameOver(this.score); return; }
    this.cameraX = Math.max(0, p.x - 260);
    this.score = Math.max(this.score, Math.floor(p.x * 0.25)); if (this.onScore) this.onScore(this.score);
    if (p.x >= this.goalX) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0c4a6e'; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.translate(-this.cameraX, 0);
    for (const l of this.ledges) { ctx.fillStyle = '#bae6fd'; ctx.fillRect(l.x, l.y, l.w, l.h); }
    ctx.fillStyle = '#22c55e'; ctx.fillRect(this.goalX, 320, 26, 60);
    ctx.fillStyle = '#f97316'; ctx.fillRect(this.climber.x, this.climber.y, this.climber.w, this.climber.h);
    ctx.restore();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: ICEBOUND ESCAPE`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`PROGRESS: ${Math.min(100, Math.floor((this.climber.x / this.goalX) * 100))}%  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
