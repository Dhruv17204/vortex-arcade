// 111 — Magnetic Logic: Polarity Node & Metal Core Puzzle (30 Stages)
export class MagneticLogic {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.polarity = 1;
    this.cursor = { x: 480, y: 270 }; this.cores = []; this.pads = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleClick = this.handleClick.bind(this);
  }
  getControls() { return 'WASD/Arrows: Move Magnet | Space: Flip N/S Polarity | Click: Pulse Pull | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.polarity = 1; this.cursor = { x: 480, y: 270 };
    const n = 3 + Math.floor(this.currentLevel / 5);
    this.cores = Array.from({ length: n }, (_, i) => ({ x: 180 + i * 110, y: 160 + (i % 2) * 180, locked: false }));
    this.pads = Array.from({ length: n }, (_, i) => ({ x: 760 - i * 80, y: 160 + ((i + 1) % 2) * 200 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.canvas?.addEventListener('click', this.handleClick); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.canvas?.removeEventListener('click', this.handleClick); this.listenersAttached = false; }
  handleClick(e) {
    if (!this.running || this.paused) return;
    const r = this.canvas.getBoundingClientRect();
    this.cursor.x = ((e.clientX - r.left) / r.width) * 960;
    this.cursor.y = ((e.clientY - r.top) / r.height) * 540;
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.cursor.x = Math.max(50, this.cursor.x - 24);
    if (e.code === 'KeyD' || e.code === 'ArrowRight') this.cursor.x = Math.min(910, this.cursor.x + 24);
    if (e.code === 'KeyW' || e.code === 'ArrowUp') this.cursor.y = Math.max(70, this.cursor.y - 24);
    if (e.code === 'KeyS' || e.code === 'ArrowDown') this.cursor.y = Math.min(490, this.cursor.y + 24);
    if (e.code === 'Space') { this.polarity *= -1; if (this.sound) this.sound.hit(); }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    let lockedCount = 0;
    for (let i = 0; i < this.cores.length; i++) {
      const c = this.cores[i];
      if (!c.locked) {
        const dx = this.cursor.x - c.x, dy = this.cursor.y - c.y, d = Math.hypot(dx, dy);
        if (d > 10 && d < 220) { c.x += (dx / d) * 2.5 * this.polarity; c.y += (dy / d) * 2.5 * this.polarity; }
        c.x = Math.max(40, Math.min(920, c.x)); c.y = Math.max(70, Math.min(500, c.y));
        for (const p of this.pads) {
          if (Math.hypot(c.x - p.x, c.y - p.y) < 28) { c.x = p.x; c.y = p.y; c.locked = true; this.score += 250; if (this.sound) this.sound.coin(); break; }
        }
      }
      if (c.locked) lockedCount++;
    }
    if (this.onScore) this.onScore(this.score);
    if (lockedCount === this.cores.length) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    for (const p of this.pads) { ctx.strokeStyle = '#34d399'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, 20, 0, Math.PI * 2); ctx.stroke(); }
    for (const c of this.cores) { ctx.fillStyle = c.locked ? '#34d399' : '#94a3b8'; ctx.beginPath(); ctx.arc(c.x, c.y, 13, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = this.polarity > 0 ? '#38bdf8' : '#f43f5e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(this.cursor.x, this.cursor.y, 22, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: MAGNETIC LOGIC`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`POLARITY: ${this.polarity > 0 ? 'ATTRACT (N)' : 'REPEL (S)'}  |  CORES: ${this.cores.filter(c => c.locked).length}/${this.cores.length}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
