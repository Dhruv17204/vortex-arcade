// 105 — Number Forge: Strategic 4x4 Tile Merging Puzzle (30 Stages)
export class NumberForge {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.targetTile = 64; this.grid = [];
    this.handleKeyDown = this.handleKeyDown.bind(this);
  }
  getControls() { return 'WASD / Arrows: Slide & Merge Tiles | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) {
    this.currentLevel = Math.max(1, Math.min(30, lvl || 1));
    this.targetTile = this.currentLevel >= 20 ? 512 : (this.currentLevel >= 10 ? 256 : (this.currentLevel >= 4 ? 128 : 64));
    this.setupStage();
  }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.grid = Array.from({ length: 4 }, () => Array(4).fill(0));
    this.spawnTile(); this.spawnTile();
  }
  spawnTile() {
    const empty = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (this.grid[r][c] === 0) empty.push([r, c]);
    if (empty.length === 0) return;
    const [r, c] = empty[Math.floor(Math.random() * empty.length)];
    this.grid[r][c] = Math.random() < 0.8 ? 2 : 4;
  }
  slideLine(line) {
    const nz = line.filter(v => v !== 0);
    for (let i = 0; i < nz.length - 1; i++) {
      if (nz[i] === nz[i + 1]) { nz[i] *= 2; this.score += nz[i]; nz.splice(i + 1, 1); }
    }
    while (nz.length < 4) nz.push(0);
    return nz;
  }
  move(dir) {
    const before = JSON.stringify(this.grid);
    if (dir === 'left' || dir === 'right') {
      for (let r = 0; r < 4; r++) {
        let row = [...this.grid[r]];
        if (dir === 'right') row.reverse();
        row = this.slideLine(row);
        if (dir === 'right') row.reverse();
        this.grid[r] = row;
      }
    } else {
      for (let c = 0; c < 4; c++) {
        let col = [this.grid[0][c], this.grid[1][c], this.grid[2][c], this.grid[3][c]];
        if (dir === 'down') col.reverse();
        col = this.slideLine(col);
        if (dir === 'down') col.reverse();
        for (let r = 0; r < 4; r++) this.grid[r][c] = col[r];
      }
    }
    if (JSON.stringify(this.grid) !== before) {
      this.spawnTile();
      if (this.onScore) this.onScore(this.score);
      if (this.sound) this.sound.click();
      let maxVal = 0;
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) maxVal = Math.max(maxVal, this.grid[r][c]);
      if (maxVal >= this.targetTile) {
        this.running = false; if (this.sound) this.sound.levelUp();
        if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel);
      }
    }
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.listenersAttached = false; }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.move('left');
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') this.move('right');
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') this.move('up');
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') this.move('down');
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {}
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height, cell = 92, bx = (w - cell * 4) / 2, by = 95;
    ctx.fillStyle = '#1c1917'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#292524'; ctx.fillRect(bx - 10, by - 10, cell * 4 + 20, cell * 4 + 20);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const v = this.grid[r][c], x = bx + c * cell + 4, y = by + r * cell + 4;
        ctx.fillStyle = v === 0 ? '#44403c' : (v >= 64 ? '#f59e0b' : (v >= 16 ? '#38bdf8' : '#d6d3d1'));
        ctx.fillRect(x, y, cell - 8, cell - 8);
        if (v > 0) { ctx.fillStyle = '#0f172a'; ctx.font = '800 24px "Syne", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(String(v), x + (cell - 8) / 2, y + 52); }
      }
    }
    ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel}/30: NUMBER FORGE`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#fde047';
    ctx.fillText(`TARGET TILE: ${this.targetTile}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
