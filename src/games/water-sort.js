// Water Sort - Laboratory Liquid Color Sorting Puzzle with 30 Levels
export class WaterSort {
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
    this.currentLevel = 1;

    // Laboratory Tubes
    this.tubes = [];
    this.tubeCapacity = 4;
    this.selectedTube = null;
    this.history = [];

    // Distinct fluid colors
    this.colors = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

    this.handleClick = this.handleClick.bind(this);
  }

  getControls() {
    return 'Click Tube 1: Select Tube to Pour | Click Tube 2: Pour Matching Fluid | U: Undo Move';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.attachListeners();
    this.setupLevel();
  }

  setLevel(levelNum, profile) {
    this.currentLevel = levelNum;
    this.setupLevel();
  }

  setupLevel() {
    this.tubes = [];
    this.selectedTube = null;
    this.history = [];

    // Number of tubes based on level (4 to 7 tubes)
    const numColors = Math.min(6, 3 + Math.floor(this.currentLevel / 5));
    const activeColors = this.colors.slice(0, numColors);
    const numTubes = numColors + 2; // +2 empty tubes

    // Create pool of liquids (4 units of each color)
    const liquidPool = [];
    activeColors.forEach(c => {
      for (let i = 0; i < this.tubeCapacity; i++) liquidPool.push(c);
    });

    // Shuffle pool
    for (let i = liquidPool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [liquidPool[i], liquidPool[j]] = [liquidPool[j], liquidPool[i]];
    }

    // Fill tubes
    for (let t = 0; t < numColors; t++) {
      this.tubes.push(liquidPool.slice(t * this.tubeCapacity, (t + 1) * this.tubeCapacity));
    }
    // Add 2 empty tubes
    this.tubes.push([]);
    this.tubes.push([]);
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
    if (!this.running) return;

    const rect = this.canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (this.canvas.width / rect.width);
    const my = (e.clientY - rect.top) * (this.canvas.height / rect.height);

    // Check which tube was clicked
    const tubePositions = this.getTubePositions();
    for (let i = 0; i < tubePositions.length; i++) {
      const pos = tubePositions[i];
      if (mx >= pos.x && mx <= pos.x + pos.w && my >= pos.y && my <= pos.y + pos.h) {
        this.selectOrPourTube(i);
        return;
      }
    }
    this.selectedTube = null;
  }

  getTubePositions() {
    const totalTubes = this.tubes.length;
    const tubeW = 54;
    const tubeH = 180;
    const gap = 36;
    const totalWidth = totalTubes * tubeW + (totalTubes - 1) * gap;
    const startX = (this.canvas.width - totalWidth) / 2;
    const startY = 170;

    return this.tubes.map((_, i) => ({
      x: startX + i * (tubeW + gap),
      y: startY,
      w: tubeW,
      h: tubeH
    }));
  }

  selectOrPourTube(idx) {
    if (this.selectedTube === null) {
      // Select source tube if it contains liquid
      if (this.tubes[idx].length > 0) {
        this.selectedTube = idx;
        if (this.sound) this.sound.click();
      }
    } else {
      if (this.selectedTube === idx) {
        // Deselect
        this.selectedTube = null;
        return;
      }

      const source = this.tubes[this.selectedTube];
      const target = this.tubes[idx];

      // Check if pour is valid: target has space, and either target is empty or top color matches source top color
      if (target.length < this.tubeCapacity) {
        const sourceColor = source[source.length - 1];
        if (target.length === 0 || target[target.length - 1] === sourceColor) {
          // Valid pour!
          this.history.push(JSON.parse(JSON.stringify(this.tubes)));

          while (
            source.length > 0 &&
            target.length < this.tubeCapacity &&
            source[source.length - 1] === sourceColor
          ) {
            target.push(source.pop());
          }

          if (this.sound) this.sound.pour();
          this.selectedTube = null;
          this.checkWinCondition();
          return;
        }
      }

      // Invalid pour: reselect clicked tube if it has liquid
      if (this.tubes[idx].length > 0) {
        this.selectedTube = idx;
        if (this.sound) this.sound.click();
      } else {
        this.selectedTube = null;
      }
    }
  }

  checkWinCondition() {
    // Every tube must be either empty or completely full of one single color
    const isWon = this.tubes.every(tube => {
      if (tube.length === 0) return true;
      if (tube.length !== this.tubeCapacity) return false;
      return tube.every(c => c === tube[0]);
    });

    if (isWon) {
      if (this.sound) this.sound.levelUp();
      this.score += 1500;
      if (this.onScore) this.onScore(this.score);
      setTimeout(() => {
        this.running = false;
        if (this.onGameOver) this.onGameOver(this.score);
      }, 1000);
    }
  }

  start() {
    this.running = true;
    this.loop();
  }

  restart() {
    this.score = 0;
    this.setupLevel();
    this.attachListeners();
    this.running = true;
  }

  update() {}

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    // Dark Laboratory Background
    ctx.fillStyle = '#07090e';
    ctx.fillRect(0, 0, w, h);

    // Workbench Table
    ctx.fillStyle = '#11151d';
    ctx.fillRect(100, 370, w - 200, 20);
    ctx.strokeStyle = '#222c3d';
    ctx.lineWidth = 2;
    ctx.strokeRect(100, 370, w - 200, 20);

    // Draw Test Tubes
    const positions = this.getTubePositions();
    positions.forEach((pos, i) => {
      const isSelected = this.selectedTube === i;
      const lift = isSelected ? -18 : 0;
      const tube = this.tubes[i];

      ctx.save();
      ctx.translate(pos.x, pos.y + lift);

      // Glass Tube Body Outline
      ctx.strokeStyle = isSelected ? '#d6a85f' : 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, pos.h - 15);
      ctx.arc(pos.w / 2, pos.h - 15, pos.w / 2, Math.PI, 0, true);
      ctx.lineTo(pos.w, 0);
      ctx.stroke();

      // Fluid Blocks inside Tube
      const blockH = (pos.h - 20) / this.tubeCapacity;
      tube.forEach((color, layerIdx) => {
        const ly = pos.h - 15 - (layerIdx + 1) * blockH;

        ctx.fillStyle = color;
        ctx.beginPath();
        if (layerIdx === 0) {
          ctx.roundRect(4, ly, pos.w - 8, blockH + 6, [0, 0, 14, 14]);
        } else {
          ctx.fillRect(4, ly, pos.w - 8, blockH);
        }
        ctx.fill();

        // Liquid sheen reflection
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.fillRect(8, ly, 4, blockH);
      });

      // Tube Glass Rim at Top
      ctx.strokeStyle = isSelected ? '#d6a85f' : 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 2;
      ctx.strokeRect(-4, -4, pos.w + 8, 6);

      ctx.restore();
    });

    // HUD (Stage, Score, Undo Hint)
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel} / 30: WATER SORT`, 24, 45);

    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillStyle = '#d6a85f';
    ctx.fillText(`SCORE: ${this.score}`, 24, 75);

    ctx.fillStyle = '#9ca3af';
    ctx.fillText(`SELECT TUBE & POUR INTO MATCHING COLOR`, 24, 105);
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
