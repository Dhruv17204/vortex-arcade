// Impossible Track - Skyway Stunt Coaster Racing with 30 Levels
import { CharacterRenderer } from '../character-renderer.js';

export class ImpossibleTrack {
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
    this.distance = 0;
    this.targetDistance = 4500;

    // Car & Skyway State
    this.x = 480;
    this.y = 380;
    this.vx = 0;
    this.speed = 10;
    this.trackWidth = 240;
    this.trackCenterX = 480;
    this.trackTargetCenterX = 480;
    this.altitude = 5000;
    this.inAir = false;
    this.jumpY = 0;
    this.jumpVy = 0;

    // Obstacles & Boost Pads
    this.pads = [];
    this.keys = {};

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
  }

  getControls() {
    return 'A / LEFT: Steer Left | D / RIGHT: Steer Right | W / UP / Space: Throttle / Stunt Jump | S / DOWN: Air Brake';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.attachListeners();
    this.generatePads();
  }

  setLevel(levelNum, profile) {
    this.currentLevel = levelNum;
    this.trackWidth = Math.max(160, 240 - levelNum * 2.5);
    this.speed = 10 + levelNum * 0.4;
    this.targetDistance = 4000 + levelNum * 400;
    this.generatePads();
  }

  generatePads() {
    this.pads = [];
    for (let z = 600; z < 8000; z += 350) {
      const type = Math.random() < 0.5 ? 'boost' : (Math.random() < 0.7 ? 'ramp' : 'gap');
      const offset = (Math.random() - 0.5) * 80;
      this.pads.push({ z, type, offset, collected: false });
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
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space'].includes(e.code)) {
      e.preventDefault();
      this.keys[e.code] = true;
    }
  }

  handleKeyUp(e) {
    this.keys[e.code] = false;
  }

  start() {
    this.running = true;
    this.loop();
  }

  restart() {
    this.score = 0;
    this.distance = 0;
    this.x = 480;
    this.vx = 0;
    this.inAir = false;
    this.jumpY = 0;
    this.jumpVy = 0;
    this.generatePads();
    this.attachListeners();
    this.running = true;
  }

  update() {
    if (!this.running) return;

    const left = this.keys['KeyA'] || this.keys['ArrowLeft'];
    const right = this.keys['KeyD'] || this.keys['ArrowRight'];
    const jump = this.keys['Space'] || this.keys['KeyW'] || this.keys['ArrowUp'];

    // Steering
    if (left) this.vx -= 0.6;
    else if (right) this.vx += 0.6;
    else this.vx *= 0.88;

    this.x += this.vx;

    // Track banking / shifting
    this.trackTargetCenterX = 480 + Math.sin(this.distance * 0.003) * 120;
    this.trackCenterX += (this.trackTargetCenterX - this.trackCenterX) * 0.1;

    // Airborne mechanics
    if (this.inAir) {
      this.jumpY += this.jumpVy;
      this.jumpVy += 0.6;
      if (this.jumpY >= 0) {
        this.jumpY = 0;
        this.inAir = false;
        if (this.sound) this.sound.impact();
      }
    } else if (jump) {
      this.inAir = true;
      this.jumpVy = -10;
      if (this.sound) this.sound.jump();
    }

    // Check if fallen off the skyway track edge
    const trackLeft = this.trackCenterX - this.trackWidth / 2;
    const trackRight = this.trackCenterX + this.trackWidth / 2;

    if (!this.inAir && (this.x < trackLeft || this.x > trackRight)) {
      // Fallen into abyss!
      if (this.sound) this.sound.explosion();
      this.running = false;
      setTimeout(() => {
        if (this.onGameOver) this.onGameOver(this.score);
      }, 700);
      return;
    }

    // Scroll distance
    this.distance += this.speed;
    this.score = Math.floor(this.distance / 2);
    if (this.onScore) this.onScore(this.score);

    // Update pads & ramps
    this.pads.forEach(p => {
      p.z -= this.speed;
      if (!p.collected && p.z > 50 && p.z < 120) {
        const padX = this.trackCenterX + p.offset;
        if (Math.abs(this.x - padX) < 45) {
          p.collected = true;
          if (p.type === 'boost') {
            this.speed += 4;
            if (this.sound) this.sound.turbo();
            setTimeout(() => { this.speed -= 4; }, 1500);
          } else if (p.type === 'ramp') {
            this.inAir = true;
            this.jumpVy = -14;
            if (this.sound) this.sound.launch();
          }
        }
      }
    });

    // Check finish line
    if (this.distance >= this.targetDistance) {
      if (this.sound) this.sound.levelUp();
      this.score += 3000;
      if (this.onScore) this.onScore(this.score);
      this.running = false;
      if (this.onGameOver) this.onGameOver(this.score);
    }
  }

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    // Atmospheric High-Altitude Cloud Sea & Sky
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, '#020617');
    skyGrad.addColorStop(0.5, '#0f172a');
    skyGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Cloud layers below
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc((i * 240 + this.distance * 0.1) % (w + 200) - 100, h - 40, 120, 0, Math.PI * 2);
      ctx.fill();
    }

    // Skyway Track Deck (Perspective into distance)
    const tCenter = this.trackCenterX;
    const tWidth = this.trackWidth;

    // Orange / Steel Truss Edge
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(tCenter - tWidth / 2 - 8, 0, 8, h);
    ctx.fillRect(tCenter + tWidth / 2, 0, 8, h);

    // Track Surface (Dark Carbon Asphalt)
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(tCenter - tWidth / 2, 0, tWidth, h);

    // Track Surface Grid lines
    ctx.strokeStyle = 'rgba(214, 168, 95, 0.25)';
    ctx.lineWidth = 2;
    for (let gy = 0; gy < h; gy += 45) {
      const lineY = (gy + this.distance) % h;
      ctx.beginPath();
      ctx.moveTo(tCenter - tWidth / 2, lineY);
      ctx.lineTo(tCenter + tWidth / 2, lineY);
      ctx.stroke();
    }

    // Boost Pads & Stunt Ramps
    this.pads.forEach(p => {
      if (p.z > 0 && p.z < 800) {
        const py = h - p.z;
        const px = tCenter + p.offset;
        if (p.type === 'boost') {
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.moveTo(px - 16, py + 12);
          ctx.lineTo(px, py - 12);
          ctx.lineTo(px + 16, py + 12);
          ctx.fill();
        } else if (p.type === 'ramp') {
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(px - 22, py - 8, 44, 16);
          ctx.fillStyle = '#fff';
          ctx.fillText('▲ RAMP', px - 18, py + 4);
        }
      }
    });

    // Player Car on Track (with jump elevation)
    const carY = this.y + this.jumpY;

    // Drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + 10, 24, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    CharacterRenderer.drawRealisticCar(
      ctx,
      this.x,
      carY,
      -Math.PI / 2 + this.vx * 0.05,
      '#e05252',
      true
    );

    // HUD (Stage, Altitude, Distance)
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel} / 30: IMPOSSIBLE TRACK`, 24, 34);

    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillStyle = '#d6a85f';
    ctx.fillText(`ALTITUDE: 5,420M`, 24, 56);

    const remDist = Math.max(0, Math.floor(this.targetDistance - this.distance));
    ctx.fillStyle = '#78b8ff';
    ctx.fillText(`FINISH: ${remDist}M`, 24, 78);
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
