// Piano Tiles - High-Speed Musical Rhythm Tapper with 30 Levels
export class PianoTiles {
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
    this.combo = 0;
    this.currentLevel = 1;
    this.speed = 7;

    // 4 Musical Lanes (D, F, J, K)
    this.laneKeys = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'];
    this.laneX = [330, 430, 530, 630];
    this.laneWidth = 100;

    // Descending Musical Tiles
    this.tiles = [];
    this.melodyIndex = 0;
    this.tileHeight = 130;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleClick = this.handleClick.bind(this);
  }

  getControls() {
    return 'D / F / J / K or Click Tiles: Tap Descending Piano Keys in Rhythm';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.attachListeners();
    this.spawnInitialTiles();
  }

  setLevel(levelNum, profile) {
    this.currentLevel = levelNum;
    this.speed = 7 + (levelNum - 1) * 0.35;
    this.spawnInitialTiles();
  }

  spawnInitialTiles() {
    this.tiles = [];
    this.melodyIndex = 0;
    for (let i = 0; i < 6; i++) {
      const lane = Math.floor(Math.random() * 4);
      this.tiles.push({
        lane,
        y: 350 - i * this.tileHeight,
        note: (this.melodyIndex++) % 14,
        tapped: false
      });
    }
  }

  attachListeners() {
    if (this.listenersAttached) return;
    window.addEventListener('keydown', this.handleKeyDown);
    if (this.canvas) {
      this.canvas.addEventListener('click', this.handleClick);
    }
    this.listenersAttached = true;
  }

  detachListeners() {
    if (!this.listenersAttached) return;
    window.removeEventListener('keydown', this.handleKeyDown);
    if (this.canvas) {
      this.canvas.removeEventListener('click', this.handleClick);
    }
    this.listenersAttached = false;
  }

  handleKeyDown(e) {
    if (!this.running) return;

    const laneIdx = this.laneKeys.indexOf(e.code);
    if (laneIdx !== -1) {
      this.tapLane(laneIdx);
    }
  }

  handleClick(e) {
    if (!this.running) return;

    const rect = this.canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (this.canvas.width / rect.width);

    for (let i = 0; i < 4; i++) {
      if (mx >= this.laneX[i] && mx <= this.laneX[i] + this.laneWidth) {
        this.tapLane(i);
        return;
      }
    }
  }

  tapLane(laneIdx) {
    // Find lowest untapped tile in this lane
    const targetTile = this.tiles
      .filter(t => !t.tapped && t.lane === laneIdx && t.y > 100 && t.y < 520)
      .sort((a, b) => b.y - a.y)[0];

    if (targetTile) {
      targetTile.tapped = true;
      this.combo++;
      this.score += 100 * this.combo;
      if (this.sound) this.sound.piano(targetTile.note);
      if (this.onScore) this.onScore(this.score);
    } else {
      // Missed tap on empty lane!
      if (this.sound) this.sound.impact();
      this.running = false;
      setTimeout(() => {
        if (this.onGameOver) this.onGameOver(this.score);
      }, 500);
    }
  }

  start() {
    this.running = true;
    this.loop();
  }

  restart() {
    this.score = 0;
    this.combo = 0;
    this.spawnInitialTiles();
    this.attachListeners();
    this.running = true;
  }

  update() {
    if (!this.running) return;

    // Advance tiles downward
    for (let i = this.tiles.length - 1; i >= 0; i--) {
      const t = this.tiles[i];
      t.y += this.speed;

      // Check if untapped tile passed bottom line
      if (t.y > 510 && !t.tapped) {
        if (this.sound) this.sound.impact();
        this.running = false;
        setTimeout(() => {
          if (this.onGameOver) this.onGameOver(this.score);
        }, 500);
        return;
      }

      // Recycle tiles passed off bottom
      if (t.y > 560) {
        this.tiles.splice(i, 1);
        // Spawn next tile at top
        const highestY = Math.min(...this.tiles.map(ti => ti.y), 0);
        this.tiles.push({
          lane: Math.floor(Math.random() * 4),
          y: highestY - this.tileHeight,
          note: (this.melodyIndex++) % 14,
          tapped: false
        });
      }
    }
  }

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    // Background Void
    ctx.fillStyle = '#07090e';
    ctx.fillRect(0, 0, w, h);

    // 4 Piano Lanes (330 to 730)
    for (let i = 0; i < 4; i++) {
      const lx = this.laneX[i];
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(lx, 0, this.laneWidth, h);

      // Lane divider line
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.strokeRect(lx, 0, this.laneWidth, h);

      // Bottom Key Label (D, F, J, K)
      ctx.fillStyle = '#64748b';
      ctx.font = '700 16px "JetBrains Mono", monospace';
      ctx.fillText(['D', 'F', 'J', 'K'][i], lx + 44, h - 20);
    }

    // Tap Target Strike Line
    ctx.strokeStyle = '#d6a85f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(330, 480);
    ctx.lineTo(730, 480);
    ctx.stroke();

    // Draw Descending Black Piano Tiles
    this.tiles.forEach(t => {
      const lx = this.laneX[t.lane];
      if (t.tapped) {
        ctx.fillStyle = 'rgba(214, 168, 95, 0.4)';
      } else {
        ctx.fillStyle = '#090d16';
      }
      ctx.beginPath();
      ctx.roundRect(lx + 3, t.y, this.laneWidth - 6, this.tileHeight - 6, 4);
      ctx.fill();
    });

    // HUD (Score, Combo Streak, Stage)
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel} / 30: PIANO TILES`, 24, 45);

    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.fillStyle = '#d6a85f';
    ctx.fillText(`SCORE: ${this.score}`, 24, 75);

    if (this.combo > 1) {
      ctx.fillStyle = '#78b8ff';
      ctx.font = '900 16px "Syne", sans-serif';
      ctx.fillText(`🔥 COMBO x${this.combo}`, 24, 105);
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
    this.detachListeners();
  }
}
