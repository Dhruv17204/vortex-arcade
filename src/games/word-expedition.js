// 114 — Word Expedition: Rune Tile Word Builder (30 Stages)
export class WordExpedition {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.word = 'VORTEX'; this.progress = 0; this.tiles = []; this.selected = 0;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleClick = this.handleClick.bind(this);
  }
  getControls() { return 'A/D: Select Rune | Space / Click: Claim Next Letter | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    const words = ['ATLAS', 'QUEST', 'RELIC', 'VORTEX', 'COMPASS', 'TEMPLE', 'SUMMIT', 'CIPHER'];
    this.word = words[(this.currentLevel - 1) % words.length];
    this.score = 0; this.progress = 0; this.selected = 0;
    this.tiles = this.word.split('').map((ch, i) => ({ ch, x: 200 + i * 95, y: 300, done: false }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.canvas?.addEventListener('click', this.handleClick); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.canvas?.removeEventListener('click', this.handleClick); this.listenersAttached = false; }
  pick(idx) {
    const t = this.tiles[idx]; if (!t || t.done) return;
    if (idx === this.progress) {
      t.done = true; this.progress++; this.score += 200;
      if (this.sound) this.sound.coin();
      if (this.onScore) this.onScore(this.score);
      if (this.progress >= this.tiles.length) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
    } else if (this.sound) this.sound.hit();
  }
  handleClick(e) {
    if (!this.running || this.paused) return;
    const r = this.canvas.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / r.width) * 960;
    let best = 0;
    for (let i = 1; i < this.tiles.length; i++) if (Math.abs(mx - this.tiles[i].x) < Math.abs(mx - this.tiles[best].x)) best = i;
    this.selected = best; this.pick(best);
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.selected = (this.selected - 1 + this.tiles.length) % this.tiles.length;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') this.selected = (this.selected + 1) % this.tiles.length;
    if (e.code === 'Space' || e.code === 'Enter') this.pick(this.progress);
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < this.tiles.length; i++) {
      const t = this.tiles[i];
      ctx.fillStyle = t.done ? '#10b981' : (i === this.selected ? '#38bdf8' : '#334155');
      ctx.fillRect(t.x - 32, t.y - 32, 64, 64);
      ctx.fillStyle = '#fff'; ctx.font = '800 26px "Syne", sans-serif'; ctx.fillText(t.ch, t.x - 10, t.y + 10);
    }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: WORD EXPEDITION`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`WORD: ${this.word}  |  LETTERS: ${this.progress}/${this.tiles.length}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
