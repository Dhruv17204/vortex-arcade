// 353 — Fortress of Dawn: Settlement Bastion & Siege Defense (30 Stages)
export class FortressOfDawn {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.gold = 150; this.fortHp = 100; this.wave = 1; this.maxWaves = 3;
    this.turrets = []; this.raiders = []; this.bolts = []; this.slots = []; this.spawnCd = 40; this.toSpawn = 0;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleMouseDown = this.handleMouseDown.bind(this);
  }
  getControls() { return 'Click Bastion Slot: Build Ballista (60g) | Space: Sunburst Barrage | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.gold = 150; this.fortHp = 100; this.wave = 1; this.maxWaves = 3;
    this.turrets = []; this.raiders = []; this.bolts = [];
    this.slots = [{ x: 200, y: 140 }, { x: 200, y: 270 }, { x: 200, y: 400 }, { x: 320, y: 200 }, { x: 320, y: 340 }];
    this.startWave();
  }
  startWave() { this.toSpawn = 5 + this.wave * 2 + Math.floor(this.currentLevel * 0.4); this.spawnCd = 30; }
  buildSlot(i) {
    const sl = this.slots[i];
    if (!sl || this.gold < 60 || this.turrets.some(t => t.slot === i)) return;
    this.gold -= 60; this.turrets.push({ slot: i, x: sl.x, y: sl.y, cd: 0 });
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
  handleMouseDown(e) {
    if (!this.canvas || !this.running || this.paused) return;
    const rect = this.canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / (rect.width || 1)) * this.canvas.width;
    const my = ((e.clientY - rect.top) / (rect.height || 1)) * this.canvas.height;
    this.slots.forEach((s, i) => { if (Math.hypot(mx - s.x, my - s.y) < 28) this.buildSlot(i); });
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (e.code === 'Space' && !this.paused) {
      e.preventDefault();
      if (this.sound) this.sound.explosion();
      for (let i = this.raiders.length - 1; i >= 0; i--) {
        this.raiders[i].hp -= 25;
        if (this.raiders[i].hp <= 0) { this.raiders.splice(i, 1); this.score += 60; this.gold += 15; }
      }
      if (this.onScore) this.onScore(this.score);
    }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.score = 0; this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const w = this.canvas.width, h = this.canvas.height;
    if (this.toSpawn > 0) {
      this.spawnCd--;
      if (this.spawnCd <= 0) {
        this.spawnCd = 45; this.toSpawn--;
        this.raiders.push({ x: w - 30, y: 100 + Math.random() * (h - 200), hp: 40 + this.currentLevel * 5, speed: 1.15 + this.currentLevel * 0.03 });
      }
    }
    for (const t of this.turrets) {
      if (t.cd > 0) { t.cd--; continue; }
      const tgt = this.raiders[0];
      if (tgt) {
        t.cd = 32; const ang = Math.atan2(tgt.y - t.y, tgt.x - t.x);
        this.bolts.push({ x: t.x, y: t.y, vx: Math.cos(ang) * 9, vy: Math.sin(ang) * 9 });
        if (this.sound) this.sound.shoot();
      }
    }
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i]; b.x += b.vx; b.y += b.vy;
      if (b.x < 0 || b.x > w || b.y < 0 || b.y > h) { this.bolts.splice(i, 1); continue; }
      for (let j = this.raiders.length - 1; j >= 0; j--) {
        if (Math.hypot(b.x - this.raiders[j].x, b.y - this.raiders[j].y) < 16) {
          this.raiders[j].hp -= 24; this.bolts.splice(i, 1);
          if (this.raiders[j].hp <= 0) { this.raiders.splice(j, 1); this.score += 65; this.gold += 18; if (this.onScore) this.onScore(this.score); }
          break;
        }
      }
    }
    for (let i = this.raiders.length - 1; i >= 0; i--) {
      this.raiders[i].x -= this.raiders[i].speed;
      if (this.raiders[i].x < 120) {
        this.fortHp -= 18; this.raiders.splice(i, 1);
        if (this.sound) this.sound.impact();
        if (this.fortHp <= 0) { this.running = false; if (this.onGameOver) this.onGameOver(this.score); return; }
      }
    }
    if (this.toSpawn === 0 && this.raiders.length === 0) {
      if (this.wave < this.maxWaves) { this.wave++; this.startWave(); }
      else {
        this.running = false; this.score += this.fortHp * 3; if (this.onScore) this.onScore(this.score);
        if (this.sound) this.sound.levelUp();
        if (this.onStageComplete) this.onStageComplete(this.score, this.fortHp >= 75 ? 3 : 2, this.currentLevel);
      }
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#1c261d'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#64748b'; ctx.fillRect(90, 70, 30, h - 140);
    for (const s of this.slots) { ctx.strokeStyle = '#94a3b8'; ctx.beginPath(); ctx.arc(s.x, s.y, 18, 0, Math.PI * 2); ctx.stroke(); }
    for (const t of this.turrets) { ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(t.x, t.y, 15, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ef4444'; for (const r of this.raiders) { ctx.beginPath(); ctx.arc(r.x, r.y, 12, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fde047'; for (const b of this.bolts) { ctx.fillRect(b.x - 3, b.y - 3, 6, 6); }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel}/30: FORTRESS OF DAWN`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#fde047';
    ctx.fillText(`FORT HP: ${this.fortHp}%  |  GOLD: ${this.gold}  |  WAVE: ${this.wave}/${this.maxWaves}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
