// 209 — Deep Sea Survival: Abyssal Diver, O2 Management & Harpoon Defense (30 Stages)
export class DeepSeaSurvival {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.diver = { x: 140, y: 270, o2: 100, hp: 100, angle: 0 }; this.bubbles = []; this.sharks = []; this.harpoons = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Swim | Space: Harpoon | Collect O2 Bubbles | P: Pause | R: Restart'; }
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
    this.diver = { x: 120, y: h / 2, o2: 100, hp: 100, angle: 0 }; this.harpoons = [];
    this.bubbles = Array.from({ length: 4 }, (_, i) => ({ x: 220 + i * 180, y: 120 + (i % 2) * 240 }));
    this.sharks = Array.from({ length: 4 + Math.floor(this.currentLevel / 4) }, (_, i) => ({
      x: 440 + ((i * 110) % (w - 480)), y: 80 + ((i * 95) % (h - 160)), hp: 30 + this.currentLevel * 3, sp: 1.2 + this.currentLevel * 0.03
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
      e.preventDefault(); this.harpoons.push({ x: this.diver.x, y: this.diver.y, vx: Math.cos(this.diver.angle) * 9, vy: Math.sin(this.diver.angle) * 9 });
      if (this.sound) this.sound.shoot();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.score = 0; this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const d = this.diver, w = this.canvas.width, h = this.canvas.height;
    let mx = ((this.keys['KeyD'] || this.keys['ArrowRight']) ? 1 : 0) - ((this.keys['KeyA'] || this.keys['ArrowLeft']) ? 1 : 0);
    let my = ((this.keys['KeyS'] || this.keys['ArrowDown']) ? 1 : 0) - ((this.keys['KeyW'] || this.keys['ArrowUp']) ? 1 : 0);
    if (mx || my) { d.angle = Math.atan2(my, mx); d.x = Math.max(24, Math.min(w - 24, d.x + mx * 3.8)); d.y = Math.max(24, Math.min(h - 24, d.y + my * 3.8)); }
    d.o2 = Math.max(0, d.o2 - 0.04); if (d.o2 <= 0) d.hp -= 0.3;
    for (const b of this.bubbles) if (Math.hypot(b.x - d.x, b.y - d.y) < 28) { d.o2 = Math.min(100, d.o2 + 35); b.x = 120 + Math.random() * (w - 240); b.y = 80 + Math.random() * (h - 160); if (this.sound) this.sound.bubble(); }
    for (let i = this.harpoons.length - 1; i >= 0; i--) {
      const hp = this.harpoons[i]; hp.x += hp.vx; hp.y += hp.vy;
      if (hp.x < 0 || hp.x > w || hp.y < 0 || hp.y > h) { this.harpoons.splice(i, 1); continue; }
      for (let j = this.sharks.length - 1; j >= 0; j--) {
        if (Math.hypot(hp.x - this.sharks[j].x, hp.y - this.sharks[j].y) < 22) {
          this.sharks[j].hp -= 25; this.harpoons.splice(i, 1);
          if (this.sharks[j].hp <= 0) { this.sharks.splice(j, 1); this.score += 120; if (this.onScore) this.onScore(this.score); }
          break;
        }
      }
    }
    for (const s of this.sharks) {
      const dx = d.x - s.x, dy = d.y - s.y, dist = Math.hypot(dx, dy) || 1;
      s.x += (dx / dist) * s.sp; s.y += (dy / dist) * s.sp;
      if (dist < 22) { d.hp -= 0.45; if (d.hp <= 0) { this.running = false; if (this.sound) this.sound.impact(); if (this.onGameOver) this.onGameOver(this.score); return; } }
    }
    if (this.sharks.length === 0) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#082f49'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; for (const b of this.bubbles) { ctx.beginPath(); ctx.arc(b.x, b.y, 12, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = '#94a3b8'; for (const s of this.sharks) { ctx.beginPath(); ctx.arc(s.x, s.y, 14, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fde047'; for (const hp of this.harpoons) ctx.fillRect(hp.x - 4, hp.y - 2, 8, 4);
    ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(this.diver.x, this.diver.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: DEEP SEA SURVIVAL`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`HP: ${Math.ceil(this.diver.hp)}  |  O2: ${Math.ceil(this.diver.o2)}%  |  SHARKS: ${this.sharks.length}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
