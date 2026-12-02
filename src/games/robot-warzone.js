// 207 — Robot Warzone: Combat Mech Destructible Arena (30 Stages)
export class RobotWarzone {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.mech = { x: 110, y: 270, hp: 100, angle: 0 }; this.enemies = []; this.shells = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Pilot Mech | Space: Twin Cannons | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    const w = this.canvas ? this.canvas.width : 960, h = this.canvas ? this.canvas.height : 540;
    this.mech = { x: 110, y: h / 2, hp: 100, angle: 0 }; this.shells = [];
    this.enemies = Array.from({ length: 4 + Math.floor(this.currentLevel / 3) }, (_, i) => ({
      x: 450 + ((i * 95) % (w - 500)), y: 80 + ((i * 90) % (h - 160)), hp: 45 + this.currentLevel * 4, sp: 1.1 + this.currentLevel * 0.03
    }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (e.code === 'Space' && !this.paused) {
      e.preventDefault();
      this.shells.push({ x: this.mech.x, y: this.mech.y, vx: Math.cos(this.mech.angle) * 9.5, vy: Math.sin(this.mech.angle) * 9.5 });
      if (this.sound) this.sound.shoot();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.score = 0; this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const m = this.mech, w = this.canvas.width, h = this.canvas.height;
    let mx = ((this.keys['KeyD'] || this.keys['ArrowRight']) ? 1 : 0) - ((this.keys['KeyA'] || this.keys['ArrowLeft']) ? 1 : 0);
    let my = ((this.keys['KeyS'] || this.keys['ArrowDown']) ? 1 : 0) - ((this.keys['KeyW'] || this.keys['ArrowUp']) ? 1 : 0);
    if (mx || my) { m.angle = Math.atan2(my, mx); m.x = Math.max(24, Math.min(w - 24, m.x + mx * 3.8)); m.y = Math.max(24, Math.min(h - 24, m.y + my * 3.8)); }
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i]; s.x += s.vx; s.y += s.vy;
      if (s.x < 0 || s.x > w || s.y < 0 || s.y > h) { this.shells.splice(i, 1); continue; }
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        if (Math.hypot(s.x - this.enemies[j].x, s.y - this.enemies[j].y) < 20) {
          this.enemies[j].hp -= 25; this.shells.splice(i, 1);
          if (this.enemies[j].hp <= 0) { this.enemies.splice(j, 1); this.score += 110; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.explosion(); }
          break;
        }
      }
    }
    for (const en of this.enemies) {
      const dx = m.x - en.x, dy = m.y - en.y, d = Math.hypot(dx, dy) || 1;
      en.x += (dx / d) * en.sp; en.y += (dy / d) * en.sp;
      if (d < 24) { m.hp -= 0.4; if (m.hp <= 0) { this.running = false; if (this.sound) this.sound.impact(); if (this.onGameOver) this.onGameOver(this.score); return; } }
    }
    if (this.enemies.length === 0) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#27272a'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ef4444'; for (const e of this.enemies) ctx.fillRect(e.x - 14, e.y - 14, 28, 28);
    ctx.fillStyle = '#fde047'; for (const s of this.shells) { ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(this.mech.x - 16, this.mech.y - 16, 32, 32);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: ROBOT WARZONE`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#fde047';
    ctx.fillText(`HP: ${Math.ceil(this.mech.hp)}  |  MECHS: ${this.enemies.length}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
