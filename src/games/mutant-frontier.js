// 213 — Mutant Frontier: Wasteland Blaster & Nest Clearance (30 Stages)
export class MutantFrontier {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.player = { x: 480, y: 270, hp: 100 }; this.shots = []; this.mutants = []; this.kills = 0; this.target = 12;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Strafe | Space: Plasma Spread | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.kills = 0; this.target = 10 + this.currentLevel * 2;
    this.player = { x: 480, y: 270, hp: 100 }; this.shots = [];
    this.mutants = Array.from({ length: 5 + Math.floor(this.currentLevel / 4) }, (_, i) => ({ x: i % 2 ? 40 : 920, y: 90 + i * 75, sp: 1.5 + this.currentLevel * 0.06 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true; if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Space' && !this.paused) {
      for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) this.shots.push({ x: this.player.x, y: this.player.y, vx: Math.cos(a) * 10, vy: Math.sin(a) * 10 });
      if (this.sound) this.sound.shoot();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const p = this.player;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) p.x = Math.max(40, p.x - 4.5);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) p.x = Math.min(920, p.x + 4.5);
    if (this.keys['KeyW'] || this.keys['ArrowUp']) p.y = Math.max(70, p.y - 4.5);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) p.y = Math.min(500, p.y + 4.5);
    this.shots = this.shots.filter(s => s.x > 0 && s.x < 960 && s.y > 0 && s.y < 540);
    for (const s of this.shots) { s.x += s.vx; s.y += s.vy; }
    for (const m of this.mutants) {
      const d = Math.hypot(p.x - m.x, p.y - m.y) || 1;
      m.x += ((p.x - m.x) / d) * m.sp; m.y += ((p.y - m.y) / d) * m.sp;
      if (d < 24) { p.hp -= 1.2; if (this.sound && Math.random() < 0.08) this.sound.hit(); }
      for (let j = this.shots.length - 1; j >= 0; j--) {
        if (Math.hypot(this.shots[j].x - m.x, this.shots[j].y - m.y) < 20) {
          this.shots.splice(j, 1); m.x = Math.random() < 0.5 ? 30 : 930; m.y = 80 + Math.random() * 400;
          this.kills++; this.score += 120; if (this.sound) this.sound.impact(); break;
        }
      }
    }
    if (this.onScore) this.onScore(this.score);
    if (p.hp <= 0) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); }
    else if (this.kills >= this.target) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#1a2e05'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.player.x, this.player.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fde047'; for (const s of this.shots) { ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#a3e635'; for (const m of this.mutants) { ctx.beginPath(); ctx.arc(m.x, m.y, 13, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: MUTANT FRONTIER`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`HP: ${Math.max(0, Math.floor(this.player.hp))}%  |  MUTANTS: ${this.kills}/${this.target}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
