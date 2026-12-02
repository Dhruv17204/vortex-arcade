// Jungle Runner - Aztec Temple Ruins Action Parkour with 30 Levels
import { CharacterRenderer } from '../character-renderer.js';

export class JungleRunner {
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
    this.idols = 0;
    this.currentLevel = 1;
    this.distance = 0;
    this.targetDistance = 4200;
    this.speed = 9;

    // Runner Lane (0 = Left, 1 = Center, 2 = Right)
    this.lane = 1;
    this.laneX = 480;
    this.lanes = [340, 480, 620];
    this.isJumping = false;
    this.jumpY = 0;
    this.jumpVy = 0;
    this.isSliding = false;
    this.slideTimer = 0;

    // Hazards (Rolling boulder, stone spikes, low vine)
    this.hazards = [];
    this.goldIdols = [];

    this.handleKeyDown = this.handleKeyDown.bind(this);
  }

  getControls() {
    return 'A / LEFT: Jump Lane Left | D / RIGHT: Jump Lane Right | W / UP / Space: Leap Over Spikes | S / DOWN: Slide Under Vines';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.attachListeners();
    this.spawnTempleTrack();
  }

  setLevel(levelNum, profile) {
    this.currentLevel = levelNum;
    this.speed = 9 + (levelNum - 1) * 0.35;
    this.targetDistance = 3800 + levelNum * 350;
    this.spawnTempleTrack();
  }

  spawnTempleTrack() {
    this.hazards = [];
    this.goldIdols = [];

    for (let z = 600; z < 7500; z += 300) {
      const lane = Math.floor(Math.random() * 3);
      const type = Math.random() < 0.4 ? 'spikes' : (Math.random() < 0.7 ? 'vine' : 'boulder');
      this.hazards.push({ lane, z, type });

      // Gold Idols
      const idolLane = (lane + 1) % 3;
      this.goldIdols.push({ lane: idolLane, z: z + 60, collected: false });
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
      if (this.lane > 0) {
        this.lane--;
        if (this.sound) this.sound.click();
      }
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      if (this.lane < 2) {
        this.lane++;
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
        this.slideTimer = 22;
        if (this.isJumping) this.jumpVy = 13;
      }
    }
  }

  start() {
    this.running = true;
    this.loop();
  }

  restart() {
    this.score = 0;
    this.idols = 0;
    this.distance = 0;
    this.lane = 1;
    this.isJumping = false;
    this.jumpY = 0;
    this.isSliding = false;
    this.spawnTempleTrack();
    this.attachListeners();
    this.running = true;
  }

  update() {
    if (!this.running) return;

    // Smooth horizontal lane transition
    const targetX = this.lanes[this.lane];
    this.laneX += (targetX - this.laneX) * 0.25;

    // Jump physics
    if (this.isJumping) {
      this.jumpY += this.jumpVy;
      this.jumpVy += 0.7;
      if (this.jumpY >= 0) {
        this.jumpY = 0;
        this.isJumping = false;
      }
    }

    // Slide timer
    if (this.isSliding) {
      this.slideTimer--;
      if (this.slideTimer <= 0) this.isSliding = false;
    }

    this.distance += this.speed;
    this.score = Math.floor(this.distance / 3) + this.idols * 100;
    if (this.onScore) this.onScore(this.score);

    // Hazard checks
    for (let i = 0; i < this.hazards.length; i++) {
      const h = this.hazards[i];
      h.z -= this.speed;

      if (h.z > 80 && h.z < 150 && h.lane === this.lane) {
        if (h.type === 'spikes' && !this.isJumping) {
          this.crash();
          return;
        } else if (h.type === 'vine' && !this.isSliding) {
          this.crash();
          return;
        } else if (h.type === 'boulder') {
          this.crash();
          return;
        }
      }
    }

    // Idol pickups
    this.goldIdols.forEach(idol => {
      idol.z -= this.speed;
      if (!idol.collected && idol.z > 80 && idol.z < 150 && idol.lane === this.lane) {
        idol.collected = true;
        this.idols++;
        if (this.sound) this.sound.coin();
      }
    });

    // Target distance check
    if (this.distance >= this.targetDistance) {
      if (this.sound) this.sound.levelUp();
      this.score += 2500;
      if (this.onScore) this.onScore(this.score);
      this.running = false;
      if (this.onGameOver) this.onGameOver(this.score);
    }
  }

  crash() {
    if (this.sound) this.sound.impact();
    this.running = false;
    setTimeout(() => {
      if (this.onGameOver) this.onGameOver(this.score);
    }, 600);
  }

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    // Aztec Rainforest Canopy & Mist
    const jungleGrad = ctx.createLinearGradient(0, 0, 0, h);
    jungleGrad.addColorStop(0, '#061a12');
    jungleGrad.addColorStop(0.5, '#0d2818');
    jungleGrad.addColorStop(1, '#1c1917');
    ctx.fillStyle = jungleGrad;
    ctx.fillRect(0, 0, w, h);

    // Ancient Stone Pavers (Vanishing point: 480, 200)
    const vpX = 480;
    const vpY = 200;

    // Stone flagstone floor
    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.moveTo(vpX - 80, vpY);
    ctx.lineTo(vpX + 80, vpY);
    ctx.lineTo(760, h);
    ctx.lineTo(200, h);
    ctx.closePath();
    ctx.fill();

    // Moss stone borders
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(vpX - 80, vpY); ctx.lineTo(200, h);
    ctx.moveTo(vpX + 80, vpY); ctx.lineTo(760, h);
    ctx.stroke();

    // Draw Hazards in 3D perspective
    const sortedHazards = [...this.hazards].filter(hz => hz.z > 0 && hz.z < 2500).sort((a, b) => b.z - a.z);

    sortedHazards.forEach(hz => {
      const depth = 1 - (hz.z / 2500);
      const y = vpY + (h - vpY) * depth;
      const x = vpX + (this.lanes[hz.lane] - vpX) * depth;
      const scale = 0.2 + depth * 0.8;

      if (hz.type === 'boulder') {
        ctx.fillStyle = '#78716c';
        ctx.beginPath();
        ctx.arc(x, y - 30 * scale, 30 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#44403c';
        ctx.stroke();
      } else if (hz.type === 'spikes') {
        ctx.fillStyle = '#b91c1c';
        const sw = 50 * scale;
        const sh = 30 * scale;
        ctx.fillRect(x - sw / 2, y - sh, sw, sh);
      } else {
        // Low jungle vine branch
        ctx.fillStyle = '#166534';
        const vw = 60 * scale;
        const vh = 10 * scale;
        ctx.fillRect(x - vw / 2, y - 60 * scale, vw, vh);
      }
    });

    // Gold Idols
    this.goldIdols.forEach(idol => {
      if (idol.collected || idol.z <= 0 || idol.z >= 2500) return;
      const depth = 1 - (idol.z / 2500);
      const y = vpY + (h - vpY) * depth - 20 * depth;
      const x = vpX + (this.lanes[idol.lane] - vpX) * depth;

      ctx.fillStyle = '#d6a85f';
      ctx.beginPath();
      ctx.arc(x, y, 9 * depth, 0, Math.PI * 2);
      ctx.fill();
    });

    // Draw Explorer Runner
    const rx = this.laneX;
    const ry = 460 + this.jumpY;

    ctx.save();
    ctx.translate(rx, ry);

    // Drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 14 - this.jumpY * 0.3, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Explorer Outfit (Khaki shirt, leather satchel, boots)
    if (this.isSliding) {
      ctx.fillStyle = '#78350f'; // Leather jacket
      ctx.roundRect(-16, -10, 32, 16, 4);
      ctx.fill();
    } else {
      ctx.fillStyle = '#451a03'; // Brown explorer pants
      ctx.fillRect(-7, -4, 6, 18);
      ctx.fillRect(1, -4, 6, 18);

      ctx.fillStyle = '#d97706'; // Khaki explorer shirt
      ctx.roundRect(-10, -26, 20, 22, 3);
      ctx.fill();

      // Fedora hat
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.ellipse(0, -34, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // HUD (Stage, Golden Idols, Distance)
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel} / 30: AZTEC RUINS`, 24, 34);

    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillStyle = '#d6a85f';
    ctx.fillText(`✦ IDOLS: ${this.idols}`, 24, 56);

    const remDist = Math.max(0, Math.floor(this.targetDistance - this.distance));
    ctx.fillStyle = '#78b8ff';
    ctx.fillText(`REMAINING: ${remDist}M`, 24, 78);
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
