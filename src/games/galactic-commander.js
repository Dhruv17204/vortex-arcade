// 354 — Galactic Commander: Real-Time Fleet Tactics & Starbase Siege (30 Stages)
export class GalacticCommander {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.credits = 150;
    this.allies = []; this.enemies = []; this.lasers = []; this.enemyBaseHp = 250; this.allyBaseHp = 250;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleMouseDown = this.handleMouseDown.bind(this);
  }
  getControls() { return '1/2/3: Deploy Frigate/Cruiser/Carrier | Click: Rally Fleet | Space: Hyper-Salvo | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    const h = this.canvas ? this.canvas.height : 540, w = this.canvas ? this.canvas.width : 960;
    this.credits = 180; this.allyBaseHp = 250; this.enemyBaseHp = 220 + this.currentLevel * 18;
    this.allies = [{ x: 140, y: h / 2, hp: 60, cd: 0 }];
    this.enemies = Array.from({ length: 3 + Math.floor(this.currentLevel / 6) }, (_, i) => ({
      x: w - 160, y: 120 + i * 90, hp: 55 + this.currentLevel * 4, cd: 20
    }));
    this.lasers = [];
  }
  deployShip(tier) {
    const costs = { 1: 45, 2: 80, 3: 120 };
    if (this.credits < costs[tier]) return;
    this.credits -= costs[tier];
    this.allies.push({ x: 110, y: 120 + Math.random() * 300, hp: 50 + tier * 35, cd: 0 });
    if (this.sound) this.sound.click();
  }
  attachListeners() {
    if (this.listenersAttached) return;
    window.addEventListener('keydown', this.handleKeyDown);
    if (this.canvas) this.canvas.addEventListener('mousedown', this.handleMouseDown);
    this.listenersAttached = true;
  }
  detachListeners() {
    if (!this.listenersAttached) return;
    window.removeEventListener('keydown', this.handleKeyDown);
    if (this.canvas) this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    this.listenersAttached = false;
  }
  handleMouseDown() { if (this.running && !this.paused) this.deployShip(1); }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code === 'Digit1') this.deployShip(1);
    else if (e.code === 'Digit2') this.deployShip(2);
    else if (e.code === 'Digit3') this.deployShip(3);
    else if (e.code === 'Space') {
      e.preventDefault();
      if (this.sound) this.sound.laser();
      this.enemyBaseHp -= 20;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        this.enemies[i].hp -= 25;
        if (this.enemies[i].hp <= 0) { this.enemies.splice(i, 1); this.score += 100; }
      }
      if (this.onScore) this.onScore(this.score);
    }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.score = 0; this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const w = this.canvas.width;
    this.credits = Math.min(400, this.credits + 0.25);
    for (const a of this.allies) {
      if (a.x < w - 190) a.x += 1.2;
      if (a.cd > 0) a.cd--;
      else {
        a.cd = 35;
        const tgt = this.enemies[0];
        if (tgt) { tgt.hp -= 16; if (tgt.hp <= 0) { this.enemies.shift(); this.score += 90; if (this.onScore) this.onScore(this.score); } }
        else { this.enemyBaseHp -= 12; this.score += 20; if (this.onScore) this.onScore(this.score); }
      }
    }
    for (const en of this.enemies) {
      if (en.x > 190) en.x -= 0.9;
      if (en.cd > 0) en.cd--;
      else {
        en.cd = 45;
        if (this.allies[0]) { this.allies[0].hp -= 10; if (this.allies[0].hp <= 0) this.allies.shift(); }
        else this.allyBaseHp -= 10;
      }
    }
    if (this.allyBaseHp <= 0) { this.running = false; if (this.sound) this.sound.impact(); if (this.onGameOver) this.onGameOver(this.score); }
    else if (this.enemyBaseHp <= 0) {
      this.running = false; this.score += 400; if (this.onScore) this.onScore(this.score);
      if (this.sound) this.sound.levelUp();
      if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel);
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#060a14'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(40, h / 2 - 45, 45, 90);
    ctx.fillStyle = '#ef4444'; ctx.fillRect(w - 85, h / 2 - 45, 45, 90);
    ctx.fillStyle = '#60a5fa'; for (const a of this.allies) { ctx.beginPath(); ctx.moveTo(a.x + 14, a.y); ctx.lineTo(a.x - 10, a.y - 10); ctx.lineTo(a.x - 10, a.y + 10); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#fb7185'; for (const e of this.enemies) { ctx.beginPath(); ctx.moveTo(e.x - 14, e.y); ctx.lineTo(e.x + 10, e.y - 10); ctx.lineTo(e.x + 10, e.y + 10); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel}/30: GALACTIC COMMANDER`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#38bdf8';
    ctx.fillText(`CREDITS: ${Math.floor(this.credits)}  |  FLEET: ${this.allies.length}  |  ENEMY BASE: ${Math.max(0, this.enemyBaseHp)}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
