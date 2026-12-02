// 106 — Mirror Maze: Rotating Mirror Laser Optics Puzzle (30 Stages)
export class MirrorMaze {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.mirrors = []; this.beam = []; this.target = { x: 820, y: 120 };
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleMouseDown = this.handleMouseDown.bind(this);
  }
  getControls() { return 'Click Mirror / 1-3: Rotate Mirror | Space: Fire Laser Pulse | P: Pause | R: Restart'; }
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
    this.mirrors = [
      { x: 320, y: 380, angle: 0 }, // 0 = '/', 1 = '\'
      { x: 320, y: 140, angle: 1 },
      { x: 640, y: 140, angle: 0 }
    ];
    this.target = { x: 640, y: 420 };
    this.traceLaser();
  }
  rotateMirror(i) {
    if (!this.mirrors[i]) return;
    this.mirrors[i].angle = 1 - this.mirrors[i].angle;
    if (this.sound) this.sound.click();
    this.traceLaser();
  }
  traceLaser() {
    this.beam = [{ x: 100, y: 380 }];
    let x = 100, y = 380, dx = 1, dy = 0, hitTarget = false;
    for (let step = 0; step < 6; step++) {
      let bestT = 900, hitM = null;
      for (const m of this.mirrors) {
        const t = dx !== 0 ? (m.x - x) / dx : (m.y - y) / dy;
        const ox = x + dx * t, oy = y + dy * t;
        if (t > 5 && t < bestT && Math.hypot(ox - m.x, oy - m.y) < 12) { bestT = t; hitM = m; }
      }
      const tt = dx !== 0 ? (this.target.x - x) / dx : (this.target.y - y) / dy;
      if (tt > 5 && tt < bestT && Math.hypot(x + dx * tt - this.target.x, y + dy * tt - this.target.y) < 20) {
        this.beam.push({ x: this.target.x, y: this.target.y }); hitTarget = true; break;
      }
      if (!hitM) { this.beam.push({ x: x + dx * 800, y: y + dy * 800 }); break; }
      x = hitM.x; y = hitM.y; this.beam.push({ x, y });
      if (hitM.angle === 0) { const ndx = -dy, ndy = -dx; dx = ndx; dy = ndy; }
      else { const ndx = dy, ndy = dx; dx = ndx; dy = ndy; }
    }
    if (hitTarget && this.running) {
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
    this.mirrors.forEach((m, i) => { if (Math.hypot(mx - m.x, my - m.y) < 34) this.rotateMirror(i); });
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code === 'Digit1') this.rotateMirror(0);
    else if (e.code === 'Digit2') this.rotateMirror(1);
    else if (e.code === 'Digit3') this.rotateMirror(2);
    else if (e.code === 'Space') { e.preventDefault(); this.traceLaser(); if (this.sound) this.sound.laser(); }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {}
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 4; ctx.beginPath();
    this.beam.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y))); ctx.stroke();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.target.x, this.target.y, 18, 0, Math.PI * 2); ctx.fill();
    for (const m of this.mirrors) {
      ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 6; ctx.beginPath();
      if (m.angle === 0) { ctx.moveTo(m.x - 18, m.y + 18); ctx.lineTo(m.x + 18, m.y - 18); }
      else { ctx.moveTo(m.x - 18, m.y - 18); ctx.lineTo(m.x + 18, m.y + 18); }
      ctx.stroke();
    }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: MIRROR MAZE`, 20, 30);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
