// 369 — Jungle Tribe Commander: Blowdart Totems & Raider Defense (30 Stages)
export class JungleTribeCommander {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.amber = 160; this.villageHp = 100; this.waves = 10;
    this.totems = []; this.raiders = []; this.darts = []; this.tick = 0;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleClick = this.handleClick.bind(this);
  }
  getControls() { return 'Click / 1: Place Totem (60a) | Space: Tribal Volley | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.amber = 160; this.villageHp = 100; this.waves = 8 + this.currentLevel * 2;
    this.totems = [{ x: 240, y: 210, cd: 0 }, { x: 240, y: 330, cd: 0 }];
    this.raiders = [{ x: 920, y: 270, hp: 30, sp: 1.5 + this.currentLevel * 0.05 }];
    this.darts = []; this.tick = 0;
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.canvas?.addEventListener('click', this.handleClick); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.canvas?.removeEventListener('click', this.handleClick); this.listenersAttached = false; }
  addTotem(x, y) {
    if (this.amber < 60) return;
    this.amber -= 60; this.totems.push({ x, y, cd: 0 });
    if (this.sound) this.sound.coin();
  }
  handleClick(e) {
    if (!this.running || this.paused) return;
    const r = this.canvas.getBoundingClientRect();
    this.addTotem(((e.clientX - r.left) / r.width) * 960, ((e.clientY - r.top) / r.height) * 540);
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Digit1') this.addTotem(260 + (this.totems.length * 70) % 340, 170 + (this.totems.length % 2) * 190);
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
    for (const t of this.totems) {
      if (t.cd > 0) t.cd--;
      else if (this.raiders.length > 0) {
        const r = this.raiders[0], d = Math.hypot(r.x - t.x, r.y - t.y) || 1;
        this.darts.push({ x: t.x, y: t.y, vx: ((r.x - t.x) / d) * 9, vy: ((r.y - t.y) / d) * 9 }); t.cd = 30;
      }
    }
    this.darts = this.darts.filter(dt => dt.x > 0 && dt.x < 960 && dt.y > 0 && dt.y < 540);
    for (const dt of this.darts) { dt.x += dt.vx; dt.y += dt.vy; }
    for (let i = this.raiders.length - 1; i >= 0; i--) {
      const r = this.raiders[i]; r.x -= r.sp;
      if (r.x < 95) { this.villageHp -= 15; this.raiders.splice(i, 1); if (this.sound) this.sound.hit(); continue; }
      for (let j = this.darts.length - 1; j >= 0; j--) {
        if (Math.hypot(this.darts[j].x - r.x, this.darts[j].y - r.y) < 18) {
          this.darts.splice(j, 1); r.hp -= 18;
          if (r.hp <= 0) { this.raiders.splice(i, 1); this.amber += 25; this.score += 110; if (this.sound) this.sound.impact(); break; }
        }
      }
    }
    if (this.onScore) this.onScore(this.score);
    if (this.villageHp <= 0) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); }
    else if (this.waves <= 0 && this.raiders.length === 0) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#052e16'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#22c55e'; for (const t of this.totems) { ctx.beginPath(); ctx.arc(t.x, t.y, 15, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fde047'; for (const dt of this.darts) ctx.fillRect(dt.x - 4, dt.y - 2, 8, 4);
    ctx.fillStyle = '#ef4444'; for (const r of this.raiders) { ctx.beginPath(); ctx.arc(r.x, r.y, 13, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: JUNGLE TRIBE COMMANDER`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`VILLAGE: ${this.villageHp}%  |  AMBER: ${this.amber}  |  RAIDERS: ${this.waves + this.raiders.length}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
