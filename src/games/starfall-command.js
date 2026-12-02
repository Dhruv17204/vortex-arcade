// 201 — Starfall Command: Orbital Colony Twin-Stick Space Defense (30 Stages)

export class StarfallCommand {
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
    this.mouse = { x: 480, y: 120, down: false };

    this.ship = { x: 480, y: 400, angle: -Math.PI / 2, hull: 100, weaponTier: 1, fireCd: 0, empCd: 0 };
    this.colonyHp = 100;
    this.scrap = 0;
    this.wave = 1;
    this.maxWaves = 3;
    this.enemies = [];
    this.bullets = [];
    this.enemyBullets = [];
    this.pickups = [];
    this.particles = [];
    this.stars = [];
    this.empWave = null;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleMouseDown = this.handleMouseDown.bind(this);
    this.handleMouseUp = this.handleMouseUp.bind(this);
  }

  getControls() {
    return 'WASD / Arrows: Thrusters | Mouse / J: Aim & Fire | Space: EMP Nova | 1/2: Upgrade Weapon | P: Pause | R: Restart';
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
    const w = this.canvas ? this.canvas.width : 960;
    const h = this.canvas ? this.canvas.height : 540;
    this.ship = { x: w / 2, y: h - 110, angle: -Math.PI / 2, hull: 100, weaponTier: 1, fireCd: 0, empCd: 0 };
    this.colonyHp = 100;
    this.scrap = 0;
    this.wave = 1;
    this.maxWaves = 3 + Math.floor(this.currentLevel / 10);
    this.bullets = [];
    this.enemyBullets = [];
    this.pickups = [];
    this.particles = [];
    this.empWave = null;
    this.stars = Array.from({ length: 55 }, (_, i) => ({
      x: (i * 173) % w,
      y: (i * 97) % h,
      s: 1 + (i % 2),
      sp: 0.4 + (i % 3) * 0.35
    }));
    this.spawnWave();
  }

  spawnWave() {
    const w = this.canvas ? this.canvas.width : 960;
    const count = 5 + this.wave * 2 + Math.floor(this.currentLevel * 0.4);
    this.enemies = [];
    for (let i = 0; i < count; i++) {
      const kind = i % 4 === 0 ? 'bomber' : (i % 3 === 0 ? 'lancer' : 'scout');
      this.enemies.push({
        x: 70 + ((i * 119 + this.wave * 41) % Math.max(200, w - 140)),
        y: -30 - i * 38,
        kind,
        hp: (kind === 'bomber' ? 50 : 25) + this.currentLevel * 3,
        speed: (kind === 'scout' ? 1.55 : 1.05) + this.currentLevel * 0.03,
        r: kind === 'bomber' ? 18 : 13,
        cd: 50 + (i * 19) % 70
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
      window.addEventListener('mouseup', this.handleMouseUp);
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
      window.removeEventListener('mouseup', this.handleMouseUp);
    }
    this.listenersAttached = false;
  }

  handleMouseMove(e) {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = ((e.clientX - rect.left) / (rect.width || 1)) * this.canvas.width;
    this.mouse.y = ((e.clientY - rect.top) / (rect.height || 1)) * this.canvas.height;
    this.ship.angle = Math.atan2(this.mouse.y - this.ship.y, this.mouse.x - this.ship.x);
  }

  handleMouseDown(e) {
    this.handleMouseMove(e);
    this.mouse.down = true;
  }

  handleMouseUp() {
    this.mouse.down = false;
  }

  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (this.paused) return;
    if (e.code === 'Space') {
      e.preventDefault();
      this.triggerEmp();
    } else if ((e.code === 'Digit1' || e.code === 'Digit2') && this.scrap >= 30 && this.ship.weaponTier < 3) {
      this.scrap -= 30;
      this.ship.weaponTier++;
      if (this.sound) this.sound.score();
    }
  }

  handleKeyUp(e) {
    this.keys[e.code] = false;
  }

  triggerEmp() {
    if (this.ship.empCd > 0) return;
    this.ship.empCd = 240;
    this.empWave = { x: this.ship.x, y: this.ship.y, r: 10, maxR: 260 };
    if (this.sound) this.sound.turbo();
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const en = this.enemies[i];
      if (Math.hypot(en.x - this.ship.x, en.y - this.ship.y) <= 260) {
        en.hp -= 45;
        if (en.hp <= 0) {
          this.score += 75;
          this.scrap += 10;
          this.spawnExplosion(en.x, en.y, '#38bdf8');
          this.enemies.splice(i, 1);
        }
      }
    }
    if (this.onScore) this.onScore(this.score);
  }

  fireWeapons() {
    if (this.ship.fireCd > 0) return;
    this.ship.fireCd = this.ship.weaponTier >= 3 ? 8 : 11;
    if (this.sound) this.sound.click();
    const spread = this.ship.weaponTier === 1 ? [0] : (this.ship.weaponTier === 2 ? [-0.12, 0.12] : [-0.18, 0, 0.18]);
    for (const off of spread) {
      const ang = this.ship.angle + off;
      this.bullets.push({
        x: this.ship.x + Math.cos(ang) * 18,
        y: this.ship.y + Math.sin(ang) * 18,
        vx: Math.cos(ang) * 9,
        vy: Math.sin(ang) * 9
      });
    }
  }

  spawnExplosion(x, y, color) {
    const count = this.quality === 'LOW' ? 4 : 10;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1.2 + Math.random() * 3.5;
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 22, maxLife: 22, color });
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
    const s = this.ship;

    for (const st of this.stars) {
      st.y = (st.y + st.sp) % h;
    }

    let dx = 0;
    let dy = 0;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) dx -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) dx += 1;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) dy -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) dy += 1;
    s.x = Math.max(24, Math.min(w - 24, s.x + dx * 4.8));
    s.y = Math.max(24, Math.min(h - 44, s.y + dy * 4.8));

    if (s.fireCd > 0) s.fireCd--;
    if (s.empCd > 0) s.empCd--;
    if (this.mouse.down || this.keys['KeyJ']) this.fireWeapons();

    if (this.empWave) {
      this.empWave.r += 16;
      if (this.empWave.r >= this.empWave.maxR) this.empWave = null;
    }

    // Player bullets
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.x += b.vx;
      b.y += b.vy;
      if (b.x < 0 || b.x > w || b.y < 0 || b.y > h) {
        this.bullets.splice(i, 1);
        continue;
      }
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const en = this.enemies[j];
        if (Math.hypot(b.x - en.x, b.y - en.y) <= en.r + 4) {
          en.hp -= 20;
          this.bullets.splice(i, 1);
          if (en.hp <= 0) {
            this.score += en.kind === 'bomber' ? 120 : 60;
            this.scrap += 12;
            if (this.onScore) this.onScore(this.score);
            if (this.sound) this.sound.score();
            this.spawnExplosion(en.x, en.y, '#f97316');
            this.enemies.splice(j, 1);
          }
          break;
        }
      }
    }

    // Enemies
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const en = this.enemies[i];
      en.y += en.speed;
      en.cd--;
      if (en.kind === 'lancer' && en.cd <= 0 && en.y > 20) {
        en.cd = 110;
        const ang = Math.atan2(s.y - en.y, s.x - en.x);
        this.enemyBullets.push({ x: en.x, y: en.y, vx: Math.cos(ang) * 4, vy: Math.sin(ang) * 4 });
      }
      if (Math.hypot(en.x - s.x, en.y - s.y) < en.r + 16) {
        s.hull -= 20;
        this.spawnExplosion(en.x, en.y, '#ef4444');
        this.enemies.splice(i, 1);
        if (this.sound) this.sound.hit();
        if (s.hull <= 0) {
          this.running = false;
          if (this.onGameOver) this.onGameOver(this.score);
          return;
        }
      } else if (en.y > h - 22) {
        this.colonyHp -= 18;
        this.enemies.splice(i, 1);
        if (this.sound) this.sound.hit();
        if (this.colonyHp <= 0) {
          this.running = false;
          if (this.onGameOver) this.onGameOver(this.score);
          return;
        }
      }
    }

    // Enemy bullets
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const eb = this.enemyBullets[i];
      eb.x += eb.vx;
      eb.y += eb.vy;
      if (Math.hypot(eb.x - s.x, eb.y - s.y) < 16) {
        s.hull -= 12;
        this.enemyBullets.splice(i, 1);
        if (this.sound) this.sound.hit();
        if (s.hull <= 0) {
          this.running = false;
          if (this.onGameOver) this.onGameOver(this.score);
          return;
        }
      } else if (eb.y > h || eb.x < 0 || eb.x > w) {
        this.enemyBullets.splice(i, 1);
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

    // Wave progression
    if (this.enemies.length === 0) {
      if (this.wave < this.maxWaves) {
        this.wave++;
        this.spawnWave();
      } else {
        this.running = false;
        this.score += this.colonyHp * 3;
        if (this.onScore) this.onScore(this.score);
        const stars = this.colonyHp >= 80 ? 3 : (this.colonyHp >= 45 ? 2 : 1);
        if (this.onStageComplete) this.onStageComplete(this.score, stars, this.currentLevel);
      }
    }
  }

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = '#070b18';
    ctx.fillRect(0, 0, w, h);

    // Starfield
    ctx.fillStyle = 'rgba(226,232,240,0.6)';
    for (const st of this.stars) {
      ctx.fillRect(st.x, st.y, st.s, st.s);
    }

    // Colony Dome Horizon
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, h - 22, w, 22);
    ctx.fillStyle = this.colonyHp > 40 ? '#38bdf8' : '#ef4444';
    ctx.fillRect(0, h - 22, w * Math.max(0, this.colonyHp / 100), 4);

    if (this.empWave) {
      ctx.strokeStyle = 'rgba(56,189,248,0.65)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(this.empWave.x, this.empWave.y, this.empWave.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Bullets
    ctx.fillStyle = '#fde047';
    for (const b of this.bullets) {
      ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fb7185';
    for (const eb of this.enemyBullets) {
      ctx.beginPath(); ctx.arc(eb.x, eb.y, 4, 0, Math.PI * 2); ctx.fill();
    }

    // Enemies
    for (const en of this.enemies) {
      ctx.save();
      ctx.translate(en.x, en.y);
      ctx.fillStyle = en.kind === 'bomber' ? '#e11d48' : (en.kind === 'lancer' ? '#a855f7' : '#34d399');
      ctx.beginPath();
      ctx.moveTo(0, en.r);
      ctx.lineTo(-en.r, -en.r);
      ctx.lineTo(en.r, -en.r);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Vanguard Starfighter
    const s = this.ship;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle + Math.PI / 2);
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(15, 14);
    ctx.lineTo(0, 8);
    ctx.lineTo(-15, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, -3, 4, 0, Math.PI * 2);
    ctx.fill();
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
    ctx.fillText(`SECTOR ${this.currentLevel}/30: STARFALL COMMAND`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`WAVE ${this.wave}/${this.maxWaves}  |  HULL: ${Math.max(0, s.hull)}  |  COLONY: ${Math.max(0, this.colonyHp)}%  |  SCRAP: ${this.scrap}  |  TIER: ${s.weaponTier}`, 20, 52);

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
