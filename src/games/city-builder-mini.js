// City Builder Mini - Isometric Urban Planning Simulation with 30 Levels
export class CityBuilderMini {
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
    this.budget = 5000;
    this.population = 0;
    this.currentLevel = 1;

    // Isometric 8x8 Grid
    this.gridSize = 8;
    this.grid = [];
    this.tileWidth = 64;
    this.tileHeight = 32;
    this.originX = 480;
    this.originY = 160;

    // Selected Zone Tool
    this.selectedTool = 'residential'; // 'residential', 'commercial', 'industrial', 'road', 'park'
    this.hoverTile = null;

    this.tools = [
      { id: 'residential', label: 'Residential ($100)', cost: 100, color: '#22c55e' },
      { id: 'commercial', label: 'Commercial ($200)', cost: 200, color: '#38bdf8' },
      { id: 'industrial', label: 'Industrial ($300)', cost: 300, color: '#f59e0b' },
      { id: 'park', label: 'City Park ($150)', cost: 150, color: '#10b981' },
      { id: 'road', label: 'Asphalt Road ($50)', cost: 50, color: '#64748b' }
    ];

    this.taxTimer = 0;

    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleClick = this.handleClick.bind(this);
  }

  getControls() {
    return '1-5: Select Zone Tool | Mouse: Hover Isometric Tile | Click: Construct Building / Road';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.attachListeners();
    this.initGrid();
  }

  setLevel(levelNum, profile) {
    this.currentLevel = levelNum;
    this.budget += 2000;
  }

  initGrid() {
    this.grid = [];
    for (let r = 0; r < this.gridSize; r++) {
      this.grid[r] = [];
      for (let c = 0; c < this.gridSize; c++) {
        this.grid[r][c] = { type: null, height: 0, level: 1 };
      }
    }
  }

  attachListeners() {
    if (this.listenersAttached) return;
    if (this.canvas) {
      this.canvas.addEventListener('mousemove', this.handleMouseMove);
      this.canvas.addEventListener('click', this.handleClick);
    }
    window.addEventListener('keydown', (e) => {
      if (e.key >= '1' && e.key <= '5') {
        const idx = parseInt(e.key) - 1;
        this.selectedTool = this.tools[idx].id;
        if (this.sound) this.sound.click();
      }
    });
    this.listenersAttached = true;
  }

  detachListeners() {
    if (!this.listenersAttached) return;
    if (this.canvas) {
      this.canvas.removeEventListener('mousemove', this.handleMouseMove);
      this.canvas.removeEventListener('click', this.handleClick);
    }
    this.listenersAttached = false;
  }

  toIso(r, c) {
    return {
      x: this.originX + (c - r) * (this.tileWidth / 2),
      y: this.originY + (c + r) * (this.tileHeight / 2)
    };
  }

  fromIso(mx, my) {
    const dx = mx - this.originX;
    const dy = my - this.originY;
    const c = Math.floor((dy / (this.tileHeight / 2) + dx / (this.tileWidth / 2)) / 2);
    const r = Math.floor((dy / (this.tileHeight / 2) - dx / (this.tileWidth / 2)) / 2);
    if (r >= 0 && r < this.gridSize && c >= 0 && c < this.gridSize) {
      return { r, c };
    }
    return null;
  }

  handleMouseMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (this.canvas.width / rect.width);
    const my = (e.clientY - rect.top) * (this.canvas.height / rect.height);
    this.hoverTile = this.fromIso(mx, my);
  }

  handleClick(e) {
    if (!this.running || !this.hoverTile) return;

    const { r, c } = this.hoverTile;
    const tool = this.tools.find(t => t.id === this.selectedTool);

    if (this.budget >= tool.cost) {
      this.budget -= tool.cost;
      this.grid[r][c] = {
        type: this.selectedTool,
        height: this.selectedTool === 'road' ? 4 : (this.selectedTool === 'park' ? 8 : 26),
        level: 1
      };

      if (this.selectedTool === 'residential') this.population += 50;
      else if (this.selectedTool === 'commercial') this.population += 20;

      this.score += 150;
      if (this.sound) this.sound.score();
      if (this.onScore) this.onScore(this.score);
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
    this.budget = 5000;
    this.population = 0;
    this.initGrid();
    this.attachListeners();
    this.running = true;
  }

  update() {
    if (!this.running) return;

    // Collect tax income every 3 seconds
    this.taxTimer++;
    if (this.taxTimer > 180) {
      this.taxTimer = 0;
      const income = Math.floor(this.population * 0.8);
      this.budget += income;
      this.score += income;
      if (this.onScore) this.onScore(this.score);
    }
  }

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    // Dark Architect Grid Background
    ctx.fillStyle = '#07090e';
    ctx.fillRect(0, 0, w, h);

    // Draw Isometric Grid Tiles
    for (let r = 0; r < this.gridSize; r++) {
      for (let c = 0; c < this.gridSize; c++) {
        const iso = this.toIso(r, c);
        const cell = this.grid[r][c];
        const isHover = this.hoverTile && this.hoverTile.r === r && this.hoverTile.c === c;

        // Ground Diamond Tile
        ctx.fillStyle = isHover ? '#334155' : '#1e293b';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1;

        ctx.beginPath();
        ctx.moveTo(iso.x, iso.y);
        ctx.lineTo(iso.x + this.tileWidth / 2, iso.y + this.tileHeight / 2);
        ctx.lineTo(iso.x, iso.y + this.tileHeight);
        ctx.lineTo(iso.x - this.tileWidth / 2, iso.y + this.tileHeight / 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Draw Building Extrusion
        if (cell.type) {
          const bh = cell.height;
          const bColor = cell.type === 'residential' ? '#22c55e' : (cell.type === 'commercial' ? '#38bdf8' : (cell.type === 'industrial' ? '#f59e0b' : (cell.type === 'park' ? '#10b981' : '#64748b')));

          // Building front face
          ctx.fillStyle = bColor;
          ctx.beginPath();
          ctx.moveTo(iso.x, iso.y + this.tileHeight / 2 - bh);
          ctx.lineTo(iso.x + this.tileWidth / 2, iso.y + this.tileHeight - bh);
          ctx.lineTo(iso.x + this.tileWidth / 2, iso.y + this.tileHeight);
          ctx.lineTo(iso.x, iso.y + this.tileHeight / 2);
          ctx.closePath();
          ctx.fill();

          // Building top roof face
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = 0.25;
          ctx.beginPath();
          ctx.moveTo(iso.x, iso.y - bh);
          ctx.lineTo(iso.x + this.tileWidth / 2, iso.y + this.tileHeight / 2 - bh);
          ctx.lineTo(iso.x, iso.y + this.tileHeight - bh);
          ctx.lineTo(iso.x - this.tileWidth / 2, iso.y + this.tileHeight / 2 - bh);
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = 1.0;
        }
      }
    }

    // Tool Selector Bar at Bottom
    this.tools.forEach((tool, idx) => {
      const bx = 160 + idx * 130;
      const by = 490;
      const isSelected = this.selectedTool === tool.id;

      ctx.fillStyle = isSelected ? '#d6a85f' : '#1e293b';
      ctx.roundRect(bx, by, 120, 36, 6);
      ctx.fill();

      ctx.fillStyle = isSelected ? '#07090e' : '#fff';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText(`[${idx + 1}] ${tool.id.toUpperCase()}`, bx + 10, by + 22);
    });

    // HUD (Population, Budget, Stage)
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel} / 30: CITY BUILDER`, 24, 45);

    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillStyle = '#d6a85f';
    ctx.fillText(`BUDGET: $${this.budget}`, 24, 75);

    ctx.fillStyle = '#78b8ff';
    ctx.fillText(`POPULATION: ${this.population}`, 24, 105);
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
