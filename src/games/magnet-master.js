// 459 — Magnet Master: Polarity Attract/Repel Arcade (30 Stages)
export class MagnetMaster {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.targetScore = 500; this.keys = {};
    this.core = { x: 480, y: 270, attract: true }; this.orbs = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Move Magnet Core | Space: Toggle Attract / Repel | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, p) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetScore = (p && p.targetScore) || (500 + (this.currentLevel - 1) * 120); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.core = { x: 480, y: 270, attract: true };
    this.orbs = Array.from({ length: 8 }, (_, i) => ({ x: 140 + i * 95, y: 120 + (i % 2) * 260, mine: i % 4 === 0 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (e.code === 'Space' && !this.paused) { e.preventDefault(); this.core.attract = !this.core.attract; if (this.sound) this.sound.bounce(); }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const c = this.core, w = this.canvas.width, h = this.canvas.height;
    let mx = ((this.keys['KeyD'] || this.keys['ArrowRight']) ? 1 : 0) - ((this.keys['KeyA'] || this.keys['ArrowLeft']) ? 1 : 0);
    let my = ((this.keys['KeyS'] || this.keys['ArrowDown']) ? 1 : 0) - ((this.keys['KeyW'] || this.keys['ArrowUp']) ? 1 : 0);
    c.x = Math.max(40, Math.min(w - 40, c.x + mx * 4.5)); c.y = Math.max(70, Math.min(h - 40, c.y + my * 4.5));
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i], dx = c.x - o.x, dy = c.y - o.y, d = Math.hypot(dx, dy) || 1;
      if (d < 180) {
        const dir = c.attract ? 1 : -1;
        o.x += (dx / d) * dir * 2.2; o.y += (dy / d) * dir * 2.2;
      }
      if (d < 24) {
        this.orbs.splice(i, 1);
        if (o.mine) { this.running = false; if (this.sound) this.sound.impact(); if (this.onGameOver) this.onGameOver(this.score); return; }
        this.score += 125; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.coin();
        this.orbs.push({ x: 80 + Math.random() * (w - 160), y: 90 + Math.random() * (h - 180), mine: false });
        if (this.score >= this.targetScore) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); return; }
      }
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    for (const o of this.orbs) { ctx.fillStyle = o.mine ? '#ef4444' : '#fde047'; ctx.beginPath(); ctx.arc(o.x, o.y, 11, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = this.core.attract ? '#38bdf8' : '#f472b6'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(this.core.x, this.core.y, 50, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = this.core.attract ? '#38bdf8' : '#f472b6'; ctx.beginPath(); ctx.arc(this.core.x, this.core.y, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: MAGNET MASTER`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`MODE: ${this.core.attract ? 'ATTRACT' : 'REPEL'}  |  SCORE: ${this.score} / ${this.targetScore}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
