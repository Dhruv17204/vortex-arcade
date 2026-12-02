// 363 — Pirate Fleet Command: Harbor Cannons & Armada Defense (30 Stages)
export class PirateFleetCommand {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.doubloons = 160; this.portHp = 100; this.waves = 10;
    this.ships = []; this.pirates = []; this.balls = []; this.tick = 0;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleClick = this.handleClick.bind(this);
  }
  getControls() { return 'Click / 1: Deploy Gunboat (60d) | Space: Broadside Volley | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.doubloons = 160; this.portHp = 100; this.waves = 8 + this.currentLevel * 2;
    this.ships = [{ x: 220, y: 270, cd: 0 }];
    this.pirates = [{ x: 920, y: 270, hp: 30, sp: 1.4 + this.currentLevel * 0.05 }];
    this.balls = []; this.tick = 0;
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.canvas?.addEventListener('click', this.handleClick); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.canvas?.removeEventListener('click', this.handleClick); this.listenersAttached = false; }
  deploy(x, y) {
    if (this.doubloons < 60) return;
    this.doubloons -= 60; this.ships.push({ x, y, cd: 0 });
    if (this.sound) this.sound.coin();
  }
  handleClick(e) {
    if (!this.running || this.paused) return;
    const r = this.canvas.getBoundingClientRect();
    this.deploy(((e.clientX - r.left) / r.width) * 960, ((e.clientY - r.top) / r.height) * 540);
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Digit1') this.deploy(240 + (this.ships.length * 70) % 300, 150 + (this.ships.length % 3) * 110);
    else if (e.code === 'Space' && !this.paused) { for (const p of this.pirates) p.hp -= 16; if (this.sound) this.sound.shoot(); }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    this.tick++;
    if (this.tick % 85 === 0 && this.waves > 0) {
      this.waves--; this.pirates.push({ x: 940, y: 120 + Math.random() * 300, hp: 28 + this.currentLevel * 3, sp: 1.4 + this.currentLevel * 0.05 });
    }
    for (const s of this.ships) {
      if (s.cd > 0) s.cd--;
      else if (this.pirates.length > 0) {
        const p = this.pirates[0], d = Math.hypot(p.x - s.x, p.y - s.y) || 1;
        this.balls.push({ x: s.x, y: s.y, vx: ((p.x - s.x) / d) * 9, vy: ((p.y - s.y) / d) * 9 }); s.cd = 32;
      }
    }
    this.balls = this.balls.filter(b => b.x > 0 && b.x < 960 && b.y > 0 && b.y < 540);
    for (const b of this.balls) { b.x += b.vx; b.y += b.vy; }
    for (let i = this.pirates.length - 1; i >= 0; i--) {
      const p = this.pirates[i]; p.x -= p.sp;
      if (p.x < 85) { this.portHp -= 15; this.pirates.splice(i, 1); if (this.sound) this.sound.hit(); continue; }
      for (let j = this.balls.length - 1; j >= 0; j--) {
        if (Math.hypot(this.balls[j].x - p.x, this.balls[j].y - p.y) < 18) {
          this.balls.splice(j, 1); p.hp -= 18;
          if (p.hp <= 0) { this.pirates.splice(i, 1); this.doubloons += 25; this.score += 110; if (this.sound) this.sound.impact(); break; }
        }
      }
    }
    if (this.onScore) this.onScore(this.score);
    if (this.portHp <= 0) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); }
    else if (this.waves <= 0 && this.pirates.length === 0) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0c4a6e'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#38bdf8'; for (const s of this.ships) { ctx.beginPath(); ctx.arc(s.x, s.y, 16, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fde047'; for (const b of this.balls) { ctx.beginPath(); ctx.arc(b.x, b.y, 5, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ef4444'; for (const p of this.pirates) { ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: PIRATE FLEET COMMAND`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`PORT: ${this.portHp}%  |  DOUBLOONS: ${this.doubloons}  |  ARMADA: ${this.waves + this.pirates.length}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
