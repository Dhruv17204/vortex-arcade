// 203 — Neon Strike Force: Tactical Cyber-Arena Cover Shooter (30 Stages)
export class NeonStrikeForce {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {}; this.mouse = { x: 600, y: 270, down: false };
    this.player = { x: 110, y: 270, hp: 100, angle: 0, fireCd: 0, nadeCd: 0 };
    this.mechs = []; this.bullets = []; this.cover = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleMouseMove = this.handleMouseMove.bind(this); this.handleMouseDown = this.handleMouseDown.bind(this); this.handleMouseUp = this.handleMouseUp.bind(this);
  }
  getControls() { return 'WASD / Arrows: Move | Mouse / J: Aim & Fire | Space: Plasma Grenade | P: Pause | R: Restart'; }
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
    this.player = { x: 110, y: h / 2, hp: 100, angle: 0, fireCd: 0, nadeCd: 0 };
    this.bullets = [];
    this.cover = [{ x: 290, y: 150, w: 40, h: 90 }, { x: 290, y: 310, w: 40, h: 90 }, { x: 560, y: 220, w: 40, h: 110 }];
    const count = 5 + Math.min(10, Math.floor(this.currentLevel * 0.5));
    this.mechs = Array.from({ length: count }, (_, i) => ({
      x: 440 + ((i * 95) % (w - 500)), y: 70 + ((i * 88) % (h - 140)),
      hp: 40 + this.currentLevel * 4, speed: 1.1 + this.currentLevel * 0.03
    }));
  }
  attachListeners() {
    if (this.listenersAttached) return;
    window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp);
    if (this.canvas) { this.canvas.addEventListener('mousemove', this.handleMouseMove); this.canvas.addEventListener('mousedown', this.handleMouseDown); window.addEventListener('mouseup', this.handleMouseUp); }
    this.listenersAttached = true;
  }
  detachListeners() {
    if (!this.listenersAttached) return;
    window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp);
    if (this.canvas) { this.canvas.removeEventListener('mousemove', this.handleMouseMove); this.canvas.removeEventListener('mousedown', this.handleMouseDown); window.removeEventListener('mouseup', this.handleMouseUp); }
    this.listenersAttached = false;
  }
  handleMouseMove(e) {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = ((e.clientX - rect.left) / (rect.width || 1)) * this.canvas.width;
    this.mouse.y = ((e.clientY - rect.top) / (rect.height || 1)) * this.canvas.height;
    this.player.angle = Math.atan2(this.mouse.y - this.player.y, this.mouse.x - this.player.x);
  }
  handleMouseDown(e) { this.handleMouseMove(e); this.mouse.down = true; }
  handleMouseUp() { this.mouse.down = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (e.code === 'Space' && !this.paused && this.player.nadeCd <= 0) {
      e.preventDefault(); this.player.nadeCd = 160;
      if (this.sound) this.sound.explosion();
      for (let i = this.mechs.length - 1; i >= 0; i--) {
        if (Math.hypot(this.mechs[i].x - this.player.x, this.mechs[i].y - this.player.y) < 220) {
          this.mechs[i].hp -= 60;
          if (this.mechs[i].hp <= 0) { this.mechs.splice(i, 1); this.score += 100; }
        }
      }
      if (this.onScore) this.onScore(this.score);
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
    p.x = Math.max(24, Math.min(w - 24, p.x + mx * 4));
    p.y = Math.max(24, Math.min(h - 24, p.y + my * 4));
    if (p.fireCd > 0) p.fireCd--;
    if (p.nadeCd > 0) p.nadeCd--;
    if ((this.mouse.down || this.keys['KeyJ']) && p.fireCd <= 0) {
      p.fireCd = 10;
      if (this.sound) this.sound.shoot();
      this.bullets.push({ x: p.x, y: p.y, vx: Math.cos(p.angle) * 10, vy: Math.sin(p.angle) * 10 });
    }
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i]; b.x += b.vx; b.y += b.vy;
      if (b.x < 0 || b.x > w || b.y < 0 || b.y > h) { this.bullets.splice(i, 1); continue; }
      for (let j = this.mechs.length - 1; j >= 0; j--) {
        if (Math.hypot(b.x - this.mechs[j].x, b.y - this.mechs[j].y) < 18) {
          this.mechs[j].hp -= 25; this.bullets.splice(i, 1);
          if (this.mechs[j].hp <= 0) { this.mechs.splice(j, 1); this.score += 90; if (this.onScore) this.onScore(this.score); if (this.sound) this.sound.score(); }
          break;
        }
      }
    }
    for (const m of this.mechs) {
      const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy) || 1;
      m.x += (dx / d) * m.speed; m.y += (dy / d) * m.speed;
      if (d < 24) {
        p.hp -= 0.4;
        if (p.hp <= 0) { this.running = false; if (this.sound) this.sound.impact(); if (this.onGameOver) this.onGameOver(this.score); return; }
      }
    }
    if (this.mechs.length === 0) {
      this.running = false; this.score += 300; if (this.onScore) this.onScore(this.score);
      if (this.sound) this.sound.levelUp();
      if (this.onStageComplete) this.onStageComplete(this.score, p.hp >= 75 ? 3 : 2, this.currentLevel);
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#334155';
    for (const c of this.cover) ctx.fillRect(c.x, c.y, c.w, c.h);
    ctx.fillStyle = '#fde047';
    for (const b of this.bullets) { ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ef4444';
    for (const m of this.mechs) { ctx.fillRect(m.x - 13, m.y - 13, 26, 26); }
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(this.player.x, this.player.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel}/30: NEON STRIKE FORCE`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#38bdf8';
    ctx.fillText(`HP: ${Math.ceil(this.player.hp)}  |  MECHS: ${this.mechs.length}  |  SCORE: ${this.score}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
