// 051 — Kingdom of Emberfall: Top-Down Fantasy Action-Adventure (30 Stages, 5 Realms)

export class KingdomOfEmberfall {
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
    this.mouse = { x: 480, y: 270 };

    this.player = {
      x: 140, y: 270, vx: 0, vy: 0,
      hp: 100, maxHp: 100,
      facing: 0,
      attackTimer: 0, attackCooldown: 0,
      dashTimer: 0, dashCooldown: 0,
      invuln: 0, walkCycle: 0
    };

    this.enemies = [];
    this.projectiles = [];
    this.relics = [];
    this.obstacles = [];
    this.particles = [];
    this.relicsCollected = 0;
    this.relicsTarget = 3;
    this.portalOpen = false;
    this.portal = { x: 860, y: 270, r: 28 };

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleMouseDown = this.handleMouseDown.bind(this);
  }

  getControls() {
    return 'WASD / Arrows: Move | Space / Click: Sword Slash | Shift: Ember Dash | P: Pause | R: Restart';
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

  setLevel(levelNum, profile) {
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
    const w = this.canvas ? this.canvas.width : 960;
    const h = this.canvas ? this.canvas.height : 540;
    const lvl = this.currentLevel;

    this.player.x = 110;
    this.player.y = h / 2;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.hp = 100;
    this.player.attackTimer = 0;
    this.player.attackCooldown = 0;
    this.player.dashTimer = 0;
    this.player.dashCooldown = 0;
    this.player.invuln = 0;

    this.enemies = [];
    this.projectiles = [];
    this.relics = [];
    this.obstacles = [];
    this.particles = [];
    this.portalOpen = false;
    this.portal = { x: w - 90, y: h / 2, r: 28 };

    // Stone pillars / crates
    const pillarCount = 3 + (lvl % 4);
    for (let i = 0; i < pillarCount; i++) {
      this.obstacles.push({
        x: 240 + ((i * 157 + lvl * 31) % Math.max(160, w - 420)),
        y: 90 + ((i * 113 + lvl * 47) % Math.max(120, h - 180)),
        w: 44, h: 44,
        destructible: i % 2 === 1, hp: 30
      });
    }

    // Sun Relics to collect
    this.relicsCollected = 0;
    this.relicsTarget = 3 + Math.floor(lvl / 8);
    for (let i = 0; i < this.relicsTarget; i++) {
      this.relics.push({
        x: 260 + ((i * 190 + lvl * 43) % Math.max(200, w - 400)),
        y: 80 + ((i * 137 + lvl * 29) % Math.max(120, h - 160)),
        collected: false,
        bob: i * 1.3
      });
    }

    // Enemies scaled by stage; boss every 5th stage
    const enemyCount = 4 + Math.min(12, Math.floor(lvl * 0.5));
    for (let i = 0; i < enemyCount; i++) {
      const kind = i % 3 === 0 ? 'slime' : (i % 3 === 1 ? 'sentinel' : 'archer');
      this.enemies.push({
        x: 340 + ((i * 123 + lvl * 53) % Math.max(200, w - 440)),
        y: 75 + ((i * 97 + lvl * 37) % Math.max(140, h - 150)),
        kind,
        hp: (kind === 'sentinel' ? 65 : 38) + lvl * 4,
        maxHp: (kind === 'sentinel' ? 65 : 38) + lvl * 4,
        speed: kind === 'slime' ? 1.5 + lvl * 0.04 : (kind === 'archer' ? 1.1 : 1.35 + lvl * 0.03),
        r: kind === 'sentinel' ? 18 : 14,
        cooldown: 60 + (i * 25) % 80,
        hitFlash: 0
      });
    }

    if (lvl % 5 === 0) {
      this.enemies.push({
        x: w - 190, y: h / 2,
        kind: 'boss',
        hp: 220 + lvl * 12,
        maxHp: 220 + lvl * 12,
        speed: 1.45,
        r: 28,
        cooldown: 90,
        hitFlash: 0
      });
    }
  }

  attachListeners() {
    if (this.listenersAttached) return;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    if (this.canvas) {
      this.canvas.addEventListener('mousemove', this.handleMouseMove);
      this.canvas.addEventListener('mousedown', this.handleMouseDown);
    }
    this.listenersAttached = true;
  }

  detachListeners() {
    if (!this.listenersAttached) return;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    if (this.canvas) {
      this.canvas.removeEventListener('mousemove', this.handleMouseMove);
      this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    }
    this.listenersAttached = false;
  }

  handleMouseMove(e) {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = ((e.clientX - rect.left) / (rect.width || 1)) * this.canvas.width;
    this.mouse.y = ((e.clientY - rect.top) / (rect.height || 1)) * this.canvas.height;
  }

  handleMouseDown(e) {
    if (!this.running || this.paused) return;
    this.handleMouseMove(e);
    this.player.facing = Math.atan2(this.mouse.y - this.player.y, this.mouse.x - this.player.x);
    this.triggerAttack();
  }

  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (!this.running) return;
    if (e.code === 'KeyP') {
      this.togglePause();
      return;
    }
    if (e.code === 'KeyR') {
      this.restart();
      return;
    }
    if (this.paused) return;
    if (e.code === 'Space') {
      e.preventDefault();
      this.triggerAttack();
    } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      this.triggerDash();
    }
  }

  handleKeyUp(e) {
    this.keys[e.code] = false;
  }

  triggerAttack() {
    if (this.player.attackCooldown > 0) return;
    this.player.attackTimer = 12;
    this.player.attackCooldown = 20;
    if (this.sound) this.sound.click();

    const reach = 64;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const en = this.enemies[i];
      const dx = en.x - this.player.x;
      const dy = en.y - this.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= reach + en.r) {
        const angDiff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - this.player.facing), Math.cos(Math.atan2(dy, dx) - this.player.facing)));
        if (angDiff < 1.35 || dist < 30) {
          en.hp -= 35;
          en.hitFlash = 8;
          en.x += Math.cos(this.player.facing) * 14;
          en.y += Math.sin(this.player.facing) * 14;
          this.spawnSparks(en.x, en.y, '#fbbf24', 8);
          if (en.hp <= 0) {
            this.score += en.kind === 'boss' ? 350 : 90;
            if (this.onScore) this.onScore(this.score);
            if (this.sound) this.sound.score();
            this.spawnSparks(en.x, en.y, '#f97316', 14);
            this.enemies.splice(i, 1);
          }
        }
      }
    }
  }

  triggerDash() {
    if (this.player.dashCooldown > 0) return;
    this.player.dashTimer = 10;
    this.player.dashCooldown = 48;
    this.player.invuln = 14;
    if (this.sound) this.sound.turbo();
    this.spawnSparks(this.player.x, this.player.y, '#f59e0b', 10);
  }

  spawnSparks(x, y, color, count) {
    const mult = this.quality === 'LOW' ? 0.35 : (this.quality === 'MED' || this.quality === 'MEDIUM' ? 0.65 : 1);
    const n = Math.max(2, Math.floor(count * mult));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1.5 + Math.random() * 3.2;
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 20, maxLife: 20, color });
    }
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
    const w = this.canvas.width;
    const h = this.canvas.height;
    const p = this.player;

    let mx = 0;
    let my = 0;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) my -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) my += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) mx -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) mx += 1;

    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      mx /= len;
      my /= len;
      p.facing = Math.atan2(my, mx);
      p.walkCycle += 0.25;
    }

    const moveSpeed = p.dashTimer > 0 ? 9.5 : 3.8;
    p.x = Math.max(28, Math.min(w - 28, p.x + (p.dashTimer > 0 ? Math.cos(p.facing) * moveSpeed : mx * moveSpeed)));
    p.y = Math.max(28, Math.min(h - 28, p.y + (p.dashTimer > 0 ? Math.sin(p.facing) * moveSpeed : my * moveSpeed)));

    if (p.attackTimer > 0) p.attackTimer--;
    if (p.attackCooldown > 0) p.attackCooldown--;
    if (p.dashTimer > 0) p.dashTimer--;
    if (p.dashCooldown > 0) p.dashCooldown--;
    if (p.invuln > 0) p.invuln--;

    // Relics collection
    for (const r of this.relics) {
      r.bob += 0.08;
      if (!r.collected && Math.hypot(r.x - p.x, r.y - p.y) < 28) {
        r.collected = true;
        this.relicsCollected++;
        this.score += 150;
        if (this.onScore) this.onScore(this.score);
        if (this.sound) this.sound.score();
        this.spawnSparks(r.x, r.y, '#fde047', 12);
      }
    }

    if (this.relicsCollected >= this.relicsTarget && this.enemies.length === 0) {
      this.portalOpen = true;
    }

    // Enemy AI
    for (const en of this.enemies) {
      if (en.hitFlash > 0) en.hitFlash--;
      const dx = p.x - en.x;
      const dy = p.y - en.y;
      const dist = Math.hypot(dx, dy) || 1;

      if (en.kind === 'archer') {
        if (dist > 220) {
          en.x += (dx / dist) * en.speed;
          en.y += (dy / dist) * en.speed;
        }
        en.cooldown--;
        if (en.cooldown <= 0) {
          en.cooldown = 110;
          this.projectiles.push({
            x: en.x, y: en.y,
            vx: (dx / dist) * 4.5, vy: (dy / dist) * 4.5,
            life: 130, color: '#c084fc'
          });
        }
      } else {
        en.x += (dx / dist) * en.speed;
        en.y += (dy / dist) * en.speed;
        if (en.kind === 'boss') {
          en.cooldown--;
          if (en.cooldown <= 0) {
            en.cooldown = 95;
            for (let k = -1; k <= 1; k++) {
              const ang = Math.atan2(dy, dx) + k * 0.25;
              this.projectiles.push({ x: en.x, y: en.y, vx: Math.cos(ang) * 4.2, vy: Math.sin(ang) * 4.2, life: 120, color: '#fb7185' });
            }
          }
        }
      }

      if (dist < en.r + 16 && p.invuln <= 0) {
        p.hp -= en.kind === 'boss' ? 20 : 12;
        p.invuln = 35;
        if (this.sound) this.sound.hit();
        this.spawnSparks(p.x, p.y, '#ef4444', 10);
        if (p.hp <= 0) {
          this.running = false;
          if (this.onGameOver) this.onGameOver(this.score);
          return;
        }
      }
    }

    // Enemy projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.x += pr.vx;
      pr.y += pr.vy;
      pr.life--;
      if (Math.hypot(pr.x - p.x, pr.y - p.y) < 18 && p.invuln <= 0) {
        p.hp -= 12;
        p.invuln = 30;
        this.projectiles.splice(i, 1);
        if (this.sound) this.sound.hit();
        if (p.hp <= 0) {
          this.running = false;
          if (this.onGameOver) this.onGameOver(this.score);
          return;
        }
        continue;
      }
      if (pr.life <= 0 || pr.x < 0 || pr.x > w || pr.y < 0 || pr.y > h) {
        this.projectiles.splice(i, 1);
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.life--;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    // Portal win
    if (this.portalOpen && Math.hypot(p.x - this.portal.x, p.y - this.portal.y) < this.portal.r + 16) {
      this.running = false;
      this.score += 300 + p.hp * 2;
      if (this.onScore) this.onScore(this.score);
      const stars = p.hp >= 75 ? 3 : (p.hp >= 40 ? 2 : 1);
      if (this.onStageComplete) this.onStageComplete(this.score, stars, this.currentLevel);
    }
  }

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;
    const realmIdx = Math.floor((this.currentLevel - 1) / 6) % 5;
    const groundColors = ['#2d4a35', '#343d46', '#1e3a3a', '#2c3e50', '#3d2424'];
    const tileColors = ['rgba(255,255,255,0.04)', 'rgba(251,191,36,0.04)', 'rgba(56,189,248,0.04)', 'rgba(148,163,184,0.05)', 'rgba(249,115,22,0.05)'];

    ctx.fillStyle = groundColors[realmIdx];
    ctx.fillRect(0, 0, w, h);

    // Cobblestone tile grid
    ctx.strokeStyle = tileColors[realmIdx];
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 48) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += 48) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    // Obstacles
    for (const ob of this.obstacles) {
      ctx.fillStyle = ob.destructible ? '#78350f' : '#475569';
      ctx.fillRect(ob.x, ob.y, ob.w, ob.h);
      ctx.strokeStyle = '#94a3b8';
      ctx.strokeRect(ob.x, ob.y, ob.w, ob.h);
    }

    // Sun Relics
    for (const r of this.relics) {
      if (r.collected) continue;
      const by = r.y + Math.sin(r.bob) * 4;
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(r.x, by - 12);
      ctx.lineTo(r.x + 10, by);
      ctx.lineTo(r.x, by + 12);
      ctx.lineTo(r.x - 10, by);
      ctx.closePath();
      ctx.fill();
    }

    // Portal
    ctx.save();
    ctx.strokeStyle = this.portalOpen ? '#38bdf8' : '#64748b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(this.portal.x, this.portal.y, this.portal.r, 0, Math.PI * 2);
    ctx.stroke();
    if (this.portalOpen) {
      ctx.fillStyle = 'rgba(56,189,248,0.28)';
      ctx.fill();
    }
    ctx.restore();

    // Enemies
    for (const en of this.enemies) {
      ctx.save();
      ctx.translate(en.x, en.y);
      ctx.fillStyle = en.hitFlash > 0 ? '#ffffff' : (en.kind === 'slime' ? '#22c55e' : (en.kind === 'archer' ? '#a855f7' : (en.kind === 'boss' ? '#e11d48' : '#64748b')));
      ctx.beginPath();
      ctx.arc(0, 0, en.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-en.r, -en.r - 8, en.r * 2, 4);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-en.r, -en.r - 8, (en.r * 2) * Math.max(0, en.hp / en.maxHp), 4);
      ctx.restore();
    }

    // Projectiles
    for (const pr of this.projectiles) {
      ctx.fillStyle = pr.color;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player Knight (articulated cape + helm + sword arc)
    const p = this.player;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.facing);
    if (p.invuln % 4 < 2) {
      // Cape
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.moveTo(-6, -10); ctx.lineTo(-22, 0); ctx.lineTo(-6, 10); ctx.closePath(); ctx.fill();
      // Armor body
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
      // Visor
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(4, -6, 7, 12);
      // Shield
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-2, -16, 10, 5);
    }
    if (p.attackTimer > 0) {
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, 44, -0.9, 0.9);
      ctx.stroke();
    }
    ctx.restore();

    // Particles
    for (const pt of this.particles) {
      ctx.globalAlpha = pt.life / pt.maxLife;
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;

    // HUD
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel}/30: KINGDOM OF EMBERFALL`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillStyle = '#fde047';
    ctx.fillText(`HP: ${Math.max(0, p.hp)}  |  RELICS: ${this.relicsCollected}/${this.relicsTarget}  |  FOES: ${this.enemies.length}`, 20, 52);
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
