// 066 — Clockwork Kingdom: Automaton Blade & Steam-Bot Defense (30 Stages)
export class ClockworkKingdom {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.knight = { x: 480, y: 270, hp: 100, slash: 0 }; this.bots = []; this.cleared = 0; this.target = 10;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Move Automaton | Space: Gear Slash | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.cleared = 0; this.target = 8 + this.currentLevel * 2;
    this.knight = { x: 480, y: 270, hp: 100, slash: 0 };
    this.bots = Array.from({ length: 4 + Math.floor(this.currentLevel / 5) }, (_, i) => ({ x: i % 2 ? 40 : 920, y: 100 + i * 75, sp: 1.6 + this.currentLevel * 0.06 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true; if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Space' && !this.paused) {
      this.knight.slash = 12; if (this.sound) this.sound.shoot();
      for (const b of this.bots) {
        if (Math.hypot(b.x - this.knight.x, b.y - this.knight.y) < 88) {
          this.cleared++; this.score += 150; b.x = Math.random() < 0.5 ? 30 : 930; b.y = 80 + Math.random() * 400;
          if (this.sound) this.sound.impact();
        }
      }
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const k = this.knight; if (k.slash > 0) k.slash--;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) k.x = Math.max(40, k.x - 5);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) k.x = Math.min(920, k.x + 5);
    if (this.keys['KeyW'] || this.keys['ArrowUp']) k.y = Math.max(70, k.y - 5);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) k.y = Math.min(500, k.y + 5);
    for (const b of this.bots) {
      const d = Math.hypot(k.x - b.x, k.y - b.y) || 1;
      b.x += ((k.x - b.x) / d) * b.sp; b.y += ((k.y - b.y) / d) * b.sp;
      if (d < 24) { k.hp -= 1.2; if (this.sound && Math.random() < 0.08) this.sound.hit(); }
    }
    if (this.onScore) this.onScore(this.score);
    if (k.hp <= 0) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); }
    else if (this.cleared >= this.target) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#291d0e'; ctx.fillRect(0, 0, w, h);
    if (this.knight.slash > 0) { ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(this.knight.x, this.knight.y, 70, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(this.knight.x, this.knight.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ef4444'; for (const b of this.bots) ctx.fillRect(b.x - 12, b.y - 12, 24, 24);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: CLOCKWORK KINGDOM`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`HP: ${Math.max(0, Math.floor(this.knight.hp))}%  |  STEAM-BOTS: ${this.cleared}/${this.target}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
