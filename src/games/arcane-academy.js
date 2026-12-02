// 065 — Arcane Academy: Spellcaster Apprentice vs Golems (30 Stages)
export class ArcaneAcademy {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.mage = { x: 480, y: 270, hp: 100 }; this.bolts = []; this.golems = []; this.cleared = 0; this.target = 10;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Move Mage | Space: Arcane Bolt Volley | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.cleared = 0; this.target = 8 + this.currentLevel * 2;
    this.mage = { x: 480, y: 270, hp: 100 }; this.bolts = [];
    this.golems = Array.from({ length: 4 + Math.floor(this.currentLevel / 5) }, (_, i) => ({ x: i % 2 ? 40 : 920, y: 90 + i * 80, sp: 1.5 + this.currentLevel * 0.06 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true; if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Space' && !this.paused) {
      for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) this.bolts.push({ x: this.mage.x, y: this.mage.y, vx: Math.cos(a) * 10, vy: Math.sin(a) * 10 });
      if (this.sound) this.sound.shoot();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const m = this.mage;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) m.x = Math.max(40, m.x - 4.8);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) m.x = Math.min(920, m.x + 4.8);
    if (this.keys['KeyW'] || this.keys['ArrowUp']) m.y = Math.max(70, m.y - 4.8);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) m.y = Math.min(500, m.y + 4.8);
    this.bolts = this.bolts.filter(b => b.x > 0 && b.x < 960 && b.y > 0 && b.y < 540);
    for (const b of this.bolts) { b.x += b.vx; b.y += b.vy; }
    for (const g of this.golems) {
      const d = Math.hypot(m.x - g.x, m.y - g.y) || 1;
      g.x += ((m.x - g.x) / d) * g.sp; g.y += ((m.y - g.y) / d) * g.sp;
      if (d < 25) { m.hp -= 1.2; if (this.sound && Math.random() < 0.08) this.sound.hit(); }
      for (let j = this.bolts.length - 1; j >= 0; j--) {
        if (Math.hypot(this.bolts[j].x - g.x, this.bolts[j].y - g.y) < 20) {
          this.bolts.splice(j, 1); g.x = Math.random() < 0.5 ? 30 : 930; g.y = 80 + Math.random() * 400;
          this.cleared++; this.score += 130; if (this.sound) this.sound.impact(); break;
        }
      }
    }
    if (this.onScore) this.onScore(this.score);
    if (m.hp <= 0) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); }
    else if (this.cleared >= this.target) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#1e1b4b'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.mage.x, this.mage.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c084fc'; for (const b of this.bolts) { ctx.beginPath(); ctx.arc(b.x, b.y, 5, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#f59e0b'; for (const g of this.golems) ctx.fillRect(g.x - 13, g.y - 13, 26, 26);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: ARCANE ACADEMY`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`HP: ${Math.max(0, Math.floor(this.mage.hp))}%  |  GOLEMS: ${this.cleared}/${this.target}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
