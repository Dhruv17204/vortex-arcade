// 219 — Space Marine Outpost: Lunar Perimeter Alien Defense (30 Stages)
export class SpaceMarineOutpost {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.marine = { x: 480, y: 270, hp: 100 }; this.shots = []; this.aliens = []; this.kills = 0; this.target = 12;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Patrol Outpost | Space: Pulse Rifle | P: Pause | R: Restart'; }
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
    this.marine = { x: 480, y: 270, hp: 100 }; this.shots = [];
    this.aliens = Array.from({ length: 5 + Math.floor(this.currentLevel / 4) }, (_, i) => ({ x: i % 2 ? 40 : 920, y: 90 + i * 75, sp: 1.5 + this.currentLevel * 0.06 }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true; if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Space' && !this.paused) {
      for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) this.shots.push({ x: this.marine.x, y: this.marine.y, vx: Math.cos(a) * 10, vy: Math.sin(a) * 10 });
      if (this.sound) this.sound.shoot();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const m = this.marine;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) m.x = Math.max(40, m.x - 4.6);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) m.x = Math.min(920, m.x + 4.6);
    if (this.keys['KeyW'] || this.keys['ArrowUp']) m.y = Math.max(70, m.y - 4.6);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) m.y = Math.min(500, m.y + 4.6);
    this.shots = this.shots.filter(s => s.x > 0 && s.x < 960 && s.y > 0 && s.y < 540);
    for (const s of this.shots) { s.x += s.vx; s.y += s.vy; }
    for (const a of this.aliens) {
      const d = Math.hypot(m.x - a.x, m.y - a.y) || 1;
      a.x += ((m.x - a.x) / d) * a.sp; a.y += ((m.y - a.y) / d) * a.sp;
      if (d < 24) { m.hp -= 1.2; if (this.sound && Math.random() < 0.08) this.sound.hit(); }
      for (let j = this.shots.length - 1; j >= 0; j--) {
        if (Math.hypot(this.shots[j].x - a.x, this.shots[j].y - a.y) < 20) {
          this.shots.splice(j, 1); a.x = Math.random() < 0.5 ? 30 : 930; a.y = 80 + Math.random() * 400;
          this.kills++; this.score += 120; if (this.sound) this.sound.impact(); break;
        }
      }
    }
    if (this.onScore) this.onScore(this.score);
    if (m.hp <= 0) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); }
    else if (this.kills >= this.target) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.marine.x, this.marine.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fde047'; for (const s of this.shots) { ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#a855f7'; for (const a of this.aliens) { ctx.beginPath(); ctx.arc(a.x, a.y, 13, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: SPACE MARINE OUTPOST`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`ARMOR: ${Math.max(0, Math.floor(this.marine.hp))}%  |  ALIENS: ${this.kills}/${this.target}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
