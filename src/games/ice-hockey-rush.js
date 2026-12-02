// 159 — Ice Hockey Rush: Skating, Slapshot & Rink Goalie Arena (30 Stages)
export class IceHockeyRush {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.pGoals = 0; this.aiGoals = 0; this.keys = {};
    this.p1 = { x: 240, y: 270 }; this.ai = { x: 740, y: 270 }; this.puck = { x: 480, y: 270, vx: 0, vy: 0 };
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Skate | Space: Slapshot | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() { this.pGoals = 0; this.aiGoals = 0; this.score = 0; this.p1 = { x: 240, y: 270 }; this.ai = { x: 740, y: 270 }; this.puck = { x: 480, y: 270, vx: 0, vy: 0 }; }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (e.code === 'Space' && !this.paused && Math.hypot(this.puck.x - this.p1.x, this.puck.y - this.p1.y) < 44) {
      e.preventDefault(); const a = Math.atan2(this.puck.y - this.p1.y, this.puck.x - this.p1.x);
      this.puck.vx = Math.cos(a) * 10; this.puck.vy = Math.sin(a) * 10; if (this.sound) this.sound.batHit();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const w = this.canvas.width, h = this.canvas.height, p = this.p1, pk = this.puck;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) p.y = Math.max(70, p.y - 5);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) p.y = Math.min(h - 70, p.y + 5);
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) p.x = Math.max(70, p.x - 5);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) p.x = Math.min(w - 70, p.x + 5);
    const aiSp = 2.4 + this.currentLevel * 0.08;
    const dx = pk.x - this.ai.x, dy = pk.y - this.ai.y, d = Math.hypot(dx, dy) || 1;
    this.ai.x += (dx / d) * aiSp; this.ai.y += (dy / d) * aiSp;
    for (const sk of [p, this.ai]) { const dist = Math.hypot(pk.x - sk.x, pk.y - sk.y); if (dist < 22 && dist > 0) { pk.vx = ((pk.x - sk.x) / dist) * 6.5; pk.vy = ((pk.y - sk.y) / dist) * 6.5; } }
    pk.x += pk.vx; pk.y += pk.vy; pk.vx *= 0.99; pk.vy *= 0.99;
    if (pk.y < 60 || pk.y > h - 60) pk.vy *= -1;
    if (pk.x < 55) {
      if (pk.y > h / 2 - 60 && pk.y < h / 2 + 60) { this.aiGoals++; pk.x = w / 2; pk.y = h / 2; pk.vx = 0; pk.vy = 0; if (this.sound) this.sound.impact(); if (this.aiGoals >= 3) { this.running = false; if (this.onGameOver) this.onGameOver(this.score); } }
      else pk.vx *= -1;
    } else if (pk.x > w - 55) {
      if (pk.y > h / 2 - 60 && pk.y < h / 2 + 60) { this.pGoals++; this.score += 250; if (this.onScore) this.onScore(this.score); pk.x = w / 2; pk.y = h / 2; pk.vx = 0; pk.vy = 0; if (this.sound) this.sound.score(); if (this.pGoals >= 3) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); } }
      else pk.vx *= -1;
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#e0f2fe'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 4; ctx.strokeRect(55, 60, w - 110, h - 120);
    ctx.fillStyle = '#0284c7'; ctx.beginPath(); ctx.arc(this.p1.x, this.p1.y, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(this.ai.x, this.ai.y, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(this.puck.x, this.puck.y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: ICE HOCKEY RUSH (${this.pGoals}-${this.aiGoals})`, 20, 35);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
