// Tower Defense Kingdom - Strategic Medieval Lane Defense with 30 Levels
export class TowerDefenseKingdom {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;

    this.running = false;
    this.animId = null;
    this.listenersAttached = false;

    this.score = 0;
    this.gold = 350;
    this.castleHp = 100;
    this.currentLevel = 1;

    // Path waypoints (S-curve through kingdom)
    this.waypoints = [
      { x: 0, y: 140 },
      { x: 300, y: 140 },
      { x: 300, y: 380 },
      { x: 650, y: 380 },
      { x: 650, y: 180 },
      { x: 960, y: 180 }
    ];

    // Towers placed by player
    this.towers = [];
    this.towerTypes = [
      { id: 'archer', label: 'Archer ($100)', cost: 100, range: 120, damage: 15, color: '#10b981' },
      { id: 'cannon', label: 'Cannon ($175)', cost: 175, range: 90, damage: 45, color: '#f59e0b' },
      { id: 'frost', label: 'Frost Mage ($150)', cost: 150, range: 110, damage: 10, slow: 0.5, color: '#38bdf8' }
    ];
    this.selectedType = 'archer';

    this.creeps = [];
    this.projectiles = [];
    this.waveNumber = 1;
    this.spawnTimer = 0;
    this.creepsRemaining = 12;

    this.handleClick = this.handleClick.bind(this);
  }

  getControls() {
    return '1-3: Select Tower Type (Archer / Cannon / Frost) | Click Ground: Build Defensive Tower';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.attachListeners();
    this.startWave();
  }

  setLevel(levelNum, profile) {
    this.currentLevel = levelNum;
    this.gold = 350 + levelNum * 50;
    this.castleHp = 100;
    this.startWave();
  }

  startWave() {
    this.creepsRemaining = 12 + this.currentLevel * 3;
    this.creeps = [];
    this.projectiles = [];
  }

  attachListeners() {
    if (this.listenersAttached) return;
    if (this.canvas) {
      this.canvas.addEventListener('click', this.handleClick);
    }
    window.addEventListener('keydown', (e) => {
      if (e.key === '1') this.selectedType = 'archer';
      if (e.key === '2') this.selectedType = 'cannon';
      if (e.key === '3') this.selectedType = 'frost';
      if (this.sound) this.sound.click();
    });
    this.listenersAttached = true;
  }

  detachListeners() {
    if (!this.listenersAttached) return;
    if (this.canvas) {
      this.canvas.removeEventListener('click', this.handleClick);
    }
    this.listenersAttached = false;
  }

  handleClick(e) {
    if (!this.running) return;

    const rect = this.canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (this.canvas.width / rect.width);
    const my = (e.clientY - rect.top) * (this.canvas.height / rect.height);

    // Can't build on top of UI or directly on road path
    if (my < 80 || my > 490) return;

    const towerType = this.towerTypes.find(t => t.id === this.selectedType);
    if (this.gold >= towerType.cost) {
      this.gold -= towerType.cost;
      this.towers.push({
        x: mx,
        y: my,
        type: towerType,
        cooldown: 0
      });
      if (this.sound) this.sound.score();
    } else {
      if (this.sound) this.sound.impact();
    }
  }

  start() {
    this.running = true;
    this.loop();
  }

  restart() {
    this.score = 0;
    this.gold = 350;
    this.castleHp = 100;
    this.towers = [];
    this.startWave();
    this.attachListeners();
    this.running = true;
  }

  update() {
    if (!this.running) return;

    // Spawn creeps
    this.spawnTimer++;
    if (this.spawnTimer > 60 && this.creepsRemaining > 0) {
      this.spawnTimer = 0;
      this.creepsRemaining--;
      this.creeps.push({
        wpIndex: 0,
        x: this.waypoints[0].x,
        y: this.waypoints[0].y,
        hp: 60 + this.currentLevel * 15,
        maxHp: 60 + this.currentLevel * 15,
        speed: 1.6,
        r: 12
      });
    }

    // Move creeps along waypoints
    for (let i = this.creeps.length - 1; i >= 0; i--) {
      const c = this.creeps[i];
      const targetWp = this.waypoints[c.wpIndex + 1];

      if (!targetWp) {
        // Creep breached castle!
        this.castleHp -= 10;
        this.creeps.splice(i, 1);
        if (this.sound) this.sound.impact();

        if (this.castleHp <= 0) {
          this.castleHp = 0;
          this.running = false;
          if (this.onGameOver) this.onGameOver(this.score);
          return;
        }
        continue;
      }

      const dx = targetWp.x - c.x;
      const dy = targetWp.y - c.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 4) {
        c.wpIndex++;
      } else {
        c.x += (dx / dist) * c.speed;
        c.y += (dy / dist) * c.speed;
      }
    }

    // Towers target creeps
    this.towers.forEach(t => {
      if (t.cooldown > 0) t.cooldown--;
      else {
        // Find creep within range
        const target = this.creeps.find(c => Math.hypot(c.x - t.x, c.y - t.y) < t.type.range);
        if (target) {
          t.cooldown = t.type.id === 'cannon' ? 50 : 25;
          this.projectiles.push({
            x: t.x,
            y: t.y,
            target,
            damage: t.type.damage,
            color: t.type.color
          });
          if (this.sound) this.sound.shoot();
        }
      }
    });

    // Update Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      const dx = p.target.x - p.x;
      const dy = p.target.y - p.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 10) {
        p.target.hp -= p.damage;
        this.projectiles.splice(i, 1);

        if (p.target.hp <= 0) {
          const cIdx = this.creeps.indexOf(p.target);
          if (cIdx !== -1) {
            this.creeps.splice(cIdx, 1);
            this.gold += 25;
            this.score += 150;
            if (this.onScore) this.onScore(this.score);
          }
        }
      } else {
        p.x += (dx / dist) * 12;
        p.y += (dy / dist) * 12;
      }
    }
  }

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    // Grass Field
    ctx.fillStyle = '#062816';
    ctx.fillRect(0, 0, w, h);

    // Stone Cobblestone Path (40px wide along waypoints)
    ctx.strokeStyle = '#44403c';
    ctx.lineWidth = 42;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    this.waypoints.forEach((wp, idx) => {
      if (idx === 0) ctx.moveTo(wp.x, wp.y);
      else ctx.lineTo(wp.x, wp.y);
    });
    ctx.stroke();

    // Towers
    this.towers.forEach(t => {
      ctx.fillStyle = t.type.color;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // Creeps
    this.creeps.forEach(c => {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.fill();

      // HP bar
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(c.x - 12, c.y - 18, 24, 4);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(c.x - 12, c.y - 18, 24 * (c.hp / c.maxHp), 4);
    });

    // Projectiles
    this.projectiles.forEach(p => {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // HUD (Castle HP, Gold, Stage)
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel} / 30: KINGDOM DEFENSE`, 24, 40);

    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillStyle = '#d6a85f';
    ctx.fillText(`GOLD: 🪙 ${this.gold}`, 24, 65);

    ctx.fillStyle = this.castleHp > 40 ? '#10b981' : '#ef4444';
    ctx.fillText(`CASTLE GATE: 🛡️ ${this.castleHp}%`, 24, 90);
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
    this.detachListeners();
  }
}
