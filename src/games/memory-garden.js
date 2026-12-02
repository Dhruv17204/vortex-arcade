// 119 — Memory Garden: Botanical Tile Pair Matching (30 Stages)
export class MemoryGarden {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.cards = []; this.selected = 0; this.first = null;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleClick = this.handleClick.bind(this);
  }
  getControls() { return 'A/D/W/S: Select Tile | Space / Click: Flip Botanical Pair | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.selected = 0; this.first = null;
    const cols = ['#f43f5e', '#38bdf8', '#facc15', '#34d399'];
    const pairs = [0, 0, 1, 1, 2, 2, 3, 3];
    this.cards = pairs.map((kind, i) => ({ kind, color: cols[kind], x: 240 + (i % 4) * 150, y: 200 + Math.floor(i / 4) * 140, open: false, matched: false }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.canvas?.addEventListener('click', this.handleClick); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.canvas?.removeEventListener('click', this.handleClick); this.listenersAttached = false; }
  flip(idx) {
    const c = this.cards[idx]; if (!c || c.matched || c.open) return;
    c.open = true; if (this.sound) this.sound.hit();
    if (this.first === null) { this.first = idx; }
    else {
      const a = this.cards[this.first];
      if (a.kind === c.kind) { a.matched = true; c.matched = true; this.score += 250; if (this.sound) this.sound.coin(); }
      else { const f = this.first; setTimeout(() => { a.open = false; c.open = false; }, 350); void f; }
      this.first = null;
      if (this.onScore) this.onScore(this.score);
      if (this.cards.every(x => x.matched)) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
    }
  }
  handleClick(e) {
    if (!this.running || this.paused) return;
    const r = this.canvas.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / r.width) * 960, my = ((e.clientY - r.top) / r.height) * 540;
    for (let i = 0; i < this.cards.length; i++) if (Math.abs(mx - this.cards[i].x) < 42 && Math.abs(my - this.cards[i].y) < 42) { this.selected = i; this.flip(i); break; }
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.selected = (this.selected + 7) % 8;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') this.selected = (this.selected + 1) % 8;
    if (e.code === 'KeyW' || e.code === 'ArrowUp') this.selected = (this.selected + 4) % 8;
    if (e.code === 'KeyS' || e.code === 'ArrowDown') this.selected = (this.selected + 4) % 8;
    if (e.code === 'Space' || e.code === 'Enter') this.flip(this.selected);
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#064e3b'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < this.cards.length; i++) {
      const c = this.cards[i];
      ctx.fillStyle = (c.open || c.matched) ? c.color : (i === this.selected ? '#0284c7' : '#1e293b');
      ctx.fillRect(c.x - 36, c.y - 36, 72, 72);
    }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: MEMORY GARDEN`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`MATCHED: ${this.cards.filter(c => c.matched).length}/8  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
