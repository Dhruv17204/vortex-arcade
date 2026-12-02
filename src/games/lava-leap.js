// 254 — Lava Leap: Vertical Volcanic Escape Platformer (30 Stages)
export class LavaLeap {
  constructor() {
    this.canvas = null; this.ctx = null; this.sound = null;
    this.onScore = null; this.onGameOver = null; this.onStageComplete = null;
    this.running = false; this.paused = false; this.quality = 'ULTRA'; this.animId = null; this.listenersAttached = false;
    this.currentLevel = 1; this.score = 0; this.keys = {};
    this.player = { x: 480, y: 450, vx: 0, vy: 0, w: 26, h: 32, jumps: 2 };
    this.lavaY = 535; this.cameraY = 0; this.summitY = -900; this.ledges = [];
    this.handleKeyDown = this.handleKeyDown.bind(this); this.handleKeyUp = this.handleKeyUp.bind(this);
  }
  getControls() { return 'A / D or Arrows: Move | W / Up / Space: Leap Upward | P: Pause | R: Restart'; }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sound = sound;
    this.onScore = onScore; this.onGameOver = onGameOver; this.onStageComplete = onStageComplete;
    this.attachListeners(); this.setupStage();
  }
  setLevel(lvl) { this.currentLevel = Math.max(1, Math.min(30, lvl || 1)); this.setupStage(); }
  setQuality(q) { this.quality = q || 'ULTRA'; }
  togglePause() { this.paused = !this.paused; }
  setupStage() {
    this.player = { x: 470, y: 450, vx: 0, vy: 0, w: 26, h: 32, jumps: 2 };
    this.lavaY = 535; this.cameraY = 0; this.summitY = -750 - (this.currentLevel - 1) * 80;
    this.ledges = [{ x: 360, y: 490, w: 240, h: 16 }];
    let ly = 410, i = 0;
    while (ly > this.summitY) {
      this.ledges.push({ x: 180 + ((i * 193 + this.currentLevel * 37) % 520), y: ly, w: 140 - Math.min(40, this.currentLevel), h: 14 });
      ly -= 85; i++;
    }
    this.ledges.push({ x: 340, y: this.summitY, w: 280, h: 18, isSummit: true });
  }
  attachListeners() { if (this.listenersAttached) return; window.addEventListener('keydown', this.handleKeyDown); window.addEventListener('keyup', this.handleKeyUp); this.listenersAttached = true; }
  detachListeners() { if (!this.listenersAttached) return; window.removeEventListener('keydown', this.handleKeyDown); window.removeEventListener('keyup', this.handleKeyUp); this.listenersAttached = false; }
  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if ((e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') && !this.paused && this.player.jumps > 0) {
      e.preventDefault(); this.player.vy = -11.2; this.player.jumps--;
      if (this.sound) this.sound.jump();
    }
  }
  handleKeyUp(e) { this.keys[e.code] = false; }
  start() { this.running = true; this.paused = false; this.loop(); }
  restart() { this.score = 0; this.paused = false; this.setupStage(); this.attachListeners(); this.running = true; if (!this.animId) this.loop(); }
  update() {
    if (!this.running || this.paused) return;
    const p = this.player, w = this.canvas.width;
    p.vx = ((this.keys['KeyD'] || this.keys['ArrowRight']) ? 5 : 0) - ((this.keys['KeyA'] || this.keys['ArrowLeft']) ? 5 : 0);
    p.vy += 0.48;
    const prevB = p.y + p.h;
    p.x = Math.max(20, Math.min(w - 46, p.x + p.vx)); p.y += p.vy;
    for (const lg of this.ledges) {
      if (p.x + p.w > lg.x && p.x < lg.x + lg.w && p.vy >= 0 && prevB <= lg.y + 10 && p.y + p.h >= lg.y) {
        p.y = lg.y - p.h; p.vy = 0; p.jumps = 2;
        if (lg.isSummit) {
          this.running = false; this.score += 500; if (this.onScore) this.onScore(this.score);
          if (this.sound) this.sound.levelUp();
          if (this.onStageComplete) this.onStageComplete(this.score, 3, this.currentLevel);
          return;
        }
      }
    }
    this.lavaY -= 0.42 + this.currentLevel * 0.025;
    this.cameraY = Math.min(0, p.y - 260);
    this.score = Math.max(this.score, Math.floor((490 - p.y) * 0.8));
    if (this.onScore) this.onScore(this.score);
    if (p.y + p.h >= this.lavaY) {
      this.running = false; if (this.sound) this.sound.impact();
      if (this.onGameOver) this.onGameOver(this.score);
    }
  }
  draw() {
    const { ctx, canvas } = this, w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#1c1010'; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.translate(0, -this.cameraY);
    for (const lg of this.ledges) {
      ctx.fillStyle = lg.isSummit ? '#22c55e' : '#57534e';
      ctx.fillRect(lg.x, lg.y, lg.w, lg.h);
    }
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(this.player.x, this.player.y, this.player.w, this.player.h);
    ctx.fillStyle = '#f97316'; ctx.fillRect(0, this.lavaY, w, 900);
    ctx.restore();
    ctx.fillStyle = '#fff'; ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel}/30: LAVA LEAP`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#fb923c';
    ctx.fillText(`ALTITUDE: ${Math.max(0, Math.floor(490 - this.player.y))}M / ${Math.floor(490 - this.summitY)}M`, 20, 52);
    if (this.paused) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.font = '800 28px "Syne", sans-serif'; ctx.fillText('PAUSED', w / 2 - 60, h / 2); }
  }
  loop() { if (!this.running) return; this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.loop()); }
  destroy() { this.running = false; if (this.animId) cancelAnimationFrame(this.animId); this.animId = null; this.detachListeners(); }
}
