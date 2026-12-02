// 208 — Jungle Recon: Canopy Stealth & Extraction Shooter (30 Stages)
export class JungleRecon {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.op = { x: 90, y: 270, hp: 100, angle: 0 }; this.hostiles = []; this.bullets = []; this.intel = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Recon Move | Space: Suppressed Rifle | P: Pause | R: Restart'; }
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
    this.op = { x: 90, y: h / 2, hp: 100, angle: 0 }; this.bullets = [];
    this.intel = Array.from({ length: 3 }, (_, i) => ({ x: 260 + i * 210, y: 120 + (i % 2) * 240, collected: false }));
    this.hostiles = Array.from({ length: 4 + Math.floor(this.currentLevel / 4) }, (_, i) => ({
      x: 340 + i * 110, y: 90 + ((i * 95) % (h - 180)), hp: 35 + this.currentLevel * 3, sp: 1.1 + this.currentLevel * 0.03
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
      e.preventDefault(); this.bullets.push({ x: this.op.x, y: this.op.y, vx: Math.cos(this.op.angle) * 10, vy: Math.sin(this.op.angle) * 10 });
      if (this.sound) this.sound.shoot();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.score = 0; this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const p = this.op, w = this.canvas.width, h = this.canvas.height;
    let mx = ((this.keys['KeyD'] || this.keys['ArrowRight']) ? 1 : 0) - ((this.keys['KeyA'] || this.keys['ArrowLeft']) ? 1 : 0);
    let my = ((this.keys['KeyS'] || this.keys['ArrowDown']) ? 1 : 0) - ((this.keys['KeyW'] || this.keys['ArrowUp']) ? 1 : 0);
    if (mx || my) { p.angle = Math.atan2(my, mx); p.x = Math.max(24, Math.min(w - 24, p.x + mx * 3.8)); p.y = Math.max(24, Math.min(h - 24, p.y + my * 3.8)); }
    for (const it of this.intel) if (!it.collected && Math.hypot(it.x - p.x, it.y - p.y) < 26) { it.collected = true; this.score += 150; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.coin(); }
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i]; b.x += b.vx; b.y += b.vy;
      if (b.x < 0 || b.x > w || b.y < 0 || b.y > h) { this.bullets.splice(i, 1); continue; }
      for (let j = this.hostiles.length - 1; j >= 0; j--) {
        if (Math.hypot(b.x - this.hostiles[j].x, b.y - this.hostiles[j].y) < 18) {
          this.hostiles[j].hp -= 25; this.bullets.splice(i, 1);
          if (this.hostiles[j].hp <= 0) { this.hostiles.splice(j, 1); this.score += 100; if (this.onScore) this.onScore(this.score); }
          break;
        }
      }
    }
    for (const hs of this.hostiles) {
      const dx = p.x - hs.x, dy = p.y - hs.y, d = Math.hypot(dx, dy) || 1;
      if (d < 220) { hs.x += (dx / d) * hs.sp; hs.y += (dy / d) * hs.sp; }
      if (d < 22) { p.hp -= 0.5; if (p.hp <= 0) { this.running = false; if (this.sound) this.sound.impact(); if (this.onGameOver) this.onGameOver(this.score); return; } }
    }
    if (this.intel.every(i => i.collected) && this.hostiles.length === 0) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#064e3b'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fde047'; for (const it of this.intel) if (!it.collected) ctx.fillRect(it.x - 8, it.y - 8, 16, 16);
    ctx.fillStyle = '#ef4444'; for (const hs of this.hostiles) { ctx.beginPath(); ctx.arc(hs.x, hs.y, 13, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff'; for (const b of this.bullets) { ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.op.x, this.op.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: JUNGLE RECON`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`HP: ${Math.ceil(this.op.hp)}  |  INTEL: ${this.intel.filter(i => i.collected).length}/3  |  FOES: ${this.hostiles.length}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
