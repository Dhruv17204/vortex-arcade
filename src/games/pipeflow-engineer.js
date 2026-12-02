// 116 — Pipeflow Engineer: Pressure Pipe Rotation Puzzle (30 Stages)
export class PipeflowEngineer {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.pipes = []; this.selected = 0;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleClick = this.handleClick.bind(this);
  }
  getControls() { return 'A/D: Select Pipe | Space / Click: Rotate Pipe 90° | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.selected = 0;
    const count = 4 + Math.floor(this.currentLevel / 8);
    this.pipes = Array.from({ length: count }, (_, i) => ({ x: 180 + i * (600 / Math.max(1, count - 1)), y: 270, rot: (i + this.currentLevel) % 2 ? 1 : 0 || 1 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.canvas?.addEventListener('click', this.handleClick); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.canvas?.removeEventListener('click', this.handleClick); this.listenersAttached = false; }
  rotatePipe(idx) {
    const p = this.pipes[idx]; if (!p) return;
    p.rot = (p.rot + 1) % 2; this.score += 100;
    if (this.sound) this.sound.hit();
    if (this.onScore) this.onScore(this.score);
    if (this.pipes.every(x => x.rot === 0)) {
      this.score += 500; if (this.onScore) this.onScore(this.score);
      this.running = false; if (this.sound) this.sound.levelUp();
      if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel);
    }
  }
  handleClick(e) {
    if (!this.running || this.paused) return;
    const r = this.canvas.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / r.width) * 960;
    let best = 0;
    for (let i = 1; i < this.pipes.length; i++) if (Math.abs(mx - this.pipes[i].x) < Math.abs(mx - this.pipes[best].x)) best = i;
    this.selected = best; this.rotatePipe(best);
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.selected = (this.selected - 1 + this.pipes.length) % this.pipes.length;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') this.selected = (this.selected + 1) % this.pipes.length;
    if (e.code === 'Space' || e.code === 'Enter') this.rotatePipe(this.selected);
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < this.pipes.length; i++) {
      const p = this.pipes[i]; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot * Math.PI / 2);
      ctx.fillStyle = i === this.selected ? '#38bdf8' : (p.rot === 0 ? '#10b981' : '#64748b');
      ctx.fillRect(-38, -12, 76, 24); ctx.restore();
    }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: PIPEFLOW ENGINEER`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`ALIGNED: ${this.pipes.filter(p => p.rot === 0).length}/${this.pipes.length}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
