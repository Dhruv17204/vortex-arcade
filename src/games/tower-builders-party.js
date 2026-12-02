// 413 — Tower Builders Party: Swaying Block Stacking Duel (30 Stages)
export class TowerBuildersParty {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.targetBlocks = 8;
    this.blocks = []; this.swing = { x: 480, vx: 4 };
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleClick = this.handleClick.bind(this);
  }
  getControls() { return 'Space / Click: Drop Tower Block | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.targetBlocks = 6 + Math.floor(this.currentLevel * 0.4);
    this.blocks = [{ x: 480, y: 460, w: 180 }];
    this.swing = { x: 280, vx: 4 + this.currentLevel * 0.12 };
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.canvas?.addEventListener('click', this.handleClick); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.canvas?.removeEventListener('click', this.handleClick); this.listenersAttached = false; }
  dropBlock() {
    const top = this.blocks[this.blocks.length - 1];
    const diff = Math.abs(this.swing.x - top.x);
    if (diff > top.w) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); return; }
    const newW = Math.max(40, top.w - diff * 0.4);
    this.blocks.push({ x: this.swing.x, y: top.y - 28, w: newW });
    this.score += 180; if (this.sound) this.sound.coin();
    if (this.onScore) this.onScore(this.score);
    if (this.blocks.length - 1 >= this.targetBlocks) {
      this.running = false; if (this.sound) this.sound.levelUp();
      if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel);
    }
  }
  handleClick() { if (this.running && !this.paused) this.dropBlock(); }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Space' && !this.paused) this.dropBlock();
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    this.swing.x += this.swing.vx;
    if (this.swing.x < 180 || this.swing.x > 780) this.swing.vx *= -1;
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < this.blocks.length; i++) {
      const b = this.blocks[i]; ctx.fillStyle = i === 0 ? '#64748b' : '#38bdf8';
      ctx.fillRect(b.x - b.w / 2, b.y, b.w, 24);
    }
    const top = this.blocks[this.blocks.length - 1];
    ctx.fillStyle = '#facc15'; ctx.fillRect(this.swing.x - top.w / 2, top.y - 44, top.w, 24);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: TOWER BUILDERS PARTY`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`FLOORS: ${this.blocks.length - 1}/${this.targetBlocks}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
