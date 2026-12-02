// 356 — Empire of Islands: Archipelago Expansion & Naval Strategy (30 Stages)
export class EmpireOfIslands {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.gold = 120; this.islands = []; this.ships = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleMouseDown = this.handleMouseDown.bind(this);
  }
  getControls() { return 'Click Island / 1-4: Claim & Upgrade Island | Space: Sail Fleet | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.gold = 150;
    this.islands = [
      { x: 180, y: 270, owner: 'player', pop: 30 },
      { x: 420, y: 160, owner: 'neutral', pop: 20 },
      { x: 460, y: 380, owner: 'neutral', pop: 25 },
      { x: 760, y: 270, owner: 'rival', pop: 30 + this.currentLevel * 2 }
    ];
    this.ships = [];
  }
  launchFleet() {
    const src = this.islands.find(i => i.owner === 'player' && i.pop > 10);
    const tgt = this.islands.find(i => i.owner !== 'player');
    if (!src || !tgt) return;
    const send = Math.floor(src.pop / 2); src.pop -= send;
    this.ships.push({ x: src.x, y: src.y, tgt, count: send });
    if (this.sound) this.sound.click();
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
  handleMouseDown() { if (this.running && !this.paused) this.launchFleet(); }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code === 'Space') { e.preventDefault(); this.launchFleet(); }
    else if (e.code === 'Digit1' && this.gold >= 50) { this.gold -= 50; this.islands[0].pop += 15; if (this.sound) this.sound.coin(); }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    this.gold += 0.15;
    for (const isl of this.islands) if (isl.owner === 'player') isl.pop = Math.min(99, isl.pop + 0.04);
    for (let i = this.ships.length - 1; i >= 0; i--) {
      const s = this.ships[i], dx = s.tgt.x - s.x, dy = s.tgt.y - s.y, d = Math.hypot(dx, dy) || 1;
      s.x += (dx / d) * 3.8; s.y += (dy / d) * 3.8;
      if (d < 24) {
        s.tgt.pop -= s.count;
        if (s.tgt.pop <= 0) { s.tgt.owner = 'player'; s.tgt.pop = Math.abs(s.tgt.pop) + 10; this.score += 200; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.score(); }
        this.ships.splice(i, 1);
      }
    }
    if (this.islands.every(i => i.owner === 'player')) {
      this.running = false; if (this.sound) this.sound.levelUp();
      if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel);
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0369a1'; ctx.fillRect(0, 0, w, h);
    for (const isl of this.islands) {
      ctx.fillStyle = isl.owner === 'player' ? '#22c55e' : (isl.owner === 'rival' ? '#ef4444' : '#cbd5e1');
      ctx.beginPath(); ctx.arc(isl.x, isl.y, 42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a'; ctx.font = '800 16px "JetBrains Mono", monospace';
      ctx.fillText(String(Math.floor(isl.pop)), isl.x - 10, isl.y + 6);
    }
    ctx.fillStyle = '#fde047'; for (const s of this.ships) { ctx.beginPath(); ctx.arc(s.x, s.y, 7, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: EMPIRE OF ISLANDS`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`GOLD: ${Math.floor(this.gold)}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
