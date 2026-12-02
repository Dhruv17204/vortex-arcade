// 455 — Stack Tower Rush: Precision Block Stacking Tower (30 Stages)
export class StackTowerRush {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.targetFloors = 8;
    this.blocks = []; this.active = null;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleMouseDown = this.handleMouseDown.bind(this);
  }
  getControls() { return 'Space / Click: Drop Moving Block Precisely | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetFloors = 6 + Math.floor(this.currentLevel / 2); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0;
    this.blocks = [{ x: 360, w: 240, y: 470, color: '#38bdf8' }];
    this.spawnNext();
  }
  spawnNext() {
    const top = this.blocks[this.blocks.length - 1];
    const colors = ['#f472b6', '#fbbf24', '#34d399', '#a78bfa', '#38bdf8'];
    this.active = {
      x: 200, w: top.w, y: top.y - 28,
      vx: 3.5 + this.currentLevel * 0.14,
      color: colors[this.blocks.length % colors.length]
    };
  }
  dropBlock() {
    if (!this.active || !this.running || this.paused) return;
    const prev = this.blocks[this.blocks.length - 1], cur = this.active;
    const left = Math.max(prev.x, cur.x), right = Math.min(prev.x + prev.w, cur.x + cur.w);
    const overlap = right - left;
    if (overlap <= 8) {
      this.running = false; if (this.sound) this.sound.impact();
      if (this.onGameOver) this.onGameOver(this.score);
      return;
    }
    this.blocks.push({ x: left, w: overlap, y: cur.y, color: cur.color });
    this.score += Math.round(overlap); if (this.onScore) this.onScore(this.score);
    if (this.sound) this.sound.click();
    if (this.blocks.length - 1 >= this.targetFloors) {
      this.running = false; if (this.sound) this.sound.levelUp();
      if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel);
    } else {
      this.spawnNext();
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
  handleMouseDown() { this.dropBlock(); }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (e.code === 'Space') { e.preventDefault(); this.dropBlock(); }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused || !this.active) return;
    const w = this.canvas.width;
    this.active.x += this.active.vx;
    if (this.active.x < 120 || this.active.x + this.active.w > w - 120) this.active.vx *= -1;
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    const camY = Math.max(0, (this.blocks.length - 8) * 28);
    ctx.save(); ctx.translate(0, camY);
    for (const b of this.blocks) { ctx.fillStyle = b.color; ctx.fillRect(b.x, b.y, b.w, 24); }
    if (this.active) { ctx.fillStyle = this.active.color; ctx.fillRect(this.active.x, this.active.y, this.active.w, 24); }
    ctx.restore();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel}/30: STACK TOWER RUSH`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#fde047';
    ctx.fillText(`FLOORS: ${this.blocks.length - 1} / ${this.targetFloors}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
