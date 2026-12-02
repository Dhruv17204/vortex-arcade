// 055 — Dragonbound Legacy: Dragon Rider Highland Aerial Combat (30 Stages)
export class DragonboundLegacy {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.drake = { x: 140, y: 270, hp: 100, fireCd: 0 };
    this.flames = []; this.beasts = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Fly Dragon | Space: Flame Breath | P: Pause | R: Restart'; }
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
    this.drake = { x: 130, y: h / 2, hp: 100, fireCd: 0 };
    this.flames = [];
    const n = 5 + Math.floor(this.currentLevel * 0.5);
    this.beasts = Array.from({ length: n }, (_, i) => ({
      x: w - 60 + i * 75, y: 80 + ((i * 107 + this.currentLevel * 31) % (h - 160)),
      hp: 30 + this.currentLevel * 3, speed: 1.5 + this.currentLevel * 0.04
    }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (e.code === 'Space' && !this.paused && this.drake.fireCd <= 0) {
      e.preventDefault(); this.drake.fireCd = 14;
      this.flames.push({ x: this.drake.x + 24, y: this.drake.y, vx: 9.5 });
      if (this.sound) this.sound.shoot();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.score = 0; this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const d = this.drake, w = this.canvas.width, h = this.canvas.height;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) d.y = Math.max(40, d.y - 4.5);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) d.y = Math.min(h - 40, d.y + 4.5);
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) d.x = Math.max(40, d.x - 4.5);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) d.x = Math.min(w - 100, d.x + 4.5);
    if (d.fireCd > 0) d.fireCd--;
    for (let i = this.flames.length - 1; i >= 0; i--) {
      const f = this.flames[i]; f.x += f.vx;
      if (f.x > w) { this.flames.splice(i, 1); continue; }
      for (let j = this.beasts.length - 1; j >= 0; j--) {
        if (Math.hypot(f.x - this.beasts[j].x, f.y - this.beasts[j].y) < 24) {
          this.beasts[j].hp -= 25; this.flames.splice(i, 1);
          if (this.beasts[j].hp <= 0) { this.beasts.splice(j, 1); this.score += 120; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.score(); }
          break;
        }
      }
    }
    for (let i = this.beasts.length - 1; i >= 0; i--) {
      this.beasts[i].x -= this.beasts[i].speed;
      if (Math.hypot(this.beasts[i].x - d.x, this.beasts[i].y - d.y) < 28) {
        d.hp -= 20; this.beasts.splice(i, 1); if (this.sound) this.sound.impact();
        if (d.hp <= 0) { this.running = false; if (this.onGameOver) this.onGameOver(this.score); return; }
      } else if (this.beasts[i].x < -30) this.beasts[i].x = w + 30;
    }
    if (this.beasts.length === 0) {
      this.running = false; this.score += 300; if (this.onScore) this.onScore(this.score);
      if (this.sound) this.sound.levelUp();
      if (this.onStageComplete) this.onStageComplete(this.score, d.hp >= 75 ? 3 : 2, this.currentLevel);
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#1e3a5f'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(240, 320); ctx.lineTo(520, h); ctx.lineTo(760, 290); ctx.lineTo(w, h); ctx.fill();
    ctx.fillStyle = '#f97316'; for (const f of this.flames) { ctx.beginPath(); ctx.arc(f.x, f.y, 7, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#a855f7'; for (const b of this.beasts) { ctx.beginPath(); ctx.arc(b.x, b.y, 16, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.moveTo(this.drake.x + 22, this.drake.y); ctx.lineTo(this.drake.x - 16, this.drake.y - 14); ctx.lineTo(this.drake.x - 16, this.drake.y + 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel}/30: DRAGONBOUND LEGACY`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#fde047';
    ctx.fillText(`HP: ${this.drake.hp}  |  FOES: ${this.beasts.length}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
