// 252 — Jungle Dash Legends: Precision Rainforest & Ruin Platformer (30 Stages)

export class JungleDashLegends {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;
    this.onStageComplete = null;

    this.running = false;
    this.paused = false;
    this.quality = 'ULTRA';
    this.animId = null;
    this.listenersAttached = false;

    this.currentLevel = 1;
    this.score = 0;
    this.keys = {};
    this.cameraX = 0;
    this.goalX = 2400;

    this.player = {
      x: 100, y: 340, vx: 0, vy: 0,
      w: 28, h: 40,
      onGround: false, jumpsLeft: 2,
      dashTimer: 0, dashCd: 0,
      hearts: 3, invuln: 0
    };

    this.platforms = [];
    this.hazards = [];
    this.artifacts = [];
    this.particles = [];

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
  }

  getControls() {
    return 'A / D or Left / Right: Run | W / Up / Space: Jump & Double Jump | Shift: Dash | P: Pause | R: Restart';
  }

  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;
    this.onStageComplete = onStageComplete;
    this.attachListeners();
    this.setupStage();
  }

  setLevel(levelNum) {
    this.currentLevel = Math.max(1, Math.min(30, levelNum || 1));
    this.setupStage();
  }

  setQuality(q) {
    this.quality = q || 'ULTRA';
  }

  togglePause() {
    this.paused = !this.paused;
  }

  setupStage() {
    const lvl = this.currentLevel;
    this.goalX = 2000 + (lvl - 1) * 140;
    this.cameraX = 0;
    this.player = {
      x: 90, y: 320, vx: 0, vy: 0,
      w: 28, h: 40,
      onGround: false, jumpsLeft: 2,
      dashTimer: 0, dashCd: 0,
      hearts: 3, invuln: 0
    };

    this.platforms = [{ x: 0, y: 420, w: 420, h: 120 }];
    this.hazards = [];
    this.artifacts = [];
    this.particles = [];

    let curX = 460;
    let curY = 400;
    let idx = 0;
    while (curX < this.goalX - 180) {
      const gap = 65 + ((idx * 17 + lvl * 7) % 65);
      const pw = 170 + ((idx * 31) % 130);
      curY = Math.max(230, Math.min(440, curY + ((idx % 2 === 0 ? -1 : 1) * (25 + (idx * 13) % 40))));
      this.platforms.push({ x: curX + gap, y: curY, w: pw, h: 24 });

      this.artifacts.push({ x: curX + gap + pw / 2, y: curY - 38, collected: false });
      if (idx % 2 === 1 && pw > 190) {
        this.hazards.push({ x: curX + gap + pw * 0.65, y: curY - 14, w: 24, h: 14 });
      }
      curX += gap + pw;
      idx++;
    }
    this.platforms.push({ x: this.goalX - 100, y: 390, w: 320, h: 150 });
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

    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault();
      if (this.player.jumpsLeft > 0) {
        this.player.vy = -10.5;
        this.player.jumpsLeft--;
        this.player.onGround = false;
        if (this.sound) this.sound.click();
      }
    } else if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && this.player.dashCd <= 0) {
      this.player.dashTimer = 10;
      this.player.dashCd = 45;
      if (this.sound) this.sound.turbo();
    }
  }

  handleKeyUp(e) {
    this.keys[e.code] = false;
  }

  start() {
    this.running = true;
    this.paused = false;
    this.loop();
  }

  restart() {
    this.score = 0;
    this.paused = false;
    this.setupStage();
    this.attachListeners();
    this.running = true;
    if (!this.animId) this.loop();
  }

  update() {
    if (!this.running || this.paused) return;
    const p = this.player;
    const h = this.canvas.height;

    let moveDir = 0;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) moveDir -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) moveDir += 1;

    p.vx = p.dashTimer > 0 ? 10.5 : moveDir * 4.8;
    if (p.dashTimer > 0) p.dashTimer--;
    if (p.dashCd > 0) p.dashCd--;
    if (p.invuln > 0) p.invuln--;

    p.vy += 0.52;
    p.x = Math.max(20, p.x + p.vx);
    const prevBottom = p.y + p.h;
    p.y += p.vy;
    p.onGround = false;

    for (const plat of this.platforms) {
      if (p.x + p.w > plat.x && p.x < plat.x + plat.w && p.vy >= 0 && prevBottom <= plat.y + 10 && p.y + p.h >= plat.y) {
        p.y = plat.y - p.h;
        p.vy = 0;
        p.onGround = true;
        p.jumpsLeft = 2;
      }
    }

    // Artifacts
    for (const a of this.artifacts) {
      if (!a.collected && Math.hypot((p.x + p.w / 2) - a.x, (p.y + p.h / 2) - a.y) < 26) {
        a.collected = true;
        this.score += 100;
        if (this.onScore) this.onScore(this.score);
        if (this.sound) this.sound.score();
      }
    }

    // Hazards
    for (const hz of this.hazards) {
      if (p.invuln <= 0 && p.x + p.w > hz.x && p.x < hz.x + hz.w && p.y + p.h > hz.y && p.y < hz.y + hz.h) {
        p.hearts--;
        p.invuln = 45;
        p.vy = -7;
        if (this.sound) this.sound.hit();
        if (p.hearts <= 0) {
          this.running = false;
          if (this.onGameOver) this.onGameOver(this.score);
          return;
        }
      }
    }

    // Fall into ravine
    if (p.y > h + 60) {
      this.running = false;
      if (this.sound) this.sound.hit();
      if (this.onGameOver) this.onGameOver(this.score);
      return;
    }

    // Camera follow
    this.cameraX = Math.max(0, p.x - 260);
    this.score = Math.max(this.score, Math.floor(p.x * 0.25));
    if (this.onScore) this.onScore(this.score);

    // Goal Totem
    if (p.x >= this.goalX) {
      this.running = false;
      this.score += p.hearts * 150;
      if (this.onScore) this.onScore(this.score);
      const stars = p.hearts === 3 ? 3 : (p.hearts === 2 ? 2 : 1);
      if (this.onStageComplete) this.onStageComplete(this.score, stars, this.currentLevel);
    }
  }

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0f3d2e');
    grad.addColorStop(1, '#1c2e24');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(-this.cameraX, 0);

    // Platforms
    for (const plat of this.platforms) {
      ctx.fillStyle = '#4d3b2b';
      ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(plat.x, plat.y, plat.w, 6);
    }

    // Hazards
    ctx.fillStyle = '#ef4444';
    for (const hz of this.hazards) {
      ctx.beginPath();
      ctx.moveTo(hz.x, hz.y + hz.h);
      ctx.lineTo(hz.x + hz.w / 2, hz.y);
      ctx.lineTo(hz.x + hz.w, hz.y + hz.h);
      ctx.closePath();
      ctx.fill();
    }

    // Artifacts
    ctx.fillStyle = '#fde047';
    for (const a of this.artifacts) {
      if (a.collected) continue;
      ctx.beginPath();
      ctx.arc(a.x, a.y, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Goal Totem
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(this.goalX, 310, 26, 80);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(this.goalX + 13, 300, 14, 0, Math.PI * 2);
    ctx.fill();

    // Explorer Character
    const p = this.player;
    if (p.invuln % 4 < 2) {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(p.x, p.y + 12, p.w, p.h - 12);
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(p.x + p.w / 2, p.y + 8, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(p.x - 6, p.y + 8, 10, 4);
    }
    ctx.restore();

    // HUD
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel}/30: JUNGLE DASH LEGENDS`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillStyle = '#fde047';
    const pct = Math.min(100, Math.floor((this.player.x / this.goalX) * 100));
    ctx.fillText(`HEARTS: ${'♥'.repeat(Math.max(0, this.player.hearts))}  |  PROGRESS: ${pct}%  |  SCORE: ${this.score}`, 20, 52);

    if (this.paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 28px "Syne", sans-serif';
      ctx.fillText('PAUSED', w / 2 - 60, h / 2);
    }
  }

  loop() {
    if (!this.running) return;
    this.update();
    this.draw();
    this.animId = requestAnimationFrame(() => this.loop());
  }

  destroy() {
    this.running = false;
    if (this.animId) cancelAnimationFrame(this.animId);
    this.animId = null;
    this.detachListeners();
  }
}
