// 204 — Arctic Survival Unit: Wilderness Warmth, Timber & Wildlife Defense (30 Stages)
export class ArcticSurvivalUnit {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.player = { x: 480, y: 270, hp: 100, warmth: 100, timber: 2, facing: 0 };
    this.fire = { x: 480, y: 270, fuel: 100 }; this.logs = []; this.wolves = []; this.flares = [];
    this.dawnTimer = 25 * 60;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Move | Space: Flare Shot | 1: Stoke Fire (1 Timber) | P: Pause | R: Restart'; }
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
    this.player = { x: w / 2, y: h / 2, hp: 100, warmth: 100, timber: 2, facing: 0 };
    this.fire = { x: w / 2, y: h / 2, fuel: 100 };
    this.dawnTimer = (20 + Math.min(15, this.currentLevel)) * 60;
    this.flares = [];
    this.logs = Array.from({ length: 5 }, (_, i) => ({ x: 100 + ((i * 190) % (w - 200)), y: 90 + ((i * 120) % (h - 180)) }));
    this.wolves = Array.from({ length: 3 + Math.floor(this.currentLevel / 4) }, (_, i) => ({
      x: i % 2 === 0 ? 30 : w - 30, y: 80 + i * 70, hp: 35 + this.currentLevel * 3, speed: 1.15 + this.currentLevel * 0.03
    }));
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code === 'Space') {
      e.preventDefault();
      this.flares.push({ x: this.player.x, y: this.player.y, vx: Math.cos(this.player.facing) * 8.5, vy: Math.sin(this.player.facing) * 8.5 });
      if (this.sound) this.sound.shoot();
    } else if (e.code === 'Digit1' && this.player.timber > 0) {
      this.player.timber--; this.fire.fuel = Math.min(100, this.fire.fuel + 45);
      if (this.sound) this.sound.score();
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
    p.x = Math.max(24, Math.min(w - 24, p.x + mx * 3.8));
    p.y = Math.max(24, Math.min(h - 24, p.y + my * 3.8));

    this.fire.fuel = Math.max(0, this.fire.fuel - 0.06);
    const nearFire = Math.hypot(p.x - this.fire.x, p.y - this.fire.y) < 120 && this.fire.fuel > 0;
    p.warmth = Math.max(0, Math.min(100, p.warmth + (nearFire ? 0.35 : -0.12 - this.currentLevel * 0.004)));
    if (p.warmth <= 0) p.hp -= 0.25;

    for (let i = this.logs.length - 1; i >= 0; i--) {
      if (Math.hypot(this.logs[i].x - p.x, this.logs[i].y - p.y) < 26) {
        this.logs.splice(i, 1); p.timber++; this.score += 50;
        if (this.onScore) this.onScore(this.score);
        if (this.sound) this.sound.coin();
        this.logs.push({ x: 80 + Math.random() * (w - 160), y: 80 + Math.random() * (h - 160) });
      }
    }
    for (let i = this.flares.length - 1; i >= 0; i--) {
      const fl = this.flares[i]; fl.x += fl.vx; fl.y += fl.vy;
      if (fl.x < 0 || fl.x > w || fl.y < 0 || fl.y > h) { this.flares.splice(i, 1); continue; }
      for (let j = this.wolves.length - 1; j >= 0; j--) {
        if (Math.hypot(fl.x - this.wolves[j].x, fl.y - this.wolves[j].y) < 20) {
          this.wolves[j].hp -= 25; this.flares.splice(i, 1);
          if (this.wolves[j].hp <= 0) {
            this.wolves.splice(j, 1); this.score += 120;
            if (this.onScore) this.onScore(this.score);
            this.wolves.push({ x: Math.random() < 0.5 ? 20 : w - 20, y: 70 + Math.random() * (h - 140), hp: 35, speed: 1.2 });
          }
          break;
        }
      }
    }
    for (const wl of this.wolves) {
      const dx = p.x - wl.x, dy = p.y - wl.y, d = Math.hypot(dx, dy) || 1;
      wl.x += (dx / d) * wl.speed; wl.y += (dy / d) * wl.speed;
      if (d < 22) {
        p.hp -= 0.45;
        if (p.hp <= 0) { this.running = false; if (this.sound) this.sound.impact(); if (this.onGameOver) this.onGameOver(this.score); return; }
      }
    }
    this.dawnTimer--; this.score += 1; if (this.onScore) this.onScore(this.score);
    if (this.dawnTimer <= 0) {
      this.running = false; if (this.sound) this.sound.levelUp();
      if (this.onStageComplete) this.onStageComplete(this.score, p.hp >= 75 ? 3 : 2, this.currentLevel);
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f2942'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(249, 115, 22, 0.18)'; ctx.beginPath(); ctx.arc(this.fire.x, this.fire.y, 110 * (this.fire.fuel / 100), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.arc(this.fire.x, this.fire.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#92400e'; for (const l of this.logs) ctx.fillRect(l.x - 10, l.y - 5, 20, 10);
    ctx.fillStyle = '#cbd5e1'; for (const wl of this.wolves) { ctx.beginPath(); ctx.arc(wl.x, wl.y, 12, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fb7185'; for (const fl of this.flares) { ctx.beginPath(); ctx.arc(fl.x, fl.y, 5, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.player.x, this.player.y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel}/30: ARCTIC SURVIVAL UNIT`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#fde047';
    ctx.fillText(`HP: ${Math.ceil(this.player.hp)}  |  WARMTH: ${Math.ceil(this.player.warmth)}%  |  TIMBER: ${this.player.timber}  |  DAWN: ${Math.ceil(this.dawnTimer / 60)}S`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
