// 057 — Pirate's Last Horizon: Naval Brigantine Sailing & Cannon Battles (30 Stages)
export class PiratesLastHorizon {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.ship = { x: 160, y: 270, angle: 0, hp: 100 }; this.rivals = []; this.balls = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Sail Vessel | Space: Broadside Cannons | P: Pause | R: Restart'; }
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
    this.ship = { x: 140, y: h / 2, angle: 0, hp: 100 }; this.balls = [];
    this.rivals = Array.from({ length: 3 + Math.floor(this.currentLevel / 5) }, (_, i) => ({
      x: 420 + i * 110, y: 100 + ((i * 120) % (h - 200)), hp: 40 + this.currentLevel * 4, vy: i % 2 === 0 ? 1.2 : -1.2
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
      e.preventDefault();
      this.balls.push({ x: this.ship.x, y: this.ship.y, vx: Math.cos(this.ship.angle) * 8, vy: Math.sin(this.ship.angle) * 8 });
      if (this.sound) this.sound.shoot();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.score = 0; this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const s = this.ship, w = this.canvas.width, h = this.canvas.height;
    let mx = ((this.keys['KeyD'] || this.keys['ArrowRight']) ? 1 : 0) - ((this.keys['KeyA'] || this.keys['ArrowLeft']) ? 1 : 0);
    let my = ((this.keys['KeyS'] || this.keys['ArrowDown']) ? 1 : 0) - ((this.keys['KeyW'] || this.keys['ArrowUp']) ? 1 : 0);
    if (mx || my) { s.angle = Math.atan2(my, mx); s.x = Math.max(30, Math.min(w - 30, s.x + mx * 3.6)); s.y = Math.max(30, Math.min(h - 30, s.y + my * 3.6)); }
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i]; b.x += b.vx; b.y += b.vy;
      if (b.x < 0 || b.x > w || b.y < 0 || b.y > h) { this.balls.splice(i, 1); continue; }
      for (let j = this.rivals.length - 1; j >= 0; j--) {
        if (Math.hypot(b.x - this.rivals[j].x, b.y - this.rivals[j].y) < 24) {
          this.rivals[j].hp -= 25; this.balls.splice(i, 1);
          if (this.rivals[j].hp <= 0) { this.rivals.splice(j, 1); this.score += 150; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.explosion(); }
          break;
        }
      }
    }
    for (const r of this.rivals) { r.y += r.vy; if (r.y < 70 || r.y > h - 70) r.vy *= -1; }
    if (this.rivals.length === 0) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0284c7'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#78350f';
    for (const r of this.rivals) { ctx.fillRect(r.x - 18, r.y - 12, 36, 24); ctx.fillStyle = '#ef4444'; ctx.fillRect(r.x - 8, r.y - 20, 16, 8); ctx.fillStyle = '#78350f'; }
    ctx.fillStyle = '#0f172a'; for (const b of this.balls) { ctx.beginPath(); ctx.arc(b.x, b.y, 5, 0, Math.PI * 2); ctx.fill(); }
    ctx.save(); ctx.translate(this.ship.x, this.ship.y); ctx.rotate(this.ship.angle);
    ctx.fillStyle = '#92400e'; ctx.fillRect(-18, -12, 36, 24); ctx.fillStyle = '#f8fafc'; ctx.fillRect(-4, -10, 10, 20); ctx.restore();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: PIRATE'S LAST HORIZON`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`RIVAL SHIPS: ${this.rivals.length}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
