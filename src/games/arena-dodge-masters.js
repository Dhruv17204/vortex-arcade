// 410 — Arena Dodge Masters: Party Dodgeball Clash (30 Stages)
export class ArenaDodgeMasters {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.player = { x: 220, y: 270, hp: 100 }; this.rivals = []; this.balls = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Dodge | Space: Throw Dodgeball | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.player = { x: 200, y: 270, hp: 100 };
    this.rivals = Array.from({ length: 3 + Math.floor(this.currentLevel / 5) }, (_, i) => ({ x: 720, y: 120 + i * 95, vy: (i % 2 ? 1 : -1) * (2.2 + this.currentLevel * 0.08), hp: 2 }));
    this.balls = [];
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true; if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause();
    else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Space' && !this.paused) {
      this.balls.push({ x: this.player.x + 18, y: this.player.y, vx: 10, vy: 0, owner: 'p' });
      if (this.sound) this.sound.shoot();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const p = this.player;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) p.x = Math.max(50, p.x - 4.8);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) p.x = Math.min(450, p.x + 4.8);
    if (this.keys['KeyW'] || this.keys['ArrowUp']) p.y = Math.max(80, p.y - 4.8);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) p.y = Math.min(490, p.y + 4.8);
    for (const r of this.rivals) {
      r.y += r.vy; if (r.y < 85 || r.y > 485) r.vy *= -1;
      if (Math.random() < 0.018) this.balls.push({ x: r.x - 18, y: r.y, vx: -7.5 - this.currentLevel * 0.1, vy: (Math.random() - 0.5) * 2, owner: 'r' });
    }
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i]; b.x += b.vx; b.y += b.vy;
      if (b.x < 20 || b.x > 940 || b.y < 60 || b.y > 510) { this.balls.splice(i, 1); continue; }
      if (b.owner === 'r' && Math.hypot(b.x - p.x, b.y - p.y) < 20) {
        p.hp -= 20; this.balls.splice(i, 1); if (this.sound) this.sound.hit();
      } else if (b.owner === 'p') {
        for (let j = this.rivals.length - 1; j >= 0; j--) {
          if (Math.hypot(b.x - this.rivals[j].x, b.y - this.rivals[j].y) < 22) {
            this.balls.splice(i, 1); this.rivals[j].hp--; this.score += 150;
            if (this.rivals[j].hp <= 0) this.rivals.splice(j, 1);
            if (this.sound) this.sound.impact(); break;
          }
        }
      }
    }
    if (this.onScore) this.onScore(this.score);
    if (p.hp <= 0) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); }
    else if (this.rivals.length === 0) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#1e1b4b'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(480, 60); ctx.lineTo(480, h - 20); ctx.stroke();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.player.x, this.player.y, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f43f5e'; for (const r of this.rivals) { ctx.beginPath(); ctx.arc(r.x, r.y, 15, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#facc15'; for (const b of this.balls) { ctx.beginPath(); ctx.arc(b.x, b.y, 8, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: ARENA DODGE MASTERS`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`HP: ${this.player.hp}%  |  RIVALS: ${this.rivals.length}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
