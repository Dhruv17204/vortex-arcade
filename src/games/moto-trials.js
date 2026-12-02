// Moto X-Trials - Realistic Dirt Bike Physics Trial Racer with 30 Levels
import { CharacterRenderer } from '../character-renderer.js';
import { LevelSystem } from '../level-system.js';

export class MotoTrials {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;

    this.running = false;
    this.animId = null;
    this.listenersAttached = false;

    this.keys = {};
    this.score = 0;
    this.currentLevel = 1;
    this.levelProfile = null;

    // Bike Physics State
    this.x = 80;
    this.y = 380;
    this.vx = 0;
    this.vy = 0;
    this.angle = 0;
    this.angularVelocity = 0;
    this.lean = 0;
    this.wheelSpin = 0;
    this.isGrounded = false;
    this.crashed = false;
    this.targetDistance = 3000;
    this.cameraX = 0;

    // Terrain & Obstacles
    this.terrain = [];
    this.obstacles = [];

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
  }

  getControls() {
    return 'W / UP: Gas Accelerate | S / DOWN: Brake / Reverse | A / LEFT: Lean Back | D / RIGHT: Lean Forward';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.attachListeners();
    this.generateTerrain();
  }

  setLevel(levelNum, profile) {
    this.currentLevel = levelNum;
    this.levelProfile = profile || {
      speedMultiplier: 1.0 + (levelNum - 1) * 0.05,
      targetScore: 1000 * levelNum,
      bgTheme: '#1e293b'
    };
    this.targetDistance = 2500 + levelNum * 350;
    this.generateTerrain();
  }

  generateTerrain() {
    this.terrain = [];
    this.obstacles = [];

    // Continuous smooth undulating dirt track
    let currentY = 400;
    const totalPoints = 350;
    const step = 25;

    for (let i = 0; i < totalPoints; i++) {
      const px = i * step;
      // Procedural hills based on current level
      const hillFreq = 0.02 + this.currentLevel * 0.003;
      const hillAmp = 40 + Math.min(120, this.currentLevel * 4);
      currentY = 380 + Math.sin(i * hillFreq) * hillAmp + Math.cos(i * 0.05) * 20;

      // Finish line plateau
      if (px >= this.targetDistance) {
        currentY = 380;
      }
      this.terrain.push({ x: px, y: currentY });

      // Add obstacles (Logs, Shipping Containers, Pipe ramps)
      if (i > 10 && i % 18 === 0 && px < this.targetDistance - 200) {
        const type = i % 36 === 0 ? 'container' : 'pipes';
        this.obstacles.push({
          x: px,
          y: currentY - 24,
          w: type === 'container' ? 60 : 36,
          h: type === 'container' ? 30 : 20,
          type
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
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyS', 'KeyA', 'KeyD'].includes(e.code)) {
      e.preventDefault();
      this.keys[e.code] = true;
    }
  }

  handleKeyUp(e) {
    this.keys[e.code] = false;
  }

  start() {
    this.running = true;
    this.reset();
    this.loop();
  }

  reset() {
    this.x = 80;
    this.y = 350;
    this.vx = 0;
    this.vy = 0;
    this.angle = 0;
    this.angularVelocity = 0;
    this.lean = 0;
    this.crashed = false;
    this.cameraX = 0;
    this.score = 0;
  }

  restart() {
    this.reset();
    this.attachListeners();
    this.running = true;
  }

  getGroundHeight(worldX) {
    if (worldX < 0) return 400;
    const idx = Math.floor(worldX / 25);
    if (idx >= this.terrain.length - 1) return 380;
    const p1 = this.terrain[idx];
    const p2 = this.terrain[idx + 1];
    const t = (worldX - p1.x) / (p2.x - p1.x);
    return p1.y + (p2.y - p1.y) * t;
  }

  update() {
    if (!this.running || this.crashed) return;

    // Controls
    const isGas = this.keys['ArrowUp'] || this.keys['KeyW'];
    const isBrake = this.keys['ArrowDown'] || this.keys['KeyS'];
    const isLeanBack = this.keys['ArrowLeft'] || this.keys['KeyA'];
    const isLeanForward = this.keys['ArrowRight'] || this.keys['KeyD'];

    // Acceleration
    if (isGas) {
      const accel = this.isGrounded ? 0.35 : 0.08;
      this.vx += Math.cos(this.angle) * accel;
      this.vy += Math.sin(this.angle) * accel;
      this.wheelSpin += 0.3;
    } else if (isBrake) {
      this.vx *= 0.94;
    }

    // Leaning in mid-air and on ground
    if (isLeanBack) {
      this.angularVelocity -= 0.005;
      this.lean = Math.max(-1, this.lean - 0.1);
    } else if (isLeanForward) {
      this.angularVelocity += 0.005;
      this.lean = Math.min(1, this.lean + 0.1);
    } else {
      this.lean *= 0.85;
    }

    // Physics
    this.vy += 0.35; // Gravity
    this.x += this.vx;
    this.y += this.vy;
    this.angle += this.angularVelocity;
    this.angularVelocity *= 0.96;
    this.vx *= 0.985;

    // Ground collision
    const groundY = this.getGroundHeight(this.x);
    const bikeRadius = 14;

    if (this.y + bikeRadius >= groundY) {
      this.y = groundY - bikeRadius;
      this.vy = 0;
      this.isGrounded = true;

      // Align gently with terrain slope
      const slopeGroundAhead = this.getGroundHeight(this.x + 20);
      const slopeGroundBehind = this.getGroundHeight(this.x - 20);
      const targetAngle = Math.atan2(slopeGroundAhead - slopeGroundBehind, 40);

      this.angle += (targetAngle - this.angle) * 0.15;

      // Crash check (upside down landing)
      const normalizedAngle = Math.abs((this.angle + Math.PI) % (Math.PI * 2) - Math.PI);
      if (normalizedAngle > 1.4) {
        this.crash();
        return;
      }
    } else {
      this.isGrounded = false;
    }

    // Camera follow
    this.cameraX += (this.x - this.cameraX - 250) * 0.1;

    // Score based on distance
    this.score = Math.max(this.score, Math.floor(this.x));
    if (this.onScore) this.onScore(this.score);

    // Goal Reach
    if (this.x >= this.targetDistance) {
      if (this.sound) this.sound.levelUp();
      this.score += 2000;
      if (this.onScore) this.onScore(this.score);
      this.running = false;
      if (this.onGameOver) this.onGameOver(this.score);
    }
  }

  crash() {
    this.crashed = true;
    if (this.sound) this.sound.explosion();
    setTimeout(() => {
      this.running = false;
      if (this.onGameOver) this.onGameOver(this.score);
    }, 600);
  }

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    // Sky gradient (Realistic sunset / mountain atmosphere)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, '#0f172a');
    skyGrad.addColorStop(0.5, '#1e293b');
    skyGrad.addColorStop(1, '#334155');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(-this.cameraX, 0);

    // Mountain silhouettes in background
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.moveTo(this.cameraX, h);
    for (let mx = this.cameraX; mx < this.cameraX + w + 100; mx += 80) {
      const my = 260 + Math.sin(mx * 0.005) * 60;
      ctx.lineTo(mx, my);
    }
    ctx.lineTo(this.cameraX + w + 100, h);
    ctx.fill();

    // Render Terrain Dirt & Grass
    ctx.fillStyle = '#1c1917'; // Rich soil
    ctx.beginPath();
    ctx.moveTo(0, h);
    this.terrain.forEach(p => ctx.lineTo(p.x, p.y));
    ctx.lineTo(this.terrain[this.terrain.length - 1].x, h);
    ctx.closePath();
    ctx.fill();

    // Grassy top edge
    ctx.strokeStyle = '#15803d'; // Realistic turf
    ctx.lineWidth = 5;
    ctx.beginPath();
    this.terrain.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();

    // Finish Arch / Checkpoint at target distance
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(this.targetDistance, 280, 8, 110);
    ctx.fillRect(this.targetDistance + 60, 280, 8, 110);
    // Checkered banner
    for (let cx = 0; cx < 6; cx++) {
      ctx.fillStyle = cx % 2 === 0 ? '#18181b' : '#ffffff';
      ctx.fillRect(this.targetDistance + cx * 10, 280, 10, 24);
    }
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('FINISH LINE', this.targetDistance + 2, 272);

    // Obstacles
    this.obstacles.forEach(obs => {
      if (obs.type === 'container') {
        // Shipping container
        ctx.fillStyle = '#b91c1c';
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.strokeStyle = '#7f1d1d';
        ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
      } else {
        // Industrial concrete pipes
        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.arc(obs.x + 15, obs.y + 12, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(obs.x + 15, obs.y + 12, 8, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Draw Realistic Dirt Bike & Motocross Rider
    CharacterRenderer.drawRealisticMotorcycle(
      ctx,
      this.x,
      this.y,
      this.angle,
      this.lean,
      this.wheelSpin
    );

    ctx.restore();

    // HUD (Speed, Distance, Stage)
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 14px "Space Grotesk", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel} / 30`, 24, 34);

    const speedKmh = Math.floor(Math.abs(this.vx) * 32);
    ctx.font = '700 13px monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`SPEED: ${speedKmh} KM/H`, 24, 56);

    const distRemaining = Math.max(0, Math.floor(this.targetDistance - this.x));
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`TO FINISH: ${distRemaining}m`, 24, 78);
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
