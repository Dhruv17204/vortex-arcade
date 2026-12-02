// 206 — Alien Swarm Defense: Research Lab Perimeter Swarm Defense (30 Stages)
export class AlienSwarmDefense {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {}; this.marine = { x: 480, y: 270, hp: 100, angle: 0, cd: 0 };
    this.bugs = []; this.bolts = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Move Marine | Space: Pulse Rifle | P: Pause | R: Restart'; }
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
    this.marine = { x: w / 2, y: h / 2, hp: 100, angle: 0, cd: 0 }; this.bolts = [];
    this.bugs = Array.from({ length: 6 + Math.floor(this.currentLevel * 0.6) }, (_, i) => ({
      x: i % 2 === 0 ? 30 : w - 30, y: 60 + ((i * 85) % (h - 120)), hp: 25 + this.currentLevel * 3, sp: 1.2 + this.currentLevel * 0.03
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
      this.bolts.push({ x: this.marine.x, y: this.marine.y, vx: Math.cos(this.marine.angle) * 10, vy: Math.sin(this.marine.angle) * 10 });
      if (this.sound) this.sound.shoot();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.score = 0; this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const m = this.marine, w = this.canvas.width, h = this.canvas.height;
    let mx = ((this.keys['KeyD'] || this.keys['ArrowRight']) ? 1 : 0) - ((this.keys['KeyA'] || this.keys['ArrowLeft']) ? 1 : 0);
    let my = ((this.keys['KeyS'] || this.keys['ArrowDown']) ? 1 : 0) - ((this.keys['KeyW'] || this.keys['ArrowUp']) ? 1 : 0);
    if (mx || my) { const l = Math.hypot(mx, my); m.angle = Math.atan2(my, mx); m.x = Math.max(24, Math.min(w - 24, m.x + (mx / l) * 4)); m.y = Math.max(24, Math.min(h - 24, m.y + (my / l) * 4)); }
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i]; b.x += b.vx; b.y += b.vy;
      if (b.x < 0 || b.x > w || b.y < 0 || b.y > h) { this.bolts.splice(i, 1); continue; }
      for (let j = this.bugs.length - 1; j >= 0; j--) {
        if (Math.hypot(b.x - this.bugs[j].x, b.y - this.bugs[j].y) < 18) {
          this.bugs[j].hp -= 25; this.bolts.splice(i, 1);
          if (this.bugs[j].hp <= 0) { this.bugs.splice(j, 1); this.score += 90; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.score(); }
          break;
        }
      }
    }
    for (const bg of this.bugs) {
      const dx = m.x - bg.x, dy = m.y - bg.y, d = Math.hypot(dx, dy) || 1;
      bg.x += (dx / d) * bg.sp; bg.y += (dy / d) * bg.sp;
      if (d < 22) { m.hp -= 0.5; if (m.hp <= 0) { this.running = false; if (this.sound) this.sound.impact(); if (this.onGameOver) this.onGameOver(this.score); return; } }
    }
    if (this.bugs.length === 0) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, m.hp >= 75 ? 3 : 2, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#22c55e'; for (const bg of this.bugs) { ctx.beginPath(); ctx.arc(bg.x, bg.y, 12, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fde047'; for (const b of this.bolts) { ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.marine.x, this.marine.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: ALIEN SWARM DEFENSE`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#38bdf8';
    ctx.fillText(`HP: ${Math.ceil(this.marine.hp)}  |  SWARM: ${this.bugs.length}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
