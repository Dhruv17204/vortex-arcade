// 210 — Last Shelter: Bunker Barricade & Horde Defense (30 Stages)
export class LastShelter {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.bunkerHp = 100; this.kills = 0; this.targetKills = 12;
    this.aim = 0; this.bullets = []; this.enemies = []; this.keys = {};
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'A/D or Arrows: Rotate Turret | Space: Fire Heavy Cannon | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.bunkerHp = 100; this.kills = 0; this.targetKills = 10 + this.currentLevel * 2;
    this.aim = -Math.PI / 2; this.bullets = [];
    this.enemies = Array.from({ length: 4 + Math.floor(this.currentLevel / 3) }, () => this.spawnEnemy());
  }
  spawnEnemy() {
    const ang = Math.random() * Math.PI * 2;
    return { x: 480 + Math.cos(ang) * 460, y: 270 + Math.sin(ang) * 320, sp: 1.1 + this.currentLevel * 0.06 };
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true; if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause();
    else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Space' && !this.paused) {
      this.bullets.push({ x: 480 + Math.cos(this.aim) * 28, y: 270 + Math.sin(this.aim) * 28, vx: Math.cos(this.aim) * 11, vy: Math.sin(this.aim) * 11 });
      if (this.sound) this.sound.shoot();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) this.aim -= 0.08;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) this.aim += 0.08;
    this.bullets = this.bullets.filter(b => b.x > 0 && b.x < 960 && b.y > 0 && b.y < 540);
    for (const b of this.bullets) { b.x += b.vx; b.y += b.vy; }
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i], d = Math.hypot(480 - e.x, 270 - e.y) || 1;
      e.x += ((480 - e.x) / d) * e.sp; e.y += ((270 - e.y) / d) * e.sp;
      if (d < 36) { this.bunkerHp -= 10; this.enemies[i] = this.spawnEnemy(); if (this.sound) this.sound.hit(); }
      for (let j = this.bullets.length - 1; j >= 0; j--) {
        if (Math.hypot(this.bullets[j].x - e.x, this.bullets[j].y - e.y) < 20) {
          this.bullets.splice(j, 1); this.enemies[i] = this.spawnEnemy(); this.kills++; this.score += 100;
          if (this.sound) this.sound.impact(); break;
        }
      }
    }
    if (this.onScore) this.onScore(this.score);
    if (this.bunkerHp <= 0) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); }
    else if (this.kills >= this.targetKills) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#18181b'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#3f3f46'; ctx.beginPath(); ctx.arc(480, 270, 34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(480, 270); ctx.lineTo(480 + Math.cos(this.aim) * 34, 270 + Math.sin(this.aim) * 34); ctx.stroke();
    ctx.fillStyle = '#fde047'; for (const b of this.bullets) { ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fill(); }
    for (const e of this.enemies) { ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(e.x, e.y, 13, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: LAST SHELTER`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`BUNKER: ${this.bunkerHp}%  |  KILLS: ${this.kills}/${this.targetKills}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
