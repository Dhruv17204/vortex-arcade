// 053 — Shadowblade Chronicles: Stealth-Action Courtyard Infiltration (30 Stages)
export class ShadowbladeChronicles {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.player = { x: 80, y: 270, facing: 0, dashCd: 0, dashTimer: 0, attackTimer: 0, alert: 0 };
    this.sentries = []; this.scrolls = []; this.walls = []; this.exit = { x: 880, y: 270, r: 24 };
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Stealth Move | Space: Silent Strike | Shift: Shadow Dash | P: Pause | R: Restart'; }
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
    this.player = { x: 80, y: h / 2, facing: 0, dashCd: 0, dashTimer: 0, attackTimer: 0, alert: 0 };
    this.exit = { x: w - 80, y: h / 2, r: 24 };
    this.walls = [{ x: 240, y: 120, w: 36, h: 140 }, { x: 480, y: 260, w: 36, h: 160 }, { x: 680, y: 100, w: 36, h: 150 }];
    this.scrolls = Array.from({ length: 3 + Math.floor(this.currentLevel / 10) }, (_, i) => ({
      x: 200 + ((i * 190 + this.currentLevel * 37) % (w - 340)),
      y: 90 + ((i * 130 + this.currentLevel * 29) % (h - 180)),
      collected: false
    }));
    const count = 3 + Math.min(6, Math.floor(this.currentLevel / 4));
    this.sentries = Array.from({ length: count }, (_, i) => ({
      x: 280 + ((i * 140) % (w - 380)),
      y: 100 + ((i * 110) % (h - 200)),
      vx: (i % 2 === 0 ? 1 : -1) * (1.1 + this.currentLevel * 0.04),
      vy: (i % 3 === 0 ? 0.9 : 0),
      angle: 0, visionLen: 125 + Math.min(45, this.currentLevel * 2)
    }));
  }
  attachListeners() {
    if (this.listenersAttached) return;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.listenersAttached = true;
  }
  detachListeners() {
    if (!this.listenersAttached) return;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.listenersAttached = false;
  }
  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code === 'Space') {
      e.preventDefault();
      this.player.attackTimer = 10;
      if (this.sound) this.sound.click();
      for (let i = this.sentries.length - 1; i >= 0; i--) {
        if (Math.hypot(this.sentries[i].x - this.player.x, this.sentries[i].y - this.player.y) < 52) {
          this.sentries.splice(i, 1);
          this.score += 120;
          if (this.onScore) this.onScore(this.score);
          if (this.sound) this.sound.score();
        }
      }
    } else if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && this.player.dashCd <= 0) {
      this.player.dashTimer = 10; this.player.dashCd = 45;
      if (this.sound) this.sound.turbo();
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
    const sp = p.dashTimer > 0 ? 8.5 : 3.6;
    p.x = Math.max(24, Math.min(w - 24, p.x + (p.dashTimer > 0 ? Math.cos(p.facing) * sp : mx * sp)));
    p.y = Math.max(24, Math.min(h - 24, p.y + (p.dashTimer > 0 ? Math.sin(p.facing) * sp : my * sp)));
    if (p.dashTimer > 0) p.dashTimer--;
    if (p.dashCd > 0) p.dashCd--;
    if (p.attackTimer > 0) p.attackTimer--;

    for (const sc of this.scrolls) {
      if (!sc.collected && Math.hypot(sc.x - p.x, sc.y - p.y) < 26) {
        sc.collected = true; this.score += 150;
        if (this.onScore) this.onScore(this.score);
        if (this.sound) this.sound.score();
      }
    }

    let spotted = false;
    for (const s of this.sentries) {
      s.x += s.vx; s.y += s.vy;
      if (s.x < 180 || s.x > w - 120) s.vx *= -1;
      if (s.y < 60 || s.y > h - 60) s.vy *= -1;
      s.angle = Math.atan2(s.vy, s.vx);
      const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy);
      if (d < s.visionLen) {
        const diff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - s.angle), Math.cos(Math.atan2(dy, dx) - s.angle)));
        if (diff < 0.45) spotted = true;
      }
    }
    p.alert = Math.max(0, Math.min(100, p.alert + (spotted ? 2.8 : -1.2)));
    if (p.alert >= 100) {
      this.running = false;
      if (this.sound) this.sound.impact();
      if (this.onGameOver) this.onGameOver(this.score);
      return;
    }

    if (this.scrolls.every(s => s.collected) && Math.hypot(p.x - this.exit.x, p.y - this.exit.y) < 32) {
      this.running = false; this.score += 300;
      if (this.onScore) this.onScore(this.score);
      if (this.sound) this.sound.levelUp();
      if (this.onStageComplete) this.onStageComplete(this.score, p.alert < 30 ? 3 : 2, this.currentLevel);
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#334155';
    for (const wl of this.walls) ctx.fillRect(wl.x, wl.y, wl.w, wl.h);
    for (const sc of this.scrolls) {
      if (sc.collected) continue;
      ctx.fillStyle = '#fde047'; ctx.fillRect(sc.x - 8, sc.y - 10, 16, 20);
    }
    const allGot = this.scrolls.every(s => s.collected);
    ctx.strokeStyle = allGot ? '#34d399' : '#64748b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(this.exit.x, this.exit.y, this.exit.r, 0, Math.PI * 2); ctx.stroke();

    for (const s of this.sentries) {
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.2)';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, s.visionLen, -0.45, 0.45); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    const p = this.player;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.facing);
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
    if (p.attackTimer > 0) { ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 34, -0.8, 0.8); ctx.stroke(); }
    ctx.restore();

    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel}/30: SHADOWBLADE CHRONICLES`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = p.alert > 60 ? '#ef4444' : '#38bdf8';
    ctx.fillText(`ALERT: ${Math.floor(p.alert)}%  |  SCROLLS: ${this.scrolls.filter(s => s.collected).length}/${this.scrolls.length}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
