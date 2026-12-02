// 406 — Battle Blocks: Territory Claiming Grid Arena (Local AI, 30 Stages)
export class BattleBlocks {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.timer = 20 * 60; this.keys = {};
    this.grid = []; this.p1 = { r: 2, c: 2 }; this.ai = { r: 5, c: 7, cd: 0 };
    this.handleKeyDown = this.handleKeyDown.bind(this);
  }
  getControls() { return 'WASD / Arrows: Claim Blocks | Space: Stamp 3x3 Wave | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.timer = 18 * 60; this.score = 0; this.p1 = { r: 2, c: 2 }; this.ai = { r: 5, c: 7, cd: 0 };
    this.grid = Array.from({ length: 8 }, () => Array(10).fill(0));
    this.grid[2][2] = 1; this.grid[5][7] = 2;
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.listenersAttached = false; }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code === 'KeyW' || e.code === 'ArrowUp') this.p1.r = Math.max(0, this.p1.r - 1);
    else if (e.code === 'KeyS' || e.code === 'ArrowDown') this.p1.r = Math.min(7, this.p1.r + 1);
    else if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.p1.c = Math.max(0, this.p1.c - 1);
    else if (e.code === 'KeyD' || e.code === 'ArrowRight') this.p1.c = Math.min(9, this.p1.c + 1);
    else if (e.code === 'Space') {
      e.preventDefault();
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const rr = this.p1.r + dr, cc = this.p1.c + dc;
        if (rr >= 0 && rr < 8 && cc >= 0 && cc < 10) this.grid[rr][cc] = 1;
      }
      if (this.sound) this.sound.score();
      return;
    } else return;
    this.grid[this.p1.r][this.p1.c] = 1; this.score += 20; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.click();
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    this.ai.cd--;
    if (this.ai.cd <= 0) {
      this.ai.cd = Math.max(8, 22 - Math.floor(this.currentLevel / 2));
      this.ai.r = Math.max(0, Math.min(7, this.ai.r + Math.floor(Math.random() * 3) - 1));
      this.ai.c = Math.max(0, Math.min(9, this.ai.c + Math.floor(Math.random() * 3) - 1));
      this.grid[this.ai.r][this.ai.c] = 2;
    }
    this.timer--;
    if (this.timer <= 0) {
      let c1 = 0, c2 = 0;
      for (let r = 0; r < 8; r++) for (let c = 0; c < 10; c++) { if (this.grid[r][c] === 1) c1++; else if (this.grid[r][c] === 2) c2++; }
      this.running = false;
      if (c1 >= c2) { if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score + c1 * 20, 3, this.currentLevel); }
      else if (this.onGameOver) this.onGameOver(this.score);
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height, cell = 48, bx = (w - cell * 10) / 2, by = 90;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 10; c++) {
      ctx.fillStyle = this.grid[r][c] === 1 ? '#38bdf8' : (this.grid[r][c] === 2 ? '#ef4444' : '#1e293b');
      ctx.fillRect(bx + c * cell + 2, by + r * cell + 2, cell - 4, cell - 4);
    }
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3; ctx.strokeRect(bx + this.p1.c * cell + 3, by + this.p1.r * cell + 3, cell - 6, cell - 6);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: BATTLE BLOCKS`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#fde047';
    ctx.fillText(`TIME: ${Math.ceil(this.timer / 60)}S  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
