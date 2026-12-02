// 361 — Viking Frontier: Palisade Watchtowers & Longship Defense (30 Stages)
export class VikingFrontier {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.gold = 150; this.fortHp = 100; this.wavesLeft = 10;
    this.towers = []; this.raiders = []; this.arrows = []; this.tick = 0;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleClick = this.handleClick.bind(this);
  }
  getControls() { return 'Click / 1: Build Watchtower (60g) | Space: War Horn Strike | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.gold = 160; this.fortHp = 100; this.wavesLeft = 8 + this.currentLevel * 2;
    this.towers = [{ x: 240, y: 210, cd: 0 }, { x: 240, y: 340, cd: 0 }];
    this.raiders = [{ x: 920, y: 270, hp: 30, sp: 1.5 + this.currentLevel * 0.06 }];
    this.arrows = []; this.tick = 0;
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.canvas?.addEventListener('click', this.handleClick); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.canvas?.removeEventListener('click', this.handleClick); this.listenersAttached = false; }
  placeTower(x, y) {
    if (this.gold < 60) return;
    this.gold -= 60; this.towers.push({ x, y, cd: 0 });
    if (this.sound) this.sound.coin();
  }
  handleClick(e) {
    if (!this.running || this.paused) return;
    const r = this.canvas.getBoundingClientRect();
    this.placeTower(((e.clientX - r.left) / r.width) * 960, ((e.clientY - r.top) / r.height) * 540);
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause();
    else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Digit1') this.placeTower(280 + (this.towers.length * 70) % 340, 170 + (this.towers.length % 2) * 190);
    else if (e.code === 'Space') { for (const r of this.raiders) r.hp -= 15; if (this.sound) this.sound.shoot(); }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    this.tick++;
    if (this.tick % 85 === 0 && this.wavesLeft > 0) {
      this.wavesLeft--;
      this.raiders.push({ x: 940, y: 180 + Math.random() * 190, hp: 28 + this.currentLevel * 3, sp: 1.4 + this.currentLevel * 0.05 });
    }
    for (const t of this.towers) {
      if (t.cd > 0) t.cd--;
      else if (this.raiders.length > 0) {
        const target = this.raiders[0], d = Math.hypot(target.x - t.x, target.y - t.y) || 1;
        this.arrows.push({ x: t.x, y: t.y, vx: ((target.x - t.x) / d) * 9, vy: ((target.y - t.y) / d) * 9 });
        t.cd = 32;
      }
    }
    this.arrows = this.arrows.filter(a => a.x > 0 && a.x < 960 && a.y > 0 && a.y < 540);
    for (const a of this.arrows) { a.x += a.vx; a.y += a.vy; }
    for (let i = this.raiders.length - 1; i >= 0; i--) {
      const r = this.raiders[i]; r.x -= r.sp;
      if (r.x < 120) { this.fortHp -= 15; this.raiders.splice(i, 1); if (this.sound) this.sound.hit(); continue; }
      for (let j = this.arrows.length - 1; j >= 0; j--) {
        if (Math.hypot(this.arrows[j].x - r.x, this.arrows[j].y - r.y) < 18) {
          this.arrows.splice(j, 1); r.hp -= 16;
          if (r.hp <= 0) { this.raiders.splice(i, 1); this.gold += 25; this.score += 110; if (this.sound) this.sound.impact(); break; }
        }
      }
    }
    if (this.onScore) this.onScore(this.score);
    if (this.fortHp <= 0) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); }
    else if (this.wavesLeft <= 0 && this.raiders.length === 0) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f291e'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#78350f'; ctx.fillRect(85, 80, 35, 390);
    ctx.fillStyle = '#38bdf8'; for (const t of this.towers) { ctx.beginPath(); ctx.arc(t.x, t.y, 16, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fde047'; for (const a of this.arrows) ctx.fillRect(a.x - 4, a.y - 2, 8, 4);
    ctx.fillStyle = '#ef4444'; for (const r of this.raiders) { ctx.beginPath(); ctx.arc(r.x, r.y, 13, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: VIKING FRONTIER`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`FORT: ${this.fortHp}%  |  GOLD: ${this.gold}  |  RAIDERS LEFT: ${this.wavesLeft + this.raiders.length}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
