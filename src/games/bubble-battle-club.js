// 407 — Bubble Battle Club: Competitive Bubble Pop Duel (Local AI, 30 Stages)
export class BubbleBattleClub {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.aiScore = 0; this.angle = -Math.PI / 2; this.shots = []; this.targets = [];
    this.handleKeyDown = this.handleKeyDown.bind(this);
  }
  getControls() { return 'A/D or Left/Right: Aim Cannon | Space: Fire Bubble | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.aiScore = 0; this.angle = -Math.PI / 2; this.shots = [];
    const cols = ['#ef4444', '#38bdf8', '#22c55e', '#fbbf24'];
    this.targets = Array.from({ length: 12 }, (_, i) => ({ x: 160 + (i % 6) * 110, y: 110 + Math.floor(i / 6) * 55, color: cols[i % 4] }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.listenersAttached = false; }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.angle = Math.max(-Math.PI + 0.3, this.angle - 0.12);
    else if (e.code === 'KeyD' || e.code === 'ArrowRight') this.angle = Math.min(-0.3, this.angle + 0.12);
    else if (e.code === 'Space') {
      e.preventDefault(); this.shots.push({ x: 480, y: 470, vx: Math.cos(this.angle) * 9, vy: Math.sin(this.angle) * 9 });
      if (this.sound) this.sound.bubble();
    }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i]; s.x += s.vx; s.y += s.vy;
      if (s.x < 20 || s.x > 940) s.vx *= -1;
      if (s.y < 0) { this.shots.splice(i, 1); continue; }
      for (let j = this.targets.length - 1; j >= 0; j--) {
        if (Math.hypot(s.x - this.targets[j].x, s.y - this.targets[j].y) < 28) {
          this.targets.splice(j, 1); this.shots.splice(i, 1);
          this.score += 100; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.score();
          break;
        }
      }
    }
    if (this.targets.length === 0) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    for (const t of this.targets) { ctx.fillStyle = t.color; ctx.beginPath(); ctx.arc(t.x, t.y, 18, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff'; for (const s of this.shots) { ctx.beginPath(); ctx.arc(s.x, s.y, 12, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(480, 470); ctx.lineTo(480 + Math.cos(this.angle) * 55, 470 + Math.sin(this.angle) * 55); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: BUBBLE BATTLE CLUB`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`REMAINING: ${this.targets.length}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
