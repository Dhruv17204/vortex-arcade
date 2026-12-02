// 368 — Samurai Shogunate: Kyoto Castle Gate Defense (30 Stages)
export class SamuraiShogunate {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.gold = 160; this.gateHp = 100; this.waves = 10;
    this.archers = []; this.raiders = []; this.arrows = []; this.tick = 0;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleClick = this.handleClick.bind(this);
  }
  getControls() { return 'Click / 1: Deploy Archer Tower (60g) | Space: Arrow Volley | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.gold = 160; this.gateHp = 100; this.waves = 8 + this.currentLevel * 2;
    this.archers = [{ x: 240, y: 210, cd: 0 }, { x: 240, y: 330, cd: 0 }];
    this.raiders = [{ x: 920, y: 270, hp: 30, sp: 1.5 + this.currentLevel * 0.05 }];
    this.arrows = []; this.tick = 0;
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.canvas?.addEventListener('click', this.handleClick); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.canvas?.removeEventListener('click', this.handleClick); this.listenersAttached = false; }
  addArcher(x, y) {
    if (this.gold < 60) return;
    this.gold -= 60; this.archers.push({ x, y, cd: 0 });
    if (this.sound) this.sound.coin();
  }
  handleClick(e) {
    if (!this.running || this.paused) return;
    const r = this.canvas.getBoundingClientRect();
    this.addArcher(((e.clientX - r.left) / r.width) * 960, ((e.clientY - r.top) / r.height) * 540);
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Digit1') this.addArcher(260 + (this.archers.length * 70) % 340, 170 + (this.archers.length % 2) * 190);
    else if (e.code === 'Space' && !this.paused) { for (const r of this.raiders) r.hp -= 16; if (this.sound) this.sound.shoot(); }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    this.tick++;
    if (this.tick % 85 === 0 && this.waves > 0) {
      this.waves--; this.raiders.push({ x: 940, y: 170 + Math.random() * 200, hp: 28 + this.currentLevel * 3, sp: 1.5 + this.currentLevel * 0.05 });
    }
    for (const a of this.archers) {
      if (a.cd > 0) a.cd--;
      else if (this.raiders.length > 0) {
        const r = this.raiders[0], d = Math.hypot(r.x - a.x, r.y - a.y) || 1;
        this.arrows.push({ x: a.x, y: a.y, vx: ((r.x - a.x) / d) * 9, vy: ((r.y - a.y) / d) * 9 }); a.cd = 30;
      }
    }
    this.arrows = this.arrows.filter(ar => ar.x > 0 && ar.x < 960 && ar.y > 0 && ar.y < 540);
    for (const ar of this.arrows) { ar.x += ar.vx; ar.y += ar.vy; }
    for (let i = this.raiders.length - 1; i >= 0; i--) {
      const r = this.raiders[i]; r.x -= r.sp;
      if (r.x < 95) { this.gateHp -= 15; this.raiders.splice(i, 1); if (this.sound) this.sound.hit(); continue; }
      for (let j = this.arrows.length - 1; j >= 0; j--) {
        if (Math.hypot(this.arrows[j].x - r.x, this.arrows[j].y - r.y) < 18) {
          this.arrows.splice(j, 1); r.hp -= 18;
          if (r.hp <= 0) { this.raiders.splice(i, 1); this.gold += 25; this.score += 110; if (this.sound) this.sound.impact(); break; }
        }
      }
    }
    if (this.onScore) this.onScore(this.score);
    if (this.gateHp <= 0) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); }
    else if (this.waves <= 0 && this.raiders.length === 0) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ef4444'; ctx.fillRect(85, 80, 28, 380);
    ctx.fillStyle = '#38bdf8'; for (const a of this.archers) { ctx.beginPath(); ctx.arc(a.x, a.y, 15, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fde047'; for (const ar of this.arrows) ctx.fillRect(ar.x - 4, ar.y - 2, 8, 4);
    ctx.fillStyle = '#f43f5e'; for (const r of this.raiders) { ctx.beginPath(); ctx.arc(r.x, r.y, 13, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: SAMURAI SHOGUNATE`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`GATE: ${this.gateHp}%  |  KOKU: ${this.gold}  |  RAIDERS: ${this.waves + this.raiders.length}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
