// 402 — Vortex Party Royale: Rotating Multi-Minigame Party Arena (30 Stages)

const MODES = ['HEX_DROP', 'LASER_SWEEP', 'CROWN_DASH', 'COLOR_FLOOR'];

export class VortexPartyRoyale {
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
    this.mode = 'HEX_DROP';
    this.timer = 18 * 60;
    this.laserAngle = 0;

    this.player = { x: 480, y: 270, vx: 0, vy: 0, alive: true, dashCd: 0, jumpZ: 0, vz: 0 };
    this.rivals = [];
    this.tiles = [];

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
  }

  getControls() {
    return 'WASD / Arrows: Move | Space: Jump / Dash Shove | P: Pause | R: Restart';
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
    this.mode = MODES[(this.currentLevel - 1) % MODES.length];
    this.timer = (14 + Math.min(10, Math.floor(this.currentLevel / 3))) * 60;
    this.laserAngle = 0;

    this.player = { x: w / 2, y: h / 2, vx: 0, vy: 0, alive: true, dashCd: 0, jumpZ: 0, vz: 0 };
    const rivalColors = ['#f472b6', '#38bdf8', '#fbbf24', '#34d399', '#a78bfa', '#fb7185', '#f97316'];
    this.rivals = rivalColors.map((color, i) => {
      const ang = (i / rivalColors.length) * Math.PI * 2;
      return {
        x: w / 2 + Math.cos(ang) * 110,
        y: h / 2 + Math.sin(ang) * 90,
        vx: Math.cos(ang + 1) * 1.8,
        vy: Math.sin(ang + 1) * 1.8,
        color,
        alive: true
      };
    });

    // Arena tiles
    this.tiles = [];
    const cols = 10;
    const rows = 6;
    const tw = 64;
    const th = 58;
    const ox = (w - cols * tw) / 2;
    const oy = 95;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        this.tiles.push({
          x: ox + c * tw,
          y: oy + r * th,
          w: tw - 4,
          h: th - 4,
          state: 'solid', // solid | cracking | gone
          decay: 0
        });
      }
    }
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
    if (e.code === 'Space') {
      e.preventDefault();
      if (this.player.jumpZ === 0) {
        this.player.vz = 7.5;
        if (this.sound) this.sound.click();
      }
      if (this.player.dashCd <= 0) {
        this.player.dashCd = 45;
        for (const rv of this.rivals) {
          if (!rv.alive) continue;
          const dx = rv.x - this.player.x;
          const dy = rv.y - this.player.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < 48) {
            rv.vx += (dx / d) * 6;
            rv.vy += (dy / d) * 6;
          }
        }
      }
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

  isOnSolidTile(x, y) {
    for (const t of this.tiles) {
      if (t.state !== 'gone' && x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h) {
        return t;
      }
    }
    return null;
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

    p.x += mx * 4.0;
    p.y += my * 4.0;
    if (p.dashCd > 0) p.dashCd--;

    if (p.jumpZ > 0 || p.vz !== 0) {
      p.jumpZ += p.vz;
      p.vz -= 0.45;
      if (p.jumpZ <= 0) { p.jumpZ = 0; p.vz = 0; }
    }

    // Tile decay for HEX_DROP
    if (this.mode === 'HEX_DROP' && p.jumpZ === 0) {
      const pt = this.isOnSolidTile(p.x, p.y);
      if (pt && pt.state === 'solid') pt.state = 'cracking';
    }

    for (const t of this.tiles) {
      if (t.state === 'cracking') {
        t.decay++;
        if (t.decay > 38) t.state = 'gone';
      }
    }

    // Check player tile survival
    if (p.jumpZ === 0 && !this.isOnSolidTile(p.x, p.y)) {
      this.running = false;
      if (this.sound) this.sound.hit();
      if (this.onGameOver) this.onGameOver(this.score);
      return;
    }

    // Laser sweep check
    if (this.mode === 'LASER_SWEEP') {
      this.laserAngle += 0.028 + this.currentLevel * 0.001;
      const cx = w / 2;
      const cy = h / 2;
      const lx = Math.cos(this.laserAngle);
      const ly = Math.sin(this.laserAngle);
      const proj = (p.x - cx) * lx + (p.y - cy) * ly;
      const perp = Math.abs((p.x - cx) * (-ly) + (p.y - cy) * lx);
      if (proj > 0 && perp < 12 && p.jumpZ < 8) {
        this.running = false;
        if (this.sound) this.sound.hit();
        if (this.onGameOver) this.onGameOver(this.score);
        return;
      }
    }

    // Rivals AI
    let aliveRivals = 0;
    for (const rv of this.rivals) {
      if (!rv.alive) continue;
      const nextX = rv.x + rv.vx;
      const nextY = rv.y + rv.vy;
      if (!this.isOnSolidTile(nextX, nextY)) {
        // Steer back toward arena center if near edge or gap
        const angToCenter = Math.atan2(h / 2 - rv.y, w / 2 - rv.x) + (Math.random() - 0.5) * 0.6;
        rv.vx = Math.cos(angToCenter) * 1.9;
        rv.vy = Math.sin(angToCenter) * 1.9;
      }
      rv.x += rv.vx;
      rv.y += rv.vy;
      const rt = this.isOnSolidTile(rv.x, rv.y);
      if (!rt) {
        rv.alive = false;
        this.score += 100;
      } else {
        if (this.mode === 'HEX_DROP' && rt.state === 'solid') rt.state = 'cracking';
        aliveRivals++;
      }
    }

    this.timer--;
    this.score += 2;
    if (this.onScore) this.onScore(this.score);

    if (this.timer <= 0 || aliveRivals === 0) {
      this.running = false;
      this.score += 300;
      if (this.onScore) this.onScore(this.score);
      const stars = aliveRivals <= 2 ? 3 : 2;
      if (this.onStageComplete) this.onStageComplete(this.score, stars, this.currentLevel);
    }
  }

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(0, 0, w, h);

    // Arena Tiles
    for (const t of this.tiles) {
      if (t.state === 'gone') continue;
      ctx.fillStyle = t.state === 'cracking' ? '#f59e0b' : '#312e81';
      ctx.fillRect(t.x, t.y, t.w, t.h);
      ctx.strokeStyle = '#6366f1';
      ctx.strokeRect(t.x, t.y, t.w, t.h);
    }

    // Laser beam if LASER_SWEEP
    if (this.mode === 'LASER_SWEEP') {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(w / 2, h / 2);
      ctx.lineTo(w / 2 + Math.cos(this.laserAngle) * 360, h / 2 + Math.sin(this.laserAngle) * 360);
      ctx.stroke();
    }

    // Rivals
    for (const rv of this.rivals) {
      if (!rv.alive) continue;
      ctx.fillStyle = rv.color;
      ctx.beginPath(); ctx.arc(rv.x, rv.y, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(rv.x - 5, rv.y - 4, 3, 3);
      ctx.fillRect(rv.x + 2, rv.y - 4, 3, 3);
    }

    // Player Champion
    const p = this.player;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 10, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(p.x, p.y - p.jumpZ, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(p.x - 5, p.y - p.jumpZ - 4, 3, 4);
    ctx.fillRect(p.x + 2, p.y - p.jumpZ - 4, 3, 4);

    // HUD
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`ROUND ${this.currentLevel}/30: VORTEX PARTY ROYALE [${this.mode}]`, 20, 30);
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillStyle = '#fde047';
    const aliveCount = 1 + this.rivals.filter(r => r.alive).length;
    ctx.fillText(`TIME: ${Math.ceil(this.timer / 60)}S  |  ALIVE: ${aliveCount}/8  |  SCORE: ${this.score}`, 20, 52);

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
