// 103 — Gravity Switch: 4-Way Gravity Inversion Physics Puzzle (30 Stages)
export class GravitySwitch {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.flips = 0;
    this.grav = { x: 0, y: 0.42 };
    this.orb = { x: 90, y: 120, vx: 0, vy: 0, r: 14 };
    this.walls = []; this.spikes = []; this.cells = []; this.goal = { x: 860, y: 420, r: 22 };
    this.handleKeyDown = this.handleKeyDown.bind(this);
  }
  getControls() { return 'WASD / Arrows: Switch Gravity Direction | Space: Invert Gravity | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    const w = this.canvas ? this.canvas.width : 960, h = this.canvas ? this.canvas.height : 540;
    this.flips = 0; this.grav = { x: 0, y: 0.42 };
    this.orb = { x: 90, y: 120, vx: 0, vy: 0, r: 14 };
    this.goal = { x: w - 90, y: h - 90, r: 24 };
    this.walls = [
      { x: 240, y: 60, w: 30, h: 250 },
      { x: 480, y: 210, w: 30, h: 270 },
      { x: 700, y: 60, w: 30, h: 240 }
    ];
    this.spikes = Array.from({ length: 2 + Math.floor(this.currentLevel / 6) }, (_, i) => ({
      x: 330 + ((i * 180 + this.currentLevel * 23) % (w - 460)),
      y: h - 36, w: 34, h: 16
    }));
    this.cells = [
      { x: 180, y: h - 100, collected: false },
      { x: 380, y: 120, collected: false },
      { x: 600, y: h - 120, collected: false }
    ];
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.listenersAttached = false; }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    const g = 0.45;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') { this.grav = { x: 0, y: -g }; this.flips++; }
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') { this.grav = { x: 0, y: g }; this.flips++; }
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') { this.grav = { x: -g, y: 0 }; this.flips++; }
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') { this.grav = { x: g, y: 0 }; this.flips++; }
    else if (e.code === 'Space') { e.preventDefault(); this.grav = { x: -this.grav.x, y: -this.grav.y }; this.flips++; }
    else return;
    if (this.sound) this.sound.bounce();
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.score = 0; this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const w = this.canvas.width, h = this.canvas.height, o = this.orb;
    o.vx = Math.max(-9, Math.min(9, o.vx + this.grav.x));
    o.vy = Math.max(-9, Math.min(9, o.vy + this.grav.y));
    o.x += o.vx;
    if (o.x - o.r < 20) { o.x = 20 + o.r; o.vx *= -0.35; }
    if (o.x + o.r > w - 20) { o.x = w - 20 - o.r; o.vx *= -0.35; }
    for (const wl of this.walls) {
      if (o.x + o.r > wl.x && o.x - o.r < wl.x + wl.w && o.y + o.r > wl.y && o.y - o.r < wl.y + wl.h) {
        if (o.vx > 0) o.x = wl.x - o.r; else o.x = wl.x + wl.w + o.r;
        o.vx *= -0.35;
      }
    }
    o.y += o.vy;
    if (o.y - o.r < 60) { o.y = 60 + o.r; o.vy *= -0.35; }
    if (o.y + o.r > h - 20) { o.y = h - 20 - o.r; o.vy *= -0.35; }
    for (const wl of this.walls) {
      if (o.x + o.r > wl.x && o.x - o.r < wl.x + wl.w && o.y + o.r > wl.y && o.y - o.r < wl.y + wl.h) {
        if (o.vy > 0) o.y = wl.y - o.r; else o.y = wl.y + wl.h + o.r;
        o.vy *= -0.35;
      }
    }
    for (const c of this.cells) {
      if (!c.collected && Math.hypot(o.x - c.x, o.y - c.y) < o.r + 12) {
        c.collected = true; this.score += 150;
        if (this.onScore) this.onScore(this.score);
        if (this.sound) this.sound.coin();
      }
    }
    for (const sp of this.spikes) {
      if (o.x + o.r > sp.x && o.x - o.r < sp.x + sp.w && o.y + o.r > sp.y && o.y - o.r < sp.y + sp.h) {
        this.running = false; if (this.sound) this.sound.impact();
        if (this.onGameOver) this.onGameOver(this.score);
        return;
      }
    }
    if (Math.hypot(o.x - this.goal.x, o.y - this.goal.y) < o.r + this.goal.r) {
      this.running = false; this.score += 400;
      if (this.onScore) this.onScore(this.score);
      if (this.sound) this.sound.levelUp();
      if (this.onStageComplete) this.onStageComplete(this.score, this.flips <= 10 ? 3 : 2, this.currentLevel);
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0b1120'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 4; ctx.strokeRect(20, 60, w - 40, h - 80);
    ctx.fillStyle = '#475569';
    for (const wl of this.walls) ctx.fillRect(wl.x, wl.y, wl.w, wl.h);
    ctx.fillStyle = '#ef4444';
    for (const sp of this.spikes) ctx.fillRect(sp.x, sp.y, sp.w, sp.h);
    ctx.fillStyle = '#fde047';
    for (const c of this.cells) { if (!c.collected) { ctx.beginPath(); ctx.arc(c.x, c.y, 9, 0, Math.PI * 2); ctx.fill(); } }
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(this.goal.x, this.goal.y, this.goal.r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.orb.x, this.orb.y, this.orb.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel}/30: GRAVITY SWITCH`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#38bdf8';
    ctx.fillText(`FLIPS: ${this.flips}  |  CELLS: ${this.cells.filter(c => c.collected).length}/${this.cells.length}`, 20, 50);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
