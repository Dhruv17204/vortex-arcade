// Subway Runner 3D - 3-Lane Railway Endless Parkour with 30 Levels
import { CharacterRenderer } from '../character-renderer.js';

export class SubwayRunner {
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
    this.coins = 0;
    this.currentLevel = 1;

    // Runner 3-Lane State (Lanes: 0 = Left, 1 = Center, 2 = Right)
    this.lane = 1;
    this.targetLane = 1;
    this.laneX = 480;
    this.lanes = [340, 480, 620];

    // Jump & Slide
    this.isJumping = false;
    this.jumpY = 0;
    this.jumpVy = 0;
    this.isSliding = false;
    this.slideTimer = 0;

    // Game Speed & Obstacles
    this.speed = 8;
    this.distance = 0;
    this.targetDistance = 4000;
    this.obstacles = [];
    this.coinPickups = [];

    this.handleKeyDown = this.handleKeyDown.bind(this);
  }

  getControls() {
    return 'A / LEFT: Switch Lane Left | D / RIGHT: Switch Lane Right | W / UP / Space: Jump | S / DOWN: Slide Under';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.attachListeners();
    this.spawnTrackItems();
  }

  setLevel(levelNum, profile) {
    this.currentLevel = levelNum;
    this.speed = 8 + (levelNum - 1) * 0.4;
    this.targetDistance = 3500 + levelNum * 400;
    this.spawnTrackItems();
  }

  spawnTrackItems() {
    this.obstacles = [];
    this.coinPickups = [];

    // Pre-populate railway tracks
    for (let z = 600; z < 8000; z += 280) {
      const lane = Math.floor(Math.random() * 3);
      const isTrain = Math.random() < 0.35 + this.currentLevel * 0.01;
      const type = isTrain ? 'train' : (Math.random() < 0.5 ? 'barrier' : 'low_pipe');

      this.obstacles.push({
        lane,
        z,
        type,
        passed: false
      });

      // Spawn coins in clear lanes
      const coinLane = (lane + 1) % 3;
      for (let cz = z; cz < z + 120; cz += 40) {
        this.coinPickups.push({
          lane: coinLane,
          z: cz,
          collected: false
        });
      }
    }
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

  handleKeyDown(e) {
    if (!this.running) return;

    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      if (this.targetLane > 0) {
        this.targetLane--;
        if (this.sound) this.sound.click();
      }
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      if (this.targetLane < 2) {
        this.targetLane++;
        if (this.sound) this.sound.click();
      }
    } else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
      if (!this.isJumping) {
        this.isJumping = true;
        this.jumpVy = -11;
        if (this.sound) this.sound.jump();
      }
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      if (!this.isSliding) {
        this.isSliding = true;
        this.slideTimer = 25;
        if (this.isJumping) {
          this.jumpVy = 14; // Fast fall slam
        }
      }
    }
  }

  start() {
    this.running = true;
    this.loop();
  }

  restart() {
    this.score = 0;
    this.coins = 0;
    this.distance = 0;
    this.lane = 1;
    this.targetLane = 1;
    this.laneX = 480;
    this.isJumping = false;
    this.jumpY = 0;
    this.isSliding = false;
    this.spawnTrackItems();
    this.attachListeners();
    this.running = true;
  }

  update() {
    if (!this.running) return;

    // Smooth horizontal lane transition
    const targetX = this.lanes[this.targetLane];
    this.laneX += (targetX - this.laneX) * 0.22;
    this.lane = this.targetLane;

    // Jump physics
    if (this.isJumping) {
      this.jumpY += this.jumpVy;
      this.jumpVy += 0.7; // Gravity
      if (this.jumpY >= 0) {
        this.jumpY = 0;
        this.isJumping = false;
      }
    }

    // Slide timer
    if (this.isSliding) {
      this.slideTimer--;
      if (this.slideTimer <= 0) {
        this.isSliding = false;
      }
    }

    // Advance track forward
    this.distance += this.speed;
    this.score = Math.floor(this.distance / 4) + this.coins * 50;
    if (this.onScore) this.onScore(this.score);

    // Collision detection with obstacles
    for (let i = 0; i < this.obstacles.length; i++) {
      const obs = this.obstacles[i];
      obs.z -= this.speed;

      // Obstacle directly at player position (z around 100-140)
      if (obs.z > 80 && obs.z < 150 && obs.lane === this.targetLane) {
        if (obs.type === 'barrier' && !this.isJumping) {
          // Crashed into hurdle barrier!
          this.crash();
          return;
        } else if (obs.type === 'low_pipe' && !this.isSliding) {
          // Hit overhead beam!
          this.crash();
          return;
        } else if (obs.type === 'train') {
          // Hit train head-on!
          this.crash();
          return;
        }
      }
    }

    // Coin collection
    this.coinPickups.forEach(c => {
      c.z -= this.speed;
      if (!c.collected && c.z > 80 && c.z < 160 && c.lane === this.targetLane) {
        c.collected = true;
        this.coins++;
        if (this.sound) this.sound.coin();
      }
    });

    // Level complete
    if (this.distance >= this.targetDistance) {
      if (this.sound) this.sound.levelUp();
      this.score += 2500;
      if (this.onScore) this.onScore(this.score);
      this.running = false;
      if (this.onGameOver) this.onGameOver(this.score);
    }
  }

  crash() {
    if (this.sound) this.sound.explosion();
    this.running = false;
    setTimeout(() => {
      if (this.onGameOver) this.onGameOver(this.score);
    }, 600);
  }

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    // Metropolitan Railway Skyline
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, '#090d16');
    skyGrad.addColorStop(0.5, '#1e293b');
    skyGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Ground Asphalt Ballast
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(0, 240, w, h - 240);

    // 3 Railway Tracks with Wooden Railroad Ties (Perspective vanishing point at 480, 200)
    const vpX = 480;
    const vpY = 200;

    // Railroad Wooden Sleepers / Ties
    ctx.fillStyle = '#451a03';
    for (let ty = 240; ty < h; ty += 18) {
      const widthFactor = (ty - vpY) / (h - vpY);
      const tieW = 480 * widthFactor;
      ctx.fillRect(vpX - tieW / 2, ty, tieW, 5);
    }

    // Steel Rails (Silver Metallic)
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    [-220, -100, 0, 100, 220].forEach(rx => {
      ctx.beginPath();
      ctx.moveTo(vpX + rx * 0.1, vpY);
      ctx.lineTo(vpX + rx, h);
      ctx.stroke();
    });

    // Draw Obstacles in 3D Perspective (Farthest to Nearest)
    const sortedObstacles = [...this.obstacles].filter(o => o.z > 0 && o.z < 2500).sort((a, b) => b.z - a.z);

    sortedObstacles.forEach(obs => {
      const depth = 1 - (obs.z / 2500);
      const y = vpY + (h - vpY) * depth;
      const x = vpX + (this.lanes[obs.lane] - vpX) * depth;
      const scale = 0.2 + depth * 0.8;

      if (obs.type === 'train') {
        // High-Speed Commuter Train (Blue & Silver)
        const tw = 80 * scale;
        const th = 110 * scale;
        ctx.fillStyle = '#1e3a8a';
        ctx.beginPath();
        ctx.roundRect(x - tw / 2, y - th, tw, th, 8 * scale);
        ctx.fill();

        // Windshield
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x - tw * 0.4, y - th * 0.85, tw * 0.8, th * 0.25);

        // Train Front Headlights
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(x - tw * 0.3, y - th * 0.2, 5 * scale, 0, Math.PI * 2);
        ctx.arc(x + tw * 0.3, y - th * 0.2, 5 * scale, 0, Math.PI * 2);
        ctx.fill();
      } else if (obs.type === 'barrier') {
        // Red / White Wooden Hurdle Barrier
        const bw = 64 * scale;
        const bh = 28 * scale;
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(x - bw / 2, y - bh, bw, bh);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x - bw * 0.3, y - bh, bw * 0.2, bh);
        ctx.fillRect(x + bw * 0.1, y - bh, bw * 0.2, bh);
      } else {
        // Overhead Yellow Warning Signal Pipe
        const pw = 74 * scale;
        const ph = 12 * scale;
        ctx.fillStyle = '#eab308';
        ctx.fillRect(x - pw / 2, y - 65 * scale, pw, ph);
      }
    });

    // Draw Gold Coins
    this.coinPickups.forEach(c => {
      if (c.collected || c.z <= 0 || c.z >= 2500) return;
      const depth = 1 - (c.z / 2500);
      const cy = vpY + (h - vpY) * depth - 18 * depth;
      const cx = vpX + (this.lanes[c.lane] - vpX) * depth;
      const cr = 8 * depth;

      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Draw Realistic Athletic Runner Character (Near Screen)
    const runnerX = this.laneX;
    const runnerY = 460 + this.jumpY;

    ctx.save();
    ctx.translate(runnerX, runnerY);

    // Drop Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 16 - this.jumpY * 0.3, 24, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    if (this.isSliding) {
      // Sliding posture (knees forward, low torso)
      ctx.fillStyle = '#1e3a8a'; // Hoodie
      ctx.beginPath();
      ctx.roundRect(-16, -10, 32, 16, 4);
      ctx.fill();
      ctx.fillStyle = '#334155'; // Denim
      ctx.fillRect(-20, 2, 28, 12);
      ctx.fillStyle = '#ffffff'; // Sneakers
      ctx.fillRect(-24, 4, 10, 10);
    } else {
      // Running / Jumping Athletic Posture
      const legRun = Math.sin(Date.now() * 0.015) * 8;

      // Legs & Sneakers
      ctx.fillStyle = '#334155'; // Denim cargo jeans
      ctx.fillRect(-8, -6, 7, 18 + legRun);
      ctx.fillRect(1, -6, 7, 18 - legRun);
      ctx.fillStyle = '#ffffff'; // Red/white sneakers
      ctx.fillRect(-10, 10 + legRun, 11, 6);
      ctx.fillRect(1, 10 - legRun, 11, 6);

      // Hoodie Torso (Crimson Red Athletic Hoodie)
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.roundRect(-12, -28, 24, 24, 4);
      ctx.fill();

      // Backpack
      ctx.fillStyle = '#18181b';
      ctx.fillRect(-8, -26, 16, 16);

      // Head & Backward Baseball Cap
      ctx.fillStyle = '#f2c18d';
      ctx.beginPath();
      ctx.arc(0, -36, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a'; // Black cap
      ctx.beginPath();
      ctx.roundRect(-8, -42, 16, 7, 2);
      ctx.fill();
    }
    ctx.restore();

    // HUD (Stage, Distance, Gold Coins)
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "Space Grotesk", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel} / 30`, 24, 34);

    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 14px monospace';
    ctx.fillText(`🪙 COINS: ${this.coins}`, 24, 56);

    const remDist = Math.max(0, Math.floor(this.targetDistance - this.distance));
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`DISTANCE REMAINING: ${remDist}m`, 24, 78);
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
