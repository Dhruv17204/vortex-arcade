// 056 — Crystal Caverns: Subterranean Cavern Exploration & Crystal Golems (30 Stages)
export class CrystalCaverns {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.player = { x: 90, y: 270, hp: 100, swing: 0, invuln: 0 }; this.crystals = []; this.golems = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Explore Cavern | Space: Pickaxe Strike | P: Pause | R: Restart'; }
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
    this.player = { x: 90, y: h / 2, hp: 100, swing: 0, invuln: 0 };
    this.crystals = Array.from({ length: 4 + Math.floor(this.currentLevel / 6) }, (_, i) => ({
      x: 180 + ((i * 170 + this.currentLevel * 29) % (w - 280)), y: 80 + ((i * 113) % (h - 160)), collected: false
    }));
    this.golems = Array.from({ length: 3 + Math.floor(this.currentLevel / 4) }, (_, i) => ({
      x: 320 + ((i * 150) % (w - 400)), y: 90 + ((i * 110) % (h - 180)), hp: 35 + this.currentLevel * 3, sp: 1.15 + this.currentLevel * 0.03
    }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (e.code === 'Space' && !this.paused) {
      e.preventDefault(); this.player.swing = 10; if (this.sound) this.sound.click();
      for (let i = this.golems.length - 1; i >= 0; i--) {
        if (Math.hypot(this.golems[i].x - this.player.x, this.golems[i].y - this.player.y) < 58) {
          this.golems[i].hp -= 25;
          if (this.golems[i].hp <= 0) { this.golems.splice(i, 1); this.score += 110; if (this.onScore) this.onScore(this.score); }
        }
      }
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.score = 0; this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const p = this.player, w = this.canvas.width, h = this.canvas.height;
    let mx = ((this.keys['KeyD'] || this.keys['ArrowRight']) ? 1 : 0) - ((this.keys['KeyA'] || this.keys['ArrowLeft']) ? 1 : 0);
    let my = ((this.keys['KeyS'] || this.keys['ArrowDown']) ? 1 : 0) - ((this.keys['KeyW'] || this.keys['ArrowUp']) ? 1 : 0);
    p.x = Math.max(24, Math.min(w - 24, p.x + mx * 4)); p.y = Math.max(24, Math.min(h - 24, p.y + my * 4));
    if (p.swing > 0) p.swing--; if (p.invuln > 0) p.invuln--;
    for (const c of this.crystals) {
      if (!c.collected && Math.hypot(c.x - p.x, c.y - p.y) < 26) { c.collected = true; this.score += 140; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.coin(); }
    }
    for (const g of this.golems) {
      const dx = p.x - g.x, dy = p.y - g.y, d = Math.hypot(dx, dy) || 1;
      g.x += (dx / d) * g.sp; g.y += (dy / d) * g.sp;
      if (d < 24 && p.invuln <= 0) { p.hp -= 16; p.invuln = 35; if (this.sound) this.sound.impact(); if (p.hp <= 0) { this.running = false; if (this.onGameOver) this.onGameOver(this.score); return; } }
    }
    if (this.crystals.every(c => c.collected)) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, p.hp >= 75 ? 3 : 2, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#17153b'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#38bdf8'; for (const c of this.crystals) if (!c.collected) { ctx.beginPath(); ctx.arc(c.x, c.y, 10, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#a855f7'; for (const g of this.golems) ctx.fillRect(g.x - 13, g.y - 13, 26, 26);
    ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(this.player.x, this.player.y, 14, 0, Math.PI * 2); ctx.fill();
    if (this.player.swing > 0) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(this.player.x, this.player.y, 38, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: CRYSTAL CAVERNS`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#38bdf8';
    ctx.fillText(`HP: ${this.player.hp}  |  CRYSTALS: ${this.crystals.filter(c => c.collected).length}/${this.crystals.length}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
