// 218 — Stormbase Defense: Anti-Air Turret & Drop-Pod Intercept (30 Stages)
export class StormbaseDefense {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.baseHp = 100; this.kills = 0; this.targetKills = 12;
    this.aim = -Math.PI / 2; this.shells = []; this.pods = []; this.keys = {};
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'A/D or Left/Right: Aim Cannon | Space: Fire AA Shell | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.baseHp = 100; this.kills = 0; this.targetKills = 10 + this.currentLevel * 2;
    this.aim = -Math.PI / 2; this.shells = [];
    this.pods = Array.from({ length: 4 + Math.floor(this.currentLevel / 5) }, (_, i) => ({ x: 120 + i * 180, y: -40 - i * 90, sp: 1.4 + this.currentLevel * 0.06 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true; if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Space' && !this.paused) {
      this.shells.push({ x: 480 + Math.cos(this.aim) * 28, y: 470 + Math.sin(this.aim) * 28, vx: Math.cos(this.aim) * 11, vy: Math.sin(this.aim) * 11 });
      if (this.sound) this.sound.shoot();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) this.aim = Math.max(-Math.PI + 0.2, this.aim - 0.07);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) this.aim = Math.min(-0.2, this.aim + 0.07);
    this.shells = this.shells.filter(s => s.x > 0 && s.x < 960 && s.y > 0 && s.y < 540);
    for (const s of this.shells) { s.x += s.vx; s.y += s.vy; }
    for (const p of this.pods) {
      p.y += p.sp;
      if (p.y > 460) { this.baseHp -= 15; p.y = -40; p.x = 100 + Math.random() * 760; if (this.sound) this.sound.hit(); }
      for (let j = this.shells.length - 1; j >= 0; j--) {
        if (Math.hypot(this.shells[j].x - p.x, this.shells[j].y - p.y) < 22) {
          this.shells.splice(j, 1); p.y = -40; p.x = 100 + Math.random() * 760;
          this.kills++; this.score += 120; if (this.sound) this.sound.impact(); break;
        }
      }
    }
    if (this.onScore) this.onScore(this.score);
    if (this.baseHp <= 0) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); }
    else if (this.kills >= this.targetKills) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#334155'; ctx.fillRect(0, 470, w, 70);
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(480, 470); ctx.lineTo(480 + Math.cos(this.aim) * 36, 470 + Math.sin(this.aim) * 36); ctx.stroke();
    ctx.fillStyle = '#fde047'; for (const s of this.shells) { ctx.beginPath(); ctx.arc(s.x, s.y, 4, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ef4444'; for (const p of this.pods) { ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: STORMBASE DEFENSE`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`BASE: ${this.baseHp}%  |  PODS: ${this.kills}/${this.targetKills}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
