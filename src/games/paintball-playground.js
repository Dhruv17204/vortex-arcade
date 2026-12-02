// 419 — Paintball Playground: Arena Skirmish & Splat Tag (30 Stages)
export class PaintballPlayground {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.player = { x: 180, y: 270, hp: 100 }; this.balls = []; this.rivals = []; this.splats = 0; this.target = 8;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Move | Space: Fire Paintball | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.splats = 0; this.target = 6 + Math.floor(this.currentLevel * 0.4);
    this.player = { x: 180, y: 270, hp: 100 }; this.balls = [];
    this.rivals = Array.from({ length: 4 }, (_, i) => ({ x: 760, y: 120 + i * 95, vy: (i % 2 ? 1 : -1) * (2.2 + this.currentLevel * 0.08) }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true; if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Space' && !this.paused) { this.balls.push({ x: this.player.x + 18, y: this.player.y, vx: 11 }); if (this.sound) this.sound.shoot(); }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const p = this.player;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) p.y = Math.max(70, p.y - 5);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) p.y = Math.min(500, p.y + 5);
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) p.x = Math.max(50, p.x - 4.5);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) p.x = Math.min(480, p.x + 4.5);
    this.balls = this.balls.filter(b => b.x < 970);
    for (const b of this.balls) b.x += b.vx;
    for (const r of this.rivals) {
      r.y += r.vy; if (r.y < 90 || r.y > 480) r.vy *= -1;
      for (let j = this.balls.length - 1; j >= 0; j--) {
        if (Math.hypot(this.balls[j].x - r.x, this.balls[j].y - r.y) < 22) {
          this.balls.splice(j, 1); r.y = 100 + Math.random() * 360; this.splats++; this.score += 180;
          if (this.sound) this.sound.coin(); break;
        }
      }
    }
    if (this.onScore) this.onScore(this.score);
    if (this.splats >= this.target) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.player.x, this.player.y, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#facc15'; for (const b of this.balls) { ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#f43f5e'; for (const r of this.rivals) { ctx.beginPath(); ctx.arc(r.x, r.y, 15, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: PAINTBALL PLAYGROUND`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`SPLATS: ${this.splats}/${this.target}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
