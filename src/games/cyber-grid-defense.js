// 364 — Cyber Grid Defense: Firewall Nodes & Malware Waves (30 Stages)
export class CyberGridDefense {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.credits = 150; this.coreHp = 100; this.waves = 10;
    this.nodes = []; this.packets = []; this.lasers = []; this.tick = 0;
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleClick = this.handleClick.bind(this);
  }
  getControls() { return 'Click / 1: Deploy Firewall Node (50c) | Space: System Purge | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.score = 0; this.credits = 160; this.coreHp = 100; this.waves = 8 + this.currentLevel * 2;
    this.nodes = [{ x: 240, y: 210, cd: 0 }, { x: 240, y: 330, cd: 0 }];
    this.packets = [{ x: 920, y: 270, hp: 30, sp: 1.5 + this.currentLevel * 0.05 }];
    this.lasers = []; this.tick = 0;
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); this.canvas?.addEventListener('click', this.handleClick); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); this.canvas?.removeEventListener('click', this.handleClick); this.listenersAttached = false; }
  deployNode(x, y) {
    if (this.credits < 50) return;
    this.credits -= 50; this.nodes.push({ x, y, cd: 0 });
    if (this.sound) this.sound.coin();
  }
  handleClick(e) {
    if (!this.running || this.paused) return;
    const r = this.canvas.getBoundingClientRect();
    this.deployNode(((e.clientX - r.left) / r.width) * 960, ((e.clientY - r.top) / r.height) * 540);
  }
  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') this.togglePause(); else if (e.code === 'KeyR') this.restart();
    else if (e.code === 'Digit1') this.deployNode(260 + (this.nodes.length * 70) % 340, 170 + (this.nodes.length % 2) * 190);
    else if (e.code === 'Space' && !this.paused) { for (const p of this.packets) p.hp -= 16; if (this.sound) this.sound.shoot(); }
  }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    this.tick++;
    if (this.tick % 80 === 0 && this.waves > 0) {
      this.waves--; this.packets.push({ x: 940, y: 180 + Math.random() * 190, hp: 28 + this.currentLevel * 3, sp: 1.5 + this.currentLevel * 0.05 });
    }
    for (const n of this.nodes) {
      if (n.cd > 0) n.cd--;
      else if (this.packets.length > 0) {
        const p = this.packets[0], d = Math.hypot(p.x - n.x, p.y - n.y) || 1;
        this.lasers.push({ x: n.x, y: n.y, vx: ((p.x - n.x) / d) * 10, vy: ((p.y - n.y) / d) * 10 }); n.cd = 28;
      }
    }
    this.lasers = this.lasers.filter(l => l.x > 0 && l.x < 960 && l.y > 0 && l.y < 540);
    for (const l of this.lasers) { l.x += l.vx; l.y += l.vy; }
    for (let i = this.packets.length - 1; i >= 0; i--) {
      const p = this.packets[i]; p.x -= p.sp;
      if (p.x < 90) { this.coreHp -= 15; this.packets.splice(i, 1); if (this.sound) this.sound.hit(); continue; }
      for (let j = this.lasers.length - 1; j >= 0; j--) {
        if (Math.hypot(this.lasers[j].x - p.x, this.lasers[j].y - p.y) < 18) {
          this.lasers.splice(j, 1); p.hp -= 18;
          if (p.hp <= 0) { this.packets.splice(i, 1); this.credits += 25; this.score += 110; if (this.sound) this.sound.impact(); break; }
        }
      }
    }
    if (this.onScore) this.onScore(this.score);
    if (this.coreHp <= 0) { this.running = false; if (this.sound) this.sound.gameOver(); if (this.onGameOver) this.onGameOver(this.score); }
    else if (this.waves <= 0 && this.packets.length === 0) { this.running = false; if (this.sound) this.sound.levelUp(); if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel); }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#22d3ee'; for (const n of this.nodes) { ctx.beginPath(); ctx.arc(n.x, n.y, 15, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fde047'; for (const l of this.lasers) ctx.fillRect(l.x - 4, l.y - 2, 8, 4);
    ctx.fillStyle = '#f43f5e'; for (const p of this.packets) ctx.fillRect(p.x - 11, p.y - 11, 22, 22);
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif'; ctx.fillText(`STAGE ${this.currentLevel}/30: CYBER GRID DEFENSE`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillText(`CORE: ${this.coreHp}%  |  CREDITS: ${this.credits}  |  MALWARE: ${this.waves + this.packets.length}`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
