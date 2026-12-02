// 258 — Pirate Jump Adventure: Galleon Rigging & Island Platformer (30 Stages)
export class PirateJumpAdventure {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {}; this.cameraX = 0; this.goalX = 2000;
    this.pirate = { x: 80, y: 340, vx: 0, vy: 0, w: 26, h: 36, jumps: 2 }; this.decks = []; this.coins = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'A/D or Arrows: Run | W/Up/Space: Rigging Double-Jump | P: Pause | R: Restart'; }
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
    this.pirate = { x: 80, y: 340, vx: 0, vy: 0, w: 26, h: 36, jumps: 2 };
    this.decks = [{ x: 0, y: 410, w: 340, h: 28 }]; this.coins = [];
    let dx = 410, dy = 380, i = 0;
    while (dx < this.goalX - 160) {
      const pw = 140 + ((i * 29) % 90); dy = Math.max(210, Math.min(430, dy + (i % 2 === 0 ? -35 : 30)));
      this.decks.push({ x: dx, y: dy, w: pw, h: 20 });
      this.coins.push({ x: dx + pw / 2, y: dy - 30, collected: false });
      dx += pw + 65 + ((i * 19 + this.currentLevel * 4) % 55); i++;
    }
    this.decks.push({ x: this.goalX - 80, y: 380, w: 260, h: 28 });
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if ((e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') && !this.paused && this.pirate.jumps > 0) {
      e.preventDefault(); this.pirate.vy = -10.5; this.pirate.jumps--; if (this.sound) this.sound.jump();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.score = 0; this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const p = this.pirate, h = this.canvas.height;
    p.vx = ((this.keys['KeyD'] || this.keys['ArrowRight']) ? 4.8 : 0) - ((this.keys['KeyA'] || this.keys['ArrowLeft']) ? 4.8 : 0);
    p.vy += 0.48; const prevB = p.y + p.h; p.x = Math.max(20, p.x + p.vx); p.y += p.vy;
    for (const d of this.decks) {
      if (p.x + p.w > d.x && p.x < d.x + d.w && p.vy >= 0 && prevB <= d.y + 12 && p.y + p.h >= d.y) { p.y = d.y - p.h; p.vy = 0; p.jumps = 2; }
    }
    for (const c of this.coins) if (!c.collected && Math.hypot(p.x + p.w / 2 - c.x, p.y + p.h / 2 - c.y) < 26) { c.collected = true; this.score += 100; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.coin(); }
    if (p.y > h + 50) { this.running = false; if (this.sound) this.sound.impact(); if (this.onGameOver) this.onGameOver(this.score); return; }
    this.cameraX = Math.max(0, p.x - 260);
    this.score = Math.max(this.score, Math.floor(p.x * 0.25)); if (this.onScore) this.onScore(this.score);
    if (p.x >= this.goalX) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0369a1'; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.translate(-this.cameraX, 0);
    for (const d of this.decks) { ctx.fillStyle = '#78350f'; ctx.fillRect(d.x, d.y, d.w, d.h); }
    ctx.fillStyle = '#fde047'; for (const c of this.coins) if (!c.collected) { ctx.beginPath(); ctx.arc(c.x, c.y, 8, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ef4444'; ctx.fillRect(this.goalX, 320, 26, 60);
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(this.pirate.x, this.pirate.y, this.pirate.w, this.pirate.h);
    ctx.restore();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: PIRATE JUMP ADVENTURE`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`PROGRESS: ${Math.min(100, Math.floor((this.pirate.x / this.goalX) * 100))}%  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
