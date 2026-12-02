// Monster Merge Army - Tactical Grid Merge Combat with 30 Levels
export class MonsterMergeArmy {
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
    this.gold = 200;
    this.currentLevel = 1;

    // 3x4 Grid for player units
    this.grid = [];
    this.selectedCell = null;
    this.state = 'prep'; // 'prep', 'battle'

    this.playerArmy = [];
    this.enemyArmy = [];

    this.tierData = [
      { tier: 1, name: 'Squire', hp: 80, dmg: 14, color: '#38bdf8' },
      { tier: 2, name: 'Knight', hp: 160, dmg: 28, color: '#10b981' },
      { tier: 3, name: 'Champion', hp: 320, dmg: 60, color: '#f59e0b' },
      { tier: 4, name: 'Dragon Rider', hp: 650, dmg: 130, color: '#e05252' }
    ];

    this.handleClick = this.handleClick.bind(this);
  }

  getControls() {
    return 'Click Empty Cell: Recruit Unit ($50) | Click & Merge Same Tier: Evolve | Click [START BATTLE]: Fight Wave';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.attachListeners();
    this.setupPrep();
  }

  setLevel(levelNum, profile) {
    this.currentLevel = levelNum;
    this.gold += 150;
    this.setupPrep();
  }

  setupPrep() {
    this.state = 'prep';
    this.grid = [];
    for (let r = 0; r < 3; r++) {
      this.grid[r] = [];
      for (let c = 0; c < 4; c++) {
        this.grid[r][c] = (r === 2 && c === 1) ? 1 : null; // Starter unit
      }
    }
  }

  attachListeners() {
    if (this.listenersAttached) return;
    if (this.canvas) {
      this.canvas.addEventListener('click', this.handleClick);
    }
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
    if (!this.running || this.state !== 'prep') return;

    const rect = this.canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (this.canvas.width / rect.width);
    const my = (e.clientY - rect.top) * (this.canvas.height / rect.height);

    // Check Start Battle Button (X: 400, Y: 460, W: 160, H: 45)
    if (mx >= 400 && mx <= 560 && my >= 460 && my <= 505) {
      this.startBattle();
      return;
    }

    // Check Recruit Button (X: 200, Y: 460, W: 140, H: 45)
    if (mx >= 200 && mx <= 340 && my >= 460 && my <= 505) {
      this.recruitUnit();
      return;
    }

    // Check Grid click (3x4 at X: 260, Y: 220)
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        const cx = 310 + c * 85;
        const cy = 230 + r * 70;
        if (mx >= cx - 35 && mx <= cx + 35 && my >= cy - 25 && my <= cy + 25) {
          this.handleCellClick(r, c);
          return;
        }
      }
    }
  }

  recruitUnit() {
    if (this.gold >= 50) {
      // Find first empty cell
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 4; c++) {
          if (!this.grid[r][c]) {
            this.grid[r][c] = 1;
            this.gold -= 50;
            if (this.sound) this.sound.score();
            return;
          }
        }
      }
    }
  }

  handleCellClick(r, c) {
    if (this.selectedCell === null) {
      if (this.grid[r][c]) {
        this.selectedCell = { r, c };
        if (this.sound) this.sound.click();
      }
    } else {
      const src = this.selectedCell;
      if (src.r === r && src.c === c) {
        this.selectedCell = null;
        return;
      }

      if (this.grid[r][c] === this.grid[src.r][src.c]) {
        // Merge! Tier up!
        const newTier = Math.min(4, this.grid[r][c] + 1);
        this.grid[r][c] = newTier;
        this.grid[src.r][src.c] = null;
        this.selectedCell = null;
        if (this.sound) this.sound.levelUp();
      } else {
        // Move or swap
        const temp = this.grid[r][c];
        this.grid[r][c] = this.grid[src.r][src.c];
        this.grid[src.r][src.c] = temp;
        this.selectedCell = null;
        if (this.sound) this.sound.click();
      }
    }
  }

  startBattle() {
    this.state = 'battle';
    if (this.sound) this.sound.launch();

    // Compile player units
    this.playerArmy = [];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        if (this.grid[r][c]) {
          const tier = this.tierData[this.grid[r][c] - 1];
          this.playerArmy.push({
            x: 240 + c * 50,
            y: 300 + r * 50,
            hp: tier.hp,
            maxHp: tier.hp,
            dmg: tier.dmg,
            color: tier.color,
            cooldown: 0
          });
        }
      }
    }

    // Spawn enemy wave
    this.enemyArmy = [];
    const numEnemies = 2 + this.currentLevel;
    for (let i = 0; i < numEnemies; i++) {
      this.enemyArmy.push({
        x: 640 + (i % 3) * 50,
        y: 280 + Math.floor(i / 3) * 50,
        hp: 70 + this.currentLevel * 20,
        maxHp: 70 + this.currentLevel * 20,
        dmg: 12 + this.currentLevel * 3,
        color: '#e05252',
        cooldown: 0
      });
    }
  }

  start() {
    this.running = true;
    this.loop();
  }

  restart() {
    this.score = 0;
    this.gold = 200;
    this.setupPrep();
    this.attachListeners();
    this.running = true;
  }

  update() {
    if (!this.running || this.state !== 'battle') return;

    // Automated Combat Resolution
    this.playerArmy.forEach(p => {
      if (p.cooldown > 0) p.cooldown--;
      else if (this.enemyArmy.length > 0) {
        const target = this.enemyArmy[0];
        target.hp -= p.dmg;
        p.cooldown = 40;
        if (this.sound) this.sound.impact();
      }
    });

    this.enemyArmy.forEach(e => {
      if (e.cooldown > 0) e.cooldown--;
      else if (this.playerArmy.length > 0) {
        const target = this.playerArmy[0];
        target.hp -= e.dmg;
        e.cooldown = 45;
        if (this.sound) this.sound.impact();
      }
    });

    // Remove dead units
    this.enemyArmy = this.enemyArmy.filter(e => e.hp > 0);
    this.playerArmy = this.playerArmy.filter(p => p.hp > 0);

    // Battle victory?
    if (this.enemyArmy.length === 0) {
      if (this.sound) this.sound.levelUp();
      this.score += 800;
      this.gold += 120;
      this.state = 'prep';
      if (this.onScore) this.onScore(this.score);
    } else if (this.playerArmy.length === 0) {
      this.running = false;
      if (this.onGameOver) this.onGameOver(this.score);
    }
  }

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    // Arena Floor
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    if (this.state === 'prep') {
      // Draw 3x4 Grid
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 4; c++) {
          const cx = 310 + c * 85;
          const cy = 230 + r * 70;
          const isSelected = this.selectedCell && this.selectedCell.r === r && this.selectedCell.c === c;

          ctx.fillStyle = isSelected ? '#334155' : '#1e293b';
          ctx.strokeStyle = isSelected ? '#d6a85f' : '#475569';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(cx - 35, cy - 25, 70, 50, 6);
          ctx.fill();
          ctx.stroke();

          // Draw Unit if cell occupied
          const tierIdx = this.grid[r][c];
          if (tierIdx) {
            const t = this.tierData[tierIdx - 1];
            ctx.fillStyle = t.color;
            ctx.beginPath();
            ctx.arc(cx, cy, 18, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#fff';
            ctx.font = '700 11px monospace';
            ctx.fillText(`T${tierIdx}`, cx - 6, cy + 4);
          }
        }
      }

      // Buttons
      ctx.fillStyle = '#10b981';
      ctx.roundRect(200, 460, 140, 45, 6);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '700 13px "Syne", sans-serif';
      ctx.fillText('RECRUIT ($50)', 220, 488);

      ctx.fillStyle = '#d6a85f';
      ctx.roundRect(400, 460, 160, 45, 6);
      ctx.fill();
      ctx.fillStyle = '#07090e';
      ctx.fillText('START BATTLE ▶', 420, 488);
    } else {
      // Battle visualization
      this.playerArmy.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 16, 0, Math.PI * 2);
        ctx.fill();
      });

      this.enemyArmy.forEach(e => {
        ctx.fillStyle = e.color;
        ctx.beginPath();
        ctx.arc(e.x, e.y, 16, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // HUD
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel} / 30: MONSTER MERGE`, 24, 45);

    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillStyle = '#d6a85f';
    ctx.fillText(`TREASURY: 🪙 ${this.gold}`, 24, 75);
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
