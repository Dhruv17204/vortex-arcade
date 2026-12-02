// 153 — Street Basketball Kings: Urban Court Shot-Timing & 1v1 (30 Stages)
export class StreetBasketballKings {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.rivalScore = 0; this.timer = 45 * 60; this.keys = {};
    this.player = { x: 260, y: 360, power: 0, charging: false };
    this.defender = { x: 540, y: 360, vy: 2.2 };
    this.ball = { x: 275, y: 350, vx: 0, vy: 0, inAir: false };
    this.hoop = { x: 820, y: 185 };
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Dribble | Space: Hold & Release Jump Shot | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.rivalScore = Math.floor(this.currentLevel / 3) * 2; this.timer = 40 * 60;
    this.player = { x: 240, y: 360, power: 0, charging: false };
    this.defender = { x: 560, y: 320, vy: 2 + this.currentLevel * 0.08 };
    this.ball = { x: 255, y: 350, vx: 0, vy: 0, inAir: false };
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (e.code === 'Space' && !this.paused && !this.ball.inAir) { e.preventDefault(); this.player.charging = true; }
  }
  handleKeyUp(e) {
    this.keys[e.code] = false;
    if (e.code === 'Space' && this.player.charging && !this.ball.inAir && this.running && !this.paused) {
      this.player.charging = false;
      const dx = this.hoop.x - this.player.x, dy = this.hoop.y - this.player.y;
      const mult = 0.7 + (this.player.power / 100) * 0.55;
      this.ball.vx = (dx / 45) * mult; this.ball.vy = -12.5 * mult + dy * 0.015; this.ball.inAir = true;
      this.player.power = 0;
      if (this.sound) this.sound.bounce();
    }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const p = this.player, b = this.ball;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) p.x = Math.max(80, p.x - 4);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) p.x = Math.min(720, p.x + 4);
    if (this.keys['KeyW'] || this.keys['ArrowUp']) p.y = Math.max(200, p.y - 3.5);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) p.y = Math.min(460, p.y + 3.5);
    if (p.charging) p.power = (p.power + 2.5) % 100;

    this.defender.y += this.defender.vy;
    if (this.defender.y < 180 || this.defender.y > 440) this.defender.vy *= -1;

    if (b.inAir) {
      b.x += b.vx; b.y += b.vy; b.vy += 0.38;
      if (Math.hypot(b.x - this.hoop.x, b.y - this.hoop.y) < 24) {
        const pts = p.x < 360 ? 3 : 2;
        this.score += pts * 100;
        if (this.onScore) this.onScore(this.score);
        if (this.sound) this.sound.score();
        b.inAir = false;
      } else if (b.y > 480 || b.x > 960) {
        b.inAir = false;
      }
    } else {
      b.x = p.x + 18; b.y = p.y - 8;
    }

    this.timer--;
    if (this.timer <= 0) {
      this.running = false;
      if (this.score > this.rivalScore * 100) {
        if (this.sound) this.sound.levelUp();
        if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel);
      } else {
        if (this.onGameOver) this.onGameOver(this.score);
      }
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#7c2d12'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d97706'; ctx.fillRect(60, 120, w - 120, h - 160);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.strokeRect(60, 120, w - 120, h - 160);
    ctx.fillStyle = '#e2e8f0'; ctx.fillRect(830, 135, 10, 140);
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(795, 185); ctx.lineTo(830, 185); ctx.stroke();

    ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.arc(this.defender.x, this.defender.y, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.player.x, this.player.y, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.arc(this.ball.x, this.ball.y, 10, 0, Math.PI * 2); ctx.fill();
    if (this.player.charging) {
      ctx.fillStyle = '#1e293b'; ctx.fillRect(this.player.x - 25, this.player.y - 36, 50, 8);
      ctx.fillStyle = '#22c55e'; ctx.fillRect(this.player.x - 25, this.player.y - 36, (this.player.power / 100) * 50, 8);
    }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel}/30: STREET BASKETBALL KINGS`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#fde047';
    ctx.fillText(`SCORE: ${this.score}  |  TARGET: ${this.rivalScore * 100}  |  CLOCK: ${Math.ceil(this.timer / 60)}S`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
