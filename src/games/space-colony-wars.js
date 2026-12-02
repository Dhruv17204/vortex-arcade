// 367 — Space Colony Wars: Orbital Laser Batteries & Alien Siege (30 Stages)
export class SpaceColonyWars {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.energy = 160; this.domeHp = 100; this.waves = 10;
    this.turrets = []; this.aliens = []; this.beams = []; this.tick = 0;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleClick = this.handleClick.bind(this);
  }
  getControls() { return 'Click / 1: Deploy Laser Battery (60e) | Space: Orbital Barrage | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.energy = 160; this.domeHp = 100; this.waves = 8 + this.currentLevel * 2;
    this.turrets = [{ x: 240, y: 210, cd: 0 }, { x: 240, y: 330, cd: 0 }];
    this.aliens = [{ x: 920, y: 270, hp: 30, sp: 1.5 + this.currentLevel * 0.05 }];
    this.beams = []; this.tick = 0;
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.canvas?.addEventListener('click', this.handleClick); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.canvas?.removeEventListener('click', this.handleClick); this.listenersAttached = false; }
  addTurret(x, y) {
    if (this.energy < 60) return;
    this.energy -= 60; this.turrets.push({ x, y, cd: 0 });
    if (this.sound) this.sound.coin();
  }
  handleClick(e) {
    if (!this.running || this.paused) return;
    const r = this.canvas.getBoundingClientRect();
    this.addTurret(((e.clientX - r.left) / r.width) * 960, ((e.clientY - r.top) / r.height) * 540);
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Digit1') this.addTurret(260 + (this.turrets.length * 70) % 340, 170 + (this.turrets.length % 2) * 190);
    else if (e.code === 'Space' && !this.paused) { for (const a of this.aliens) a.hp -= 16; if (this.sound) this.sound.shoot(); }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    this.tick++;
    if (this.tick % 85 === 0 && this.waves > 0) {
      this.waves--; this.aliens.push({ x: 940, y: 170 + Math.random() * 200, hp: 28 + this.currentLevel * 3, sp: 1.5 + this.currentLevel * 0.05 });
    }
    for (const t of this.turrets) {
      if (t.cd > 0) t.cd--;
      else if (this.aliens.length > 0) {
        const a = this.aliens[0], d = Math.hypot(a.x - t.x, a.y - t.y) || 1;
        this.beams.push({ x: t.x, y: t.y, vx: ((a.x - t.x) / d) * 10, vy: ((a.y - t.y) / d) * 10 }); t.cd = 28;
      }
    }
    this.beams = this.beams.filter(b => b.x > 0 && b.x < 960 && b.y > 0 && b.y < 540);
    for (const b of this.beams) { b.x += b.vx; b.y += b.vy; }
    for (let i = this.aliens.length - 1; i >= 0; i--) {
      const a = this.aliens[i]; a.x -= a.sp;
      if (a.x < 95) { this.domeHp -= 15; this.aliens.splice(i, 1); if (this.sound) this.sound.hit(); continue; }
      for (let j = this.beams.length - 1; j >= 0; j--) {
        if (Math.hypot(this.beams[j].x - a.x, this.beams[j].y - a.y) < 18) {
          this.beams.splice(j, 1); a.hp -= 18;
          if (a.hp <= 0) { this.aliens.splice(i, 1); this.energy += 25; this.score += 110; if (this.sound) this.sound.impact(); break; }
        }
      }
    }
    if (this.onScore) this.onScore(this.score);
    if (this.domeHp <= 0) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); }
    else if (this.waves <= 0 && this.aliens.length === 0) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#38bdf8'; for (const t of this.turrets) { ctx.beginPath(); ctx.arc(t.x, t.y, 15, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fde047'; for (const b of this.beams) ctx.fillRect(b.x - 4, b.y - 2, 8, 4);
    ctx.fillStyle = '#a855f7'; for (const a of this.aliens) { ctx.beginPath(); ctx.arc(a.x, a.y, 13, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: SPACE COLONY WARS`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`DOME: ${this.domeHp}%  |  ENERGY: ${this.energy}  |  ALIENS: ${this.waves + this.aliens.length}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
