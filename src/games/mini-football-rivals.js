// 404 — Mini Football Rivals: 2v2 / Local AI Mini-Pitch Football (30 Stages)
export class MiniFootballRivals {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.blueGoals = 0; this.redGoals = 0; this.timer = 45 * 60; this.keys = {};
    this.p1 = { x: 240, y: 270 }; this.ai = { x: 720, y: 270 }; this.ball = { x: 480, y: 270, vx: 0, vy: 0 };
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Move Striker | Space: Power Kick | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.blueGoals = 0; this.redGoals = 0; this.score = 0; this.timer = 40 * 60;
    this.p1 = { x: 240, y: 270 }; this.ai = { x: 720, y: 270 }; this.ball = { x: 480, y: 270, vx: 0, vy: 0 };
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
      if (Math.hypot(this.ball.x - this.p1.x, this.ball.y - this.p1.y) < 42) {
        const ang = Math.atan2(this.ball.y - this.p1.y, this.ball.x - this.p1.x);
        this.ball.vx = Math.cos(ang) * 9.5; this.ball.vy = Math.sin(ang) * 9.5;
        if (this.sound) this.sound.bounce();
      }
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const w = this.canvas.width, h = this.canvas.height, p = this.p1, b = this.ball;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) p.y = Math.max(70, p.y - 4.5);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) p.y = Math.min(h - 70, p.y + 4.5);
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) p.x = Math.max(70, p.x - 4.5);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) p.x = Math.min(w - 70, p.x + 4.5);

    const aiSp = 2.2 + this.currentLevel * 0.08;
    const adx = b.x - this.ai.x, ady = b.y - this.ai.y, ad = Math.hypot(adx, ady) || 1;
    this.ai.x += (adx / ad) * aiSp; this.ai.y += (ady / ad) * aiSp;

    for (const pl of [p, this.ai]) {
      const d = Math.hypot(b.x - pl.x, b.y - pl.y);
      if (d < 24 && d > 0) { b.vx = ((b.x - pl.x) / d) * 6; b.vy = ((b.y - pl.y) / d) * 6; }
    }
    b.x += b.vx; b.y += b.vy; b.vx *= 0.985; b.vy *= 0.985;
    if (b.y < 60 || b.y > h - 60) b.vy *= -1;
    if (b.x < 55) {
      if (b.y > h / 2 - 65 && b.y < h / 2 + 65) { this.redGoals++; b.x = w / 2; b.y = h / 2; b.vx = 0; b.vy = 0; if (this.sound) this.sound.impact(); }
      else b.vx *= -1;
    } else if (b.x > w - 55) {
      if (b.y > h / 2 - 65 && b.y < h / 2 + 65) { this.blueGoals++; this.score += 250; if (this.onScore) this.onScore(this.score); b.x = w / 2; b.y = h / 2; b.vx = 0; b.vy = 0; if (this.sound) this.sound.score(); }
      else b.vx *= -1;
    }
    this.timer--;
    if (this.timer <= 0) {
      this.running = false;
      if (this.blueGoals >= this.redGoals) { if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
      else if (this.onGameOver) this.onGameOver(this.score);
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#15803d'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.strokeRect(55, 60, w - 110, h - 120);
    ctx.beginPath(); ctx.moveTo(w / 2, 60); ctx.lineTo(w / 2, h - 60); ctx.stroke();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.p1.x, this.p1.y, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(this.ai.x, this.ai.y, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(this.ball.x, this.ball.y, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel}/30: MINI FOOTBALL RIVALS`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText(`BLUE ${this.blueGoals} - ${this.redGoals} RED  |  TIME: ${Math.ceil(this.timer / 60)}S`, 20, 50);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
