// Vortex 2048 - Cyberpunk Edition
export class Vortex2048 {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;

    this.running = false;
    this.listenersAttached = false;
    this.grid = [];
    this.score = 0;
    this.size = 4;
    this.animations = [];
    this.animId = null;

    this.handleKeyDown = this.handleKeyDown.bind(this);
  }

  getControls() {
    return 'ARROWS or WASD to Slide Tiles | Combine matching numbers to reach 2048';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.resize();
    this.attachListeners();
  }

  attachListeners() {
    if (this.listenersAttached) return;
    window.addEventListener('keydown', this.handleKeyDown);
    this.listenersAttached = true;
  }

  detachListeners() {
    if (!this.listenersAttached) return;
    window.removeEventListener('keydown', this.handleKeyDown);
    this.listenersAttached = false;
  }

  resize() {
    if (!this.canvas) return;
    this.canvas.width = 960;
    this.canvas.height = 540;
  }

  start() {
    this.attachListeners();
    this.running = true;
    this.score = 0;
    this.grid = Array(this.size).fill(null).map(() => Array(this.size).fill(0));
    this.animations = [];

    this.addRandomTile();
    this.addRandomTile();

    if (this.onScore) this.onScore(0);
    this.draw();
  }

  addRandomTile() {
    const empty = [];
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        if (this.grid[r][c] === 0) empty.push({ r, c });
      }
    }
    if (empty.length > 0) {
      const { r, c } = empty[Math.floor(Math.random() * empty.length)];
      this.grid[r][c] = Math.random() < 0.9 ? 2 : 4;
      this.animations.push({ r, c, scale: 0.1 });
    }
  }

  handleKeyDown(e) {
    if (!this.running) return;

    let moved = false;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      e.preventDefault();
      moved = this.moveLeft();
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      e.preventDefault();
      moved = this.moveRight();
    } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault();
      moved = this.moveUp();
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      e.preventDefault();
      moved = this.moveDown();
    }

    if (moved) {
      if (this.sound) this.sound.click();
      this.addRandomTile();
      this.draw();

      if (this.checkGameOver()) {
        this.running = false;
        if (this.sound) this.sound.gameOver();
        setTimeout(() => {
          if (this.onGameOver) this.onGameOver(this.score);
        }, 500);
      }
    }
  }

  slideAndMerge(row) {
    const filtered = row.filter(val => val !== 0);
    const result = [];
    let scoreGain = 0;

    for (let i = 0; i < filtered.length; i++) {
      if (i + 1 < filtered.length && filtered[i] === filtered[i + 1]) {
        const mergedVal = filtered[i] * 2;
        result.push(mergedVal);
        scoreGain += mergedVal;
        i++;
      } else {
        result.push(filtered[i]);
      }
    }
    while (result.length < this.size) {
      result.push(0);
    }
    return { result, scoreGain };
  }

  moveLeft() {
    let changed = false;
    for (let r = 0; r < this.size; r++) {
      const { result, scoreGain } = this.slideAndMerge(this.grid[r]);
      if (this.grid[r].some((val, idx) => val !== result[idx])) changed = true;
      this.grid[r] = result;
      if (scoreGain > 0) {
        this.score += scoreGain;
        if (this.onScore) this.onScore(this.score);
        if (this.sound) this.sound.score();
      }
    }
    return changed;
  }

  moveRight() {
    let changed = false;
    for (let r = 0; r < this.size; r++) {
      const reversed = [...this.grid[r]].reverse();
      const { result, scoreGain } = this.slideAndMerge(reversed);
      const normal = result.reverse();
      if (this.grid[r].some((val, idx) => val !== normal[idx])) changed = true;
      this.grid[r] = normal;
      if (scoreGain > 0) {
        this.score += scoreGain;
        if (this.onScore) this.onScore(this.score);
        if (this.sound) this.sound.score();
      }
    }
    return changed;
  }

  moveUp() {
    let changed = false;
    for (let c = 0; c < this.size; c++) {
      const col = [this.grid[0][c], this.grid[1][c], this.grid[2][c], this.grid[3][c]];
      const { result, scoreGain } = this.slideAndMerge(col);
      for (let r = 0; r < this.size; r++) {
        if (this.grid[r][c] !== result[r]) changed = true;
        this.grid[r][c] = result[r];
      }
      if (scoreGain > 0) {
        this.score += scoreGain;
        if (this.onScore) this.onScore(this.score);
        if (this.sound) this.sound.score();
      }
    }
    return changed;
  }

  moveDown() {
    let changed = false;
    for (let c = 0; c < this.size; c++) {
      const col = [this.grid[3][c], this.grid[2][c], this.grid[1][c], this.grid[0][c]];
      const { result, scoreGain } = this.slideAndMerge(col);
      const reversed = result.reverse();
      for (let r = 0; r < this.size; r++) {
        if (this.grid[r][c] !== reversed[r]) changed = true;
        this.grid[r][c] = reversed[r];
      }
      if (scoreGain > 0) {
        this.score += scoreGain;
        if (this.onScore) this.onScore(this.score);
        if (this.sound) this.sound.score();
      }
    }
    return changed;
  }

  checkGameOver() {
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        if (this.grid[r][c] === 0) return false;
        if (c + 1 < this.size && this.grid[r][c] === this.grid[r][c + 1]) return false;
        if (r + 1 < this.size && this.grid[r][c] === this.grid[r + 1][c]) return false;
      }
    }
    return true;
  }

  getTileStyle(val) {
    const styles = {
      2: { bg: '#1e293b', text: '#38bdf8', glow: '#38bdf8' },
      4: { bg: '#0f3a5d', text: '#00f2fe', glow: '#00f2fe' },
      8: { bg: '#065f46', text: '#34d399', glow: '#10b981' },
      16: { bg: '#047857', text: '#6ee7b7', glow: '#10b981' },
      32: { bg: '#78350f', text: '#fde047', glow: '#f59e0b' },
      64: { bg: '#b45309', text: '#fef08a', glow: '#f59e0b' },
      128: { bg: '#831843', text: '#f43f5e', glow: '#f43f5e' },
      256: { bg: '#be123c', text: '#fda4af', glow: '#f43f5e' },
      512: { bg: '#581c87', text: '#c084fc', glow: '#9d4edd' },
      1024: { bg: '#6b21a8', text: '#e9d5ff', glow: '#9d4edd' },
      2048: { bg: '#0284c7', text: '#ffffff', glow: '#00f2fe' }
    };
    return styles[val] || { bg: '#111624', text: '#fff', glow: '#fff' };
  }

  draw() {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#060810';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const boardSize = 420;
    const startX = (canvas.width - boardSize) / 2;
    const startY = (canvas.height - boardSize) / 2;
    const padding = 12;
    const tileSize = (boardSize - padding * (this.size + 1)) / this.size;

    ctx.fillStyle = '#0f1422';
    ctx.beginPath();
    ctx.roundRect(startX, startY, boardSize, boardSize, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 2;
    ctx.stroke();

    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        const val = this.grid[r][c];
        const x = startX + padding + c * (tileSize + padding);
        const y = startY + padding + r * (tileSize + padding);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
        ctx.beginPath();
        ctx.roundRect(x, y, tileSize, tileSize, 10);
        ctx.fill();

        if (val > 0) {
          const style = this.getTileStyle(val);
          ctx.save();
          ctx.shadowColor = style.glow;
          ctx.shadowBlur = val >= 128 ? 16 : 8;

          ctx.fillStyle = style.bg;
          ctx.beginPath();
          ctx.roundRect(x, y, tileSize, tileSize, 10);
          ctx.fill();

          ctx.strokeStyle = style.glow;
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.fillStyle = style.text;
          ctx.font = `bold ${val >= 1024 ? 26 : val >= 128 ? 32 : 36}px 'Space Grotesk', sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(val, x + tileSize / 2, y + tileSize / 2);

          ctx.restore();
        }
      }
    }
  }

  restart() {
    this.attachListeners();
    this.start();
  }

  destroy() {
    this.running = false;
    this.detachListeners();
  }
}
