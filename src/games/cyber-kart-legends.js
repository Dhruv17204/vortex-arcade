// 010 — Cyber Kart Legends: Neon Kart Racing with Boost Pads & Drift Charges (30 Stages)
export class CyberKartLegends {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.distance = 0; this.targetDistance = 1800; this.keys = {};
    this.kart = { x: 480, y: 420, vx: 0, speed: 7, boost: 0 }; this.rivals = []; this.pads = []; this.scroll = 0;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'W/S: Throttle/Brake | A/D: Steer Kart | Space: Plasma Boost | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl, p) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.targetDistance = (p && p.targetDistance) || (1800 + (this.currentLevel - 1) * 150); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.distance = 0; this.score = 0; this.scroll = 0;
    this.kart = { x: 480, y: 420, vx: 0, speed: 7.5, boost: 100 };
    this.rivals = Array.from({ length: 4 }, (_, i) => ({ x: 290 + i * 115, y: -120 - i * 170, sp: 5.5 + i * 0.45, color: ['#f43f5e', '#fb923c', '#a855f7', '#ec4899'][i] }));
    this.pads = Array.from({ length: 3 }, (_, i) => ({ x: 300 + i * 170, y: -200 - i * 240 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) { this.keys[e.code] = true; if (!this.running) return; if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart(); }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const k = this.kart;
    const steer = (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) - (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0);
    k.vx = k.vx * 0.8 + steer * 1.4;
    k.x = Math.max(245, Math.min(715, k.x + k.vx));
    const boosting = this.keys['Space'] && k.boost > 0;
    if (boosting) k.boost = Math.max(0, k.boost - 1.2); else k.boost = Math.min(100, k.boost + 0.25);
    const targetSp = boosting ? 14.5 : (this.keys['KeyW'] || this.keys['ArrowUp'] ? 10.5 : (this.keys['KeyS'] || this.keys['ArrowDown'] ? 5 : 8 + this.currentLevel * 0.1));
    k.speed += (targetSp - k.speed) * 0.12;
    this.scroll = (this.scroll + k.speed * 1.6) % 60;
    for (const p of this.pads) {
      p.y += k.speed * 1.3;
      if (p.y > 580) { p.y = -160; p.x = 270 + Math.random() * 420; }
      if (Math.hypot(k.x - p.x, k.y - p.y) < 32) { k.boost = 100; k.speed = 15; this.score += 60; if (this.sound) this.sound.coin(); p.y = -220; }
    }
    for (const r of this.rivals) {
      r.y += k.speed - r.sp * 0.55;
      if (r.y > 580) { r.y = -110; r.x = 270 + Math.random() * 420; this.score += 80; }
      if (Math.hypot(k.x - r.x, k.y - r.y) < 32) { k.speed = 4.5; r.y = -150; if (this.sound) this.sound.impact(); }
    }
    this.distance += k.speed * 0.72; this.score += Math.floor(k.speed * 0.5);
    if (this.onScore) this.onScore(this.score);
    if (this.distance >= this.targetDistance) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  drawKart(x, y, color, vx = 0) {
    const { ctx } = this; ctx.save(); ctx.translate(x, y); ctx.rotate(vx * 0.03);
    ctx.fillStyle = '#0f172a'; ctx.fillRect(-19, -18, 6, 12); ctx.fillRect(13, -18, 6, 12); ctx.fillRect(-21, 6, 7, 14); ctx.fillRect(14, 6, 7, 14);
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(15, -6); ctx.lineTo(14, 18); ctx.lineTo(-14, 18); ctx.lineTo(-15, -6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e0f2fe'; ctx.beginPath(); ctx.arc(0, -2, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#090d1f'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#141b38'; ctx.fillRect(220, 0, 520, h);
    ctx.fillStyle = '#22d3ee'; ctx.fillRect(216, 0, 5, h); ctx.fillRect(739, 0, 5, h);
    ctx.fillStyle = 'rgba(34,211,238,0.22)';
    for (let y = this.scroll - 60; y < h; y += 60) { ctx.fillRect(390, y, 4, 28); ctx.fillRect(566, y, 4, 28); }
    for (const p of this.pads) { ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.moveTo(p.x, p.y - 16); ctx.lineTo(p.x + 18, p.y + 10); ctx.lineTo(p.x - 18, p.y + 10); ctx.closePath(); ctx.fill(); }
    for (const r of this.rivals) this.drawKart(r.x, r.y, r.color);
    this.drawKart(this.kart.x, this.kart.y, '#22d3ee', this.kart.vx);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: CYBER KART LEGENDS`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`DIST: ${Math.floor(this.distance)}/${this.targetDistance}M  |  BOOST: ${Math.floor(this.kart.boost)}%`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
