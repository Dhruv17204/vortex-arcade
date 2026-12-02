// 362 — Crystal Kingdom Tactics: Lane Summoner & Arcane Defense (30 Stages)
export class CrystalKingdomTactics {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.mana = 120; this.citadelHp = 100; this.waves = 10;
    this.allies = []; this.foes = []; this.bolts = []; this.tick = 0;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleClick = this.handleClick.bind(this);
  }
  getControls() { return 'Click / 1: Summon Mage (50m) | Space: Arcane Nova | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.mana = 150; this.citadelHp = 100; this.waves = 8 + this.currentLevel * 2;
    this.allies = [{ x: 220, y: 270, cd: 0 }];
    this.foes = [{ x: 920, y: 270, hp: 30, sp: 1.4 + this.currentLevel * 0.05 }];
    this.bolts = []; this.tick = 0;
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.canvas?.addEventListener('click', this.handleClick); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.canvas?.removeEventListener('click', this.handleClick); this.listenersAttached = false; }
  summon(x, y) {
    if (this.mana < 50) return;
    this.mana -= 50; this.allies.push({ x, y, cd: 0 });
    if (this.sound) this.sound.coin();
  }
  handleClick(e) {
    if (!this.running || this.paused) return;
    const r = this.canvas.getBoundingClientRect();
    this.summon(((e.clientX - r.left) / r.width) * 960, ((e.clientY - r.top) / r.height) * 540);
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Digit1') this.summon(220 + (this.allies.length * 75) % 300, 160 + (this.allies.length % 3) * 100);
    else if (e.code === 'Space' && !this.paused) { for (const f of this.foes) f.hp -= 16; if (this.sound) this.sound.shoot(); }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    this.tick++; this.mana = Math.min(300, this.mana + 0.25);
    if (this.tick % 80 === 0 && this.waves > 0) {
      this.waves--; this.foes.push({ x: 940, y: 150 + Math.random() * 240, hp: 28 + this.currentLevel * 3, sp: 1.4 + this.currentLevel * 0.05 });
    }
    for (const a of this.allies) {
      if (a.cd > 0) a.cd--;
      else if (this.foes.length > 0) {
        const f = this.foes[0], d = Math.hypot(f.x - a.x, f.y - a.y) || 1;
        this.bolts.push({ x: a.x, y: a.y, vx: ((f.x - a.x) / d) * 9, vy: ((f.y - a.y) / d) * 9 }); a.cd = 30;
      }
    }
    this.bolts = this.bolts.filter(b => b.x > 0 && b.x < 960 && b.y > 0 && b.y < 540);
    for (const b of this.bolts) { b.x += b.vx; b.y += b.vy; }
    for (let i = this.foes.length - 1; i >= 0; i--) {
      const f = this.foes[i]; f.x -= f.sp;
      if (f.x < 90) { this.citadelHp -= 15; this.foes.splice(i, 1); if (this.sound) this.sound.hit(); continue; }
      for (let j = this.bolts.length - 1; j >= 0; j--) {
        if (Math.hypot(this.bolts[j].x - f.x, this.bolts[j].y - f.y) < 18) {
          this.bolts.splice(j, 1); f.hp -= 18;
          if (f.hp <= 0) { this.foes.splice(i, 1); this.score += 110; if (this.sound) this.sound.impact(); break; }
        }
      }
    }
    if (this.onScore) this.onScore(this.score);
    if (this.citadelHp <= 0) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); }
    else if (this.waves <= 0 && this.foes.length === 0) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#1e1b4b'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#38bdf8'; for (const a of this.allies) { ctx.beginPath(); ctx.arc(a.x, a.y, 15, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#a78bfa'; for (const b of this.bolts) { ctx.beginPath(); ctx.arc(b.x, b.y, 5, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ef4444'; for (const f of this.foes) { ctx.beginPath(); ctx.arc(f.x, f.y, 13, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: CRYSTAL KINGDOM TACTICS`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`CITADEL: ${this.citadelHp}%  |  MANA: ${Math.floor(this.mana)}  |  FOES: ${this.waves + this.foes.length}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
