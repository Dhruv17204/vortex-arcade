// 352 — Elemental Defense: Synergy Tower Defense with Elemental Resistances (30 Stages)

const ELEMENTS = {
  fire: { name: 'Fire Brazier', cost: 50, color: '#f97316', range: 135, rate: 32, dmg: 22 },
  frost: { name: 'Frost Prism', cost: 60, color: '#38bdf8', range: 145, rate: 36, dmg: 14 },
  storm: { name: 'Storm Tesla', cost: 75, color: '#a855f7', range: 155, rate: 26, dmg: 19 },
  earth: { name: 'Earth Monolith', cost: 85, color: '#eab308', range: 120, rate: 48, dmg: 38 }
};

export class ElementalDefense {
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
    this.essence = 160;
    this.lives = 15;
    this.wave = 1;
    this.maxWaves = 3;
    this.selectedElem = 'fire';
    this.speedMult = 1;

    this.waypoints = [];
    this.pads = [];
    this.towers = [];
    this.enemies = [];
    this.projectiles = [];
    this.particles = [];
    this.spawnTimer = 0;
    this.toSpawn = 0;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleMouseDown = this.handleMouseDown.bind(this);
  }

  getControls() {
    return 'Click Pad: Build Spire | 1: Fire 2: Frost 3: Storm 4: Earth | F: 2x Speed | P: Pause | R: Restart';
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
    this.essence = 160 + Math.min(80, this.currentLevel * 5);
    this.lives = 15;
    this.wave = 1;
    this.maxWaves = 3 + Math.floor(this.currentLevel / 10);
    this.towers = [];
    this.enemies = [];
    this.projectiles = [];
    this.particles = [];

    const yOff = ((this.currentLevel % 3) - 1) * 35;
    this.waypoints = [
      { x: 0, y: h * 0.5 + yOff },
      { x: w * 0.25, y: h * 0.26 },
      { x: w * 0.52, y: h * 0.72 },
      { x: w * 0.78, y: h * 0.3 },
      { x: w, y: h * 0.52 }
    ];

    this.pads = [
      { x: w * 0.18, y: h * 0.56 },
      { x: w * 0.34, y: h * 0.24 },
      { x: w * 0.48, y: h * 0.48 },
      { x: w * 0.58, y: h * 0.78 },
      { x: w * 0.74, y: h * 0.2 },
      { x: w * 0.86, y: h * 0.58 }
    ];
    this.startWave();
  }

  startWave() {
    this.toSpawn = 6 + this.wave * 3 + Math.floor(this.currentLevel * 0.4);
    this.spawnTimer = 20;
  }

  buildAtPad(padIdx) {
    const pad = this.pads[padIdx];
    if (!pad) return false;
    const existing = this.towers.find(t => t.padIdx === padIdx);
    const spec = ELEMENTS[this.selectedElem];
    if (existing) {
      if (this.essence >= 65 && existing.tier < 3) {
        this.essence -= 65;
        existing.tier++;
        existing.dmg = Math.round(existing.dmg * 1.45);
        if (this.sound) this.sound.score();
        return true;
      }
      return false;
    }
    if (this.essence < spec.cost) {
      if (this.sound) this.sound.hit();
      return false;
    }
    this.essence -= spec.cost;
    this.towers.push({
      padIdx,
      x: pad.x, y: pad.y,
      elem: this.selectedElem,
      color: spec.color,
      range: spec.range,
      rate: spec.rate,
      dmg: spec.dmg,
      tier: 1,
      cd: 0
    });
    if (this.sound) this.sound.click();
    return true;
  }

  attachListeners() {
    if (this.listenersAttached) return;
    window.addEventListener('keydown', this.handleKeyDown);
    if (this.canvas) this.canvas.addEventListener('mousedown', this.handleMouseDown);
    this.listenersAttached = true;
  }

  detachListeners() {
    if (!this.listenersAttached) return;
    window.removeEventListener('keydown', this.handleKeyDown);
    if (this.canvas) this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    this.listenersAttached = false;
  }

  handleMouseDown(e) {
    if (!this.canvas || !this.running || this.paused) return;
    const rect = this.canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / (rect.width || 1)) * this.canvas.width;
    const my = ((e.clientY - rect.top) / (rect.height || 1)) * this.canvas.height;
    for (let i = 0; i < this.pads.length; i++) {
      if (Math.hypot(mx - this.pads[i].x, my - this.pads[i].y) <= 28) {
        this.buildAtPad(i);
        break;
      }
    }
  }

  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'KeyP') { this.togglePause(); return; }
    if (e.code === 'KeyR') { this.restart(); return; }
    if (e.code === 'Digit1') this.selectedElem = 'fire';
    else if (e.code === 'Digit2') this.selectedElem = 'frost';
    else if (e.code === 'Digit3') this.selectedElem = 'storm';
    else if (e.code === 'Digit4') this.selectedElem = 'earth';
    else if (e.code === 'KeyF') this.speedMult = this.speedMult === 1 ? 2 : 1;
  }

  start() {
    this.running = true;
    this.paused = false;
    this.loop();
  }

  restart() {
    this.score = 0;
    this.paused = false;
    this.speedMult = 1;
    this.setupStage();
    this.attachListeners();
    this.running = true;
    if (!this.animId) this.loop();
  }

  stepSimulation() {
    // Spawn enemies
    if (this.toSpawn > 0) {
      this.spawnTimer--;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = 42;
        this.toSpawn--;
        const resists = ['fire', 'frost', 'storm', 'earth'];
        const resist = resists[(this.toSpawn + this.currentLevel) % 4];
        const hp = 45 + this.currentLevel * 8 + this.wave * 15;
        this.enemies.push({
          x: this.waypoints[0].x,
          y: this.waypoints[0].y,
          wpIdx: 1,
          hp, maxHp: hp,
          speed: 1.35 + this.currentLevel * 0.025,
          resist,
          chilled: 0,
          primed: null
        });
      }
    }

    // Move enemies along waypoints
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const en = this.enemies[i];
      const wp = this.waypoints[en.wpIdx];
      if (!wp) {
        this.lives--;
        this.enemies.splice(i, 1);
        if (this.sound) this.sound.hit();
        if (this.lives <= 0) {
          this.running = false;
          if (this.onGameOver) this.onGameOver(this.score);
          return;
        }
        continue;
      }
      const dx = wp.x - en.x;
      const dy = wp.y - en.y;
      const dist = Math.hypot(dx, dy);
      const sp = en.chilled > 0 ? en.speed * 0.55 : en.speed;
      if (en.chilled > 0) en.chilled--;
      if (dist <= sp + 2) {
        en.wpIdx++;
      } else {
        en.x += (dx / dist) * sp;
        en.y += (dy / dist) * sp;
      }
    }

    // Towers shoot
    for (const t of this.towers) {
      if (t.cd > 0) { t.cd--; continue; }
      const target = this.enemies.find(en => Math.hypot(en.x - t.x, en.y - t.y) <= t.range);
      if (target) {
        t.cd = t.rate;
        this.projectiles.push({ x: t.x, y: t.y, target, elem: t.elem, dmg: t.dmg, color: t.color });
      }
    }

    // Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      const tgt = pr.target;
      if (!tgt || tgt.hp <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }
      const dx = tgt.x - pr.x;
      const dy = tgt.y - pr.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 10) {
        let mult = tgt.resist === pr.elem ? 0.5 : 1.0;
        if (tgt.primed && tgt.primed !== pr.elem) {
          mult *= 1.5; // Elemental reaction combo!
          tgt.primed = null;
        } else {
          tgt.primed = pr.elem;
        }
        if (pr.elem === 'frost') tgt.chilled = 90;
        tgt.hp -= Math.round(pr.dmg * mult);
        this.projectiles.splice(i, 1);
        if (tgt.hp <= 0) {
          const idx = this.enemies.indexOf(tgt);
          if (idx >= 0) this.enemies.splice(idx, 1);
          this.essence += 16;
          this.score += 50;
          if (this.onScore) this.onScore(this.score);
          if (this.sound) this.sound.score();
        }
      } else {
        pr.x += (dx / dist) * 8;
        pr.y += (dy / dist) * 8;
      }
    }

    if (this.toSpawn === 0 && this.enemies.length === 0) {
      if (this.wave < this.maxWaves) {
        this.wave++;
        this.essence += 35;
        this.startWave();
      } else {
        this.running = false;
        this.score += this.lives * 30;
        if (this.onScore) this.onScore(this.score);
        const stars = this.lives >= 12 ? 3 : (this.lives >= 6 ? 2 : 1);
        if (this.onStageComplete) this.onStageComplete(this.score, stars, this.currentLevel);
      }
    }
  }

  update() {
    if (!this.running || this.paused) return;
    for (let s = 0; s < this.speedMult; s++) {
      if (!this.running) break;
      this.stepSimulation();
    }
  }

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = '#132620';
    ctx.fillRect(0, 0, w, h);

    // Path
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 36;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    this.waypoints.forEach((wp, i) => (i === 0 ? ctx.moveTo(wp.x, wp.y) : ctx.lineTo(wp.x, wp.y)));
    ctx.stroke();

    // Pads
    for (const pad of this.pads) {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath(); ctx.arc(pad.x, pad.y, 20, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Towers
    for (const t of this.towers) {
      ctx.fillStyle = t.color;
      ctx.beginPath(); ctx.arc(t.x, t.y, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText(`T${t.tier}`, t.x - 7, t.y + 4);
    }

    // Enemies
    for (const en of this.enemies) {
      ctx.fillStyle = ELEMENTS[en.resist]?.color || '#e2e8f0';
      ctx.beginPath(); ctx.arc(en.x, en.y, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(en.x - 12, en.y - 18, 24 * Math.max(0, en.hp / en.maxHp), 3);
    }

    // Projectiles
    for (const pr of this.projectiles) {
      ctx.fillStyle = pr.color;
      ctx.beginPath(); ctx.arc(pr.x, pr.y, 4, 0, Math.PI * 2); ctx.fill();
    }

    // HUD
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel}/30: ELEMENTAL DEFENSE`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillStyle = '#fde047';
    ctx.fillText(`ESSENCE: ${this.essence}  |  LIVES: ${this.lives}  |  WAVE: ${this.wave}/${this.maxWaves}  |  ELEM: ${this.selectedElem.toUpperCase()} (${ELEMENTS[this.selectedElem].cost})  |  ${this.speedMult}X`, 20, 52);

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
