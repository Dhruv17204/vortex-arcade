// 059 — The Last Guardian: Forest Sanctuary Defense vs Mechanical Creatures (30 Stages)
export class TheLastGuardian {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.warden = { x: 140, y: 270, hp: 100, angle: 0 }; this.bots = []; this.arrows = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Move Warden | Space: Spirit Bow | P: Pause | R: Restart'; }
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
    this.warden = { x: 140, y: h / 2, hp: 100, angle: 0 }; this.arrows = [];
    this.bots = Array.from({ length: 5 + Math.floor(this.currentLevel / 3) }, (_, i) => ({
      x: 440 + ((i * 100) % (w - 500)), y: 80 + ((i * 95) % (h - 160)), hp: 35 + this.currentLevel * 3, sp: 1.15 + this.currentLevel * 0.03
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
      e.preventDefault(); this.arrows.push({ x: this.warden.x, y: this.warden.y, vx: Math.cos(this.warden.angle) * 10, vy: Math.sin(this.warden.angle) * 10 });
      if (this.sound) this.sound.shoot();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.score = 0; this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const p = this.warden, w = this.canvas.width, h = this.canvas.height;
    let mx = ((this.keys['KeyD'] || this.keys['ArrowRight']) ? 1 : 0) - ((this.keys['KeyA'] || this.keys['ArrowLeft']) ? 1 : 0);
    let my = ((this.keys['KeyS'] || this.keys['ArrowDown']) ? 1 : 0) - ((this.keys['KeyW'] || this.keys['ArrowUp']) ? 1 : 0);
    if (mx || my) { p.angle = Math.atan2(my, mx); p.x = Math.max(24, Math.min(w - 24, p.x + mx * 4)); p.y = Math.max(24, Math.min(h - 24, p.y + my * 4)); }
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const a = this.arrows[i]; a.x += a.vx; a.y += a.vy;
      if (a.x < 0 || a.x > w || a.y < 0 || a.y > h) { this.arrows.splice(i, 1); continue; }
      for (let j = this.bots.length - 1; j >= 0; j--) {
        if (Math.hypot(a.x - this.bots[j].x, a.y - this.bots[j].y) < 18) {
          this.bots[j].hp -= 25; this.arrows.splice(i, 1);
          if (this.bots[j].hp <= 0) { this.bots.splice(j, 1); this.score += 100; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.score(); }
          break;
        }
      }
    }
    for (const b of this.bots) {
      const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1;
      b.x += (dx / d) * b.sp; b.y += (dy / d) * b.sp;
      if (d < 22) { p.hp -= 0.4; if (p.hp <= 0) { this.running = false; if (this.sound) this.sound.impact(); if (this.onGameOver) this.onGameOver(this.score); return; } }
    }
    if (this.bots.length === 0) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#064e3b'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#94a3b8'; for (const b of this.bots) ctx.fillRect(b.x - 13, b.y - 13, 26, 26);
    ctx.fillStyle = '#fde047'; for (const a of this.arrows) { ctx.beginPath(); ctx.arc(a.x, a.y, 4, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#34d399'; ctx.beginPath(); ctx.arc(this.warden.x, this.warden.y, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: THE LAST GUARDIAN`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`HP: ${Math.ceil(this.warden.hp)}  |  MECHS: ${this.bots.length}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
