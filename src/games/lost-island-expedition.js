// 054 — Lost Island Expedition: Tropical Island Exploration & Survival (30 Stages)
export class LostIslandExpedition {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.player = { x: 100, y: 270, hp: 100, facing: 0, invuln: 0, swing: 0 };
    this.shards = []; this.wildlife = []; this.beacon = { x: 860, y: 270 };
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Explore | Space: Flare-Staff Strike | P: Pause | R: Restart'; }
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
    this.player = { x: 90, y: h / 2, hp: 100, facing: 0, invuln: 0, swing: 0 };
    this.beacon = { x: w - 80, y: h / 2 };
    const shardN = 3 + Math.floor(this.currentLevel / 8);
    this.shards = Array.from({ length: shardN }, (_, i) => ({
      x: 200 + ((i * 180 + this.currentLevel * 31) % (w - 320)),
      y: 90 + ((i * 120 + this.currentLevel * 23) % (h - 180)),
      collected: false
    }));
    const foeN = 4 + Math.min(8, Math.floor(this.currentLevel / 3));
    this.wildlife = Array.from({ length: foeN }, (_, i) => ({
      x: 260 + ((i * 110) % (w - 360)),
      y: 80 + ((i * 95) % (h - 160)),
      vx: (i % 2 === 0 ? 1 : -1) * (1.2 + this.currentLevel * 0.04),
      vy: (i % 3 === 0 ? 1.1 : -0.9),
      hp: 30 + this.currentLevel * 2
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
      this.player.swing = 10;
      if (this.sound) this.sound.click();
      for (let i = this.wildlife.length - 1; i >= 0; i--) {
        if (Math.hypot(this.wildlife[i].x - this.player.x, this.wildlife[i].y - this.player.y) < 56) {
          this.wildlife[i].hp -= 25;
          if (this.wildlife[i].hp <= 0) {
            this.wildlife.splice(i, 1);
            this.score += 100;
            if (this.onScore) this.onScore(this.score);
            if (this.sound) this.sound.score();
          }
        }
      }
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.score = 0; this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const w = this.canvas.width, h = this.canvas.height, p = this.player;
    let mx = 0, my = 0;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) my -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) my += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) mx -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) mx += 1;
    if (mx || my) { const l = Math.hypot(mx, my); mx /= l; my /= l; p.facing = Math.atan2(my, mx); }
    p.x = Math.max(30, Math.min(w - 30, p.x + mx * 3.8));
    p.y = Math.max(30, Math.min(h - 30, p.y + my * 3.8));
    if (p.invuln > 0) p.invuln--;
    if (p.swing > 0) p.swing--;

    for (const sh of this.shards) {
      if (!sh.collected && Math.hypot(sh.x - p.x, sh.y - p.y) < 26) {
        sh.collected = true; this.score += 140;
        if (this.onScore) this.onScore(this.score);
        if (this.sound) this.sound.coin();
      }
    }
    for (const f of this.wildlife) {
      f.x += f.vx; f.y += f.vy;
      if (f.x < 60 || f.x > w - 60) f.vx *= -1;
      if (f.y < 60 || f.y > h - 60) f.vy *= -1;
      if (p.invuln <= 0 && Math.hypot(f.x - p.x, f.y - p.y) < 24) {
        p.hp -= 15; p.invuln = 36;
        if (this.sound) this.sound.impact();
        if (p.hp <= 0) { this.running = false; if (this.onGameOver) this.onGameOver(this.score); return; }
      }
    }
    if (this.shards.every(s => s.collected) && Math.hypot(p.x - this.beacon.x, p.y - this.beacon.y) < 34) {
      this.running = false; this.score += 250 + p.hp;
      if (this.onScore) this.onScore(this.score);
      if (this.sound) this.sound.levelUp();
      if (this.onStageComplete) this.onStageComplete(this.score, p.hp >= 75 ? 3 : 2, this.currentLevel);
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0ea5e9'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.roundRect(40, 40, w - 80, h - 80, 48); ctx.fill();
    ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.roundRect(80, 75, w - 160, h - 150, 36); ctx.fill();

    for (const sh of this.shards) {
      if (sh.collected) continue;
      ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(sh.x, sh.y, 10, 0, Math.PI * 2); ctx.fill();
    }
    const ready = this.shards.every(s => s.collected);
    ctx.fillStyle = ready ? '#fbbf24' : '#64748b';
    ctx.beginPath(); ctx.arc(this.beacon.x, this.beacon.y, 20, 0, Math.PI * 2); ctx.fill();

    for (const f of this.wildlife) {
      ctx.fillStyle = '#ea580c'; ctx.beginPath(); ctx.arc(f.x, f.y, 13, 0, Math.PI * 2); ctx.fill();
    }
    const p = this.player;
    ctx.save(); ctx.translate(p.x, p.y);
    ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(0, -4, 10, 0, Math.PI * 2); ctx.fill();
    if (p.swing > 0) { ctx.strokeStyle = '#fde047'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 38, p.facing - 0.8, p.facing + 0.8); ctx.stroke(); }
    ctx.restore();

    ctx.fillStyle = '#0f172a'; ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel}/30: LOST ISLAND EXPEDITION`, 20, 28);
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText(`HP: ${Math.max(0, p.hp)}  |  SHARDS: ${this.shards.filter(s => s.collected).length}/${this.shards.length}`, 20, 48);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
