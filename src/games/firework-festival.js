// 460 — Firework Festival: Rhythm Sky Detonation Arcade (30 Stages)
export class FireworkFestival {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.targetScore = 900; this.rockets = []; this.sparks = []; this.tick = 0;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleClick = this.handleClick.bind(this);
  }
  getControls() { return 'Click Rocket / Space: Detonate in Sky Zone | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.targetScore = 800 + this.currentLevel * 150;
    this.rockets = Array.from({ length: 3 }, (_, i) => ({ x: 220 + i * 240, y: 510, vy: -3.5 - i * 0.5, color: ['#f43f5e', '#38bdf8', '#facc15'][i] }));
    this.sparks = []; this.tick = 0;
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.canvas?.addEventListener('click', this.handleClick); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.canvas?.removeEventListener('click', this.handleClick); this.listenersAttached = false; }
  detonate(idx) {
    const r = this.rockets[idx]; if (!r) return;
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; this.sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * 4, vy: Math.sin(a) * 4, life: 30, color: r.color }); }
    this.score += r.y < 320 ? 150 : 60;
    r.y = 520; r.x = 120 + Math.random() * 720; r.vy = -3.4 - Math.random() * (1.8 + this.currentLevel * 0.08);
    if (this.sound) this.sound.coin();
  }
  handleClick(e) {
    if (!this.running || this.paused) return;
    const rect = this.canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * 960, my = ((e.clientY - rect.top) / rect.height) * 540;
    for (let i = 0; i < this.rockets.length; i++) if (Math.hypot(mx - this.rockets[i].x, my - this.rockets[i].y) < 42) { this.detonate(i); break; }
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause();
    else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Space' && !this.paused) {
      let best = 0;
      for (let i = 1; i < this.rockets.length; i++) if (this.rockets[i].y < this.rockets[best].y) best = i;
      this.detonate(best);
    }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    for (const r of this.rockets) {
      r.y += r.vy;
      if (r.y < 50) { r.y = 520; r.x = 120 + Math.random() * 720; }
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i]; s.x += s.vx; s.y += s.vy; s.life--;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }
    if (this.onScore) this.onScore(this.score);
    if (this.score >= this.targetScore) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(250,204,21,0.22)'; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(0, 260); ctx.lineTo(w, 260); ctx.stroke(); ctx.setLineDash([]);
    for (const r of this.rockets) { ctx.fillStyle = r.color; ctx.beginPath(); ctx.moveTo(r.x, r.y - 14); ctx.lineTo(r.x + 8, r.y + 10); ctx.lineTo(r.x - 8, r.y + 10); ctx.closePath(); ctx.fill(); }
    for (const s of this.sparks) { ctx.fillStyle = s.color; ctx.beginPath(); ctx.arc(s.x, s.y, 4, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: FIREWORK FESTIVAL`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`SCORE: ${this.score}/${this.targetScore}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
