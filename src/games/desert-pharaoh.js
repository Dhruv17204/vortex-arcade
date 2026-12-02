// 060 — Desert Pharaoh: Pyramid Relic Explorer & Scarab Vaults (30 Stages)
export class DesertPharaoh {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.player = { x: 480, y: 280, hp: 100, dir: 0 }; this.ankhs = []; this.scarabs = []; this.collected = 0; this.target = 6;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Explore Tomb | Space: Sun Pulse | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.collected = 0; this.target = 5 + Math.floor(this.currentLevel * 0.4);
    this.player = { x: 480, y: 280, hp: 100, pulse: 0 };
    this.ankhs = Array.from({ length: this.target }, () => ({ x: 90 + Math.random() * 780, y: 95 + Math.random() * 380, taken: false }));
    this.scarabs = Array.from({ length: 3 + Math.floor(this.currentLevel / 4) }, (_, i) => ({ x: 120 + i * 160, y: 120 + (i % 2) * 280, vx: (i % 2 ? 1 : -1) * (2.2 + this.currentLevel * 0.08), vy: 1.8 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true; if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause();
    else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Space' && this.player.pulse <= 0) {
      this.player.pulse = 25;
      for (const s of this.scarabs) if (Math.hypot(s.x - this.player.x, s.y - this.player.y) < 110) { s.vx *= -1.1; s.vy *= -1.1; s.x += (s.x - this.player.x) * 0.5; s.y += (s.y - this.player.y) * 0.5; this.score += 30; }
      if (this.sound) this.sound.shoot();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const p = this.player; if (p.pulse > 0) p.pulse--;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) p.x = Math.max(40, p.x - 4.4);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) p.x = Math.min(920, p.x + 4.4);
    if (this.keys['KeyW'] || this.keys['ArrowUp']) p.y = Math.max(70, p.y - 4.4);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) p.y = Math.min(500, p.y + 4.4);
    for (const a of this.ankhs) {
      if (!a.taken && Math.hypot(p.x - a.x, p.y - a.y) < 28) {
        a.taken = true; this.collected++; this.score += 150;
        if (this.sound) this.sound.coin();
      }
    }
    for (const s of this.scarabs) {
      s.x += s.vx; s.y += s.vy;
      if (s.x < 40 || s.x > 920) s.vx *= -1;
      if (s.y < 70 || s.y > 500) s.vy *= -1;
      if (Math.hypot(p.x - s.x, p.y - s.y) < 26) { p.hp -= 1.2; if (this.sound && Math.random() < 0.08) this.sound.hit(); }
    }
    if (this.onScore) this.onScore(this.score);
    if (p.hp <= 0) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); }
    else if (this.collected >= this.target) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#291d0e'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(217,119,6,0.18)'; ctx.lineWidth = 2;
    for (let x = 60; x < w; x += 80) { ctx.beginPath(); ctx.moveTo(x, 60); ctx.lineTo(x, h - 20); ctx.stroke(); }
    for (const a of this.ankhs) if (!a.taken) {
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(a.x, a.y - 6, 7, 0, Math.PI * 2); ctx.moveTo(a.x, a.y + 1); ctx.lineTo(a.x, a.y + 14); ctx.moveTo(a.x - 8, a.y + 6); ctx.lineTo(a.x + 8, a.y + 6); ctx.stroke();
    }
    for (const s of this.scarabs) { ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.ellipse(s.x, s.y, 13, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fca5a5'; ctx.fillRect(s.x - 4, s.y - 4, 8, 8); }
    if (this.player.pulse > 0) { ctx.strokeStyle = 'rgba(250,204,21,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(this.player.x, this.player.y, 110 - this.player.pulse * 3, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(this.player.x, this.player.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fef3c7'; ctx.beginPath(); ctx.moveTo(this.player.x - 10, this.player.y - 6); ctx.lineTo(this.player.x, this.player.y - 20); ctx.lineTo(this.player.x + 10, this.player.y - 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: DESERT PHARAOH`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`ANKHS: ${this.collected}/${this.target}  |  HP: ${Math.max(0, Math.floor(this.player.hp))}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
