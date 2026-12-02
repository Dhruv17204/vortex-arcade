// 416 — Word Duel Arena: Rapid-Fire Letter Tile Party Duel (30 Stages)
export class WordDuelArena {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.word = 'DUEL'; this.progress = 0; this.tiles = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleClick = this.handleClick.bind(this);
  }
  getControls() { return 'Space / Click Tile: Claim Letter Before Rival | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    const words = ['DUEL', 'ARENA', 'SPARK', 'BLITZ', 'CROWN', 'CLASH', 'SCORE', 'VICTOR'];
    this.word = words[(this.currentLevel - 1) % words.length];
    this.score = 0; this.progress = 0;
    this.tiles = this.word.split('').map((ch, i) => ({ ch, x: 220 + i * 105, y: 290, done: false }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.canvas?.addEventListener('click', this.handleClick); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.canvas?.removeEventListener('click', this.handleClick); this.listenersAttached = false; }
  claimNext() {
    const t = this.tiles[this.progress]; if (!t) return;
    t.done = true; this.progress++; this.score += 220;
    if (this.sound) this.sound.coin();
    if (this.onScore) this.onScore(this.score);
    if (this.progress >= this.tiles.length) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  handleClick() { if (this.running && !this.paused) this.claimNext(); }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Space' && !this.paused) this.claimNext();
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#1e1b4b'; ctx.fillRect(0, 0, w, h);
    for (const t of this.tiles) {
      ctx.fillStyle = t.done ? '#10b981' : '#334155'; ctx.fillRect(t.x - 32, t.y - 32, 64, 64);
      ctx.fillStyle = '#fff'; ctx.font = '800 26px "Syne", sans-serif'; ctx.fillText(t.ch, t.x - 10, t.y + 10);
    }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: WORD DUEL ARENA`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`WORD: ${this.word}  |  CLAIMED: ${this.progress}/${this.tiles.length}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
