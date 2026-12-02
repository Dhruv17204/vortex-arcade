// 109 — Orbital Puzzle: Planetary Orrery Ring Alignment (30 Stages)
export class OrbitalPuzzle {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.rings = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleMouseDown = this.handleMouseDown.bind(this);
  }
  getControls() { return 'Click Ring / 1-3 + Space: Align Planets into Target Zone | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0;
    this.rings = [
      { r: 80, step: 1, color: '#38bdf8' },
      { r: 135, step: 2, color: '#f472b6' },
      { r: 190, step: 3, color: '#34d399' }
    ];
  }
  rotateRing(i) {
    if (!this.rings[i]) return;
    this.rings[i].step = (this.rings[i].step + 1) % 4;
    if (this.sound) this.sound.click();
    if (this.rings.every(rg => rg.step === 0) && this.running) {
      this.score += 350; if (this.onScore) this.onScore(this.score);
      this.running = false; if (this.sound) this.sound.levelUp();
      if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel);
    }
  }
  attachListeners() {
    if (this.listenersAttached) return;
    window.addEventListener('keydown', this.handleKeyDown);
    if (this.canvas) this.canvas.addEventListener('mousedown', this.handleMouseDown);
    this.listenersAttached = true;
  }
  detachListeners() {
    if (!this.listenersAttached) return;
    window.removeEventListener('keydown', this.handleKeyDown);
    if (this.canvas) this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    this.listenersAttached = false;
  }
  handleMouseDown(e) {
    if (!this.canvas || !this.running || this.paused) return;
    const rect = this.canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / (rect.width || 1)) * this.canvas.width;
    const my = ((e.clientY - rect.top) / (rect.height || 1)) * this.canvas.height;
    const d = Math.hypot(mx - 480, my - 280);
    if (d < 105) this.rotateRing(0); else if (d < 160) this.rotateRing(1); else if (d < 220) this.rotateRing(2);
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code === 'Digit1') this.rotateRing(0);
    else if (e.code === 'Digit2') this.rotateRing(1);
    else if (e.code === 'Digit3') this.rotateRing(2);
    else if (e.code === 'Space') { e.preventDefault(); const idx = this.rings.findIndex(r => r.step !== 0); if (idx >= 0) this.rotateRing(idx); }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {}
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height, cx = 480, cy = 280;
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - 210); ctx.stroke();
    for (const rg of this.rings) {
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, rg.r, 0, Math.PI * 2); ctx.stroke();
      const ang = -Math.PI / 2 + rg.step * (Math.PI / 2);
      ctx.fillStyle = rg.color; ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * rg.r, cy + Math.sin(ang) * rg.r, 14, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: ORBITAL PUZZLE`, 20, 30);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
