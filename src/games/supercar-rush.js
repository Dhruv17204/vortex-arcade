// Supercar Rush - High-Speed Highway Traffic Racer with 30 Levels
import { CharacterRenderer } from '../character-renderer.js';

export class SupercarRush {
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

    this.score = 0;
    this.currentLevel = 1;
    this.distance = 0;
    this.targetDistance = 1500;
    this.speed = 12;
    this.nitro = 100;
    this.isNitro = false;

    // Player Hypercar
    this.player = {
      x: 480,
      y: 420,
      targetX: 480,
      w: 48,
      h: 84
    };

    // 4 Lanes: 280, 410, 550, 680
    this.lanes = [310, 430, 550, 670];
    this.currentLane = 1;

    // Traffic cars
    this.traffic = [];
    this.roadScrollY = 0;
    this.nearMissCombo = 0;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
  }

  getControls() {
    return 'A / LEFT: Steer Left | D / RIGHT: Steer Right | W / UP / Space: Nitro Turbo Boost | S / DOWN: Brake';
  }

  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;
    this.onStageComplete = onStageComplete;

    this.attachListeners();
    this.spawnInitialTraffic();
  }

  setQuality(q) {
    this.quality = q || 'ULTRA';
  }

  togglePause() {
    this.paused = !this.paused;
  }

  setLevel(levelNum, profile) {
    this.currentLevel = levelNum;
    this.speed = 12 + (levelNum - 1) * 0.4;
    this.distance = 0;
    this.targetDistance = (profile && profile.targetDistance) || (1500 + (levelNum - 1) * 180);
    this.spawnInitialTraffic();
  }

  spawnInitialTraffic() {
    this.traffic = [];
    for (let i = 0; i < 6; i++) {
      const laneIdx = Math.floor(Math.random() * 4);
      this.traffic.push({
        x: this.lanes[laneIdx],
        y: -100 - i * 160,
        speed: 4 + Math.random() * 3,
        color: ['#e2e8f0', '#3b82f6', '#10b981', '#f59e0b', '#dc2626'][i % 5]
      });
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
    if (!this.running) return;

    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      if (this.currentLane > 0) {
        this.currentLane--;
        this.player.targetX = this.lanes[this.currentLane];
        if (this.sound) this.sound.click();
      }
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      if (this.currentLane < 3) {
        this.currentLane++;
        this.player.targetX = this.lanes[this.currentLane];
        if (this.sound) this.sound.click();
      }
    } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      if (this.nitro > 10) {
        this.isNitro = true;
        if (this.sound) this.sound.turbo();
      }
    }
  }

  handleKeyUp(e) {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      this.isNitro = false;
    }
  }

  start() {
    this.running = true;
    this.loop();
  }

  restart() {
    this.score = 0;
    this.distance = 0;
    this.nitro = 100;
    this.paused = false;
    this.currentLane = 1;
    this.player.x = this.lanes[1];
    this.player.targetX = this.lanes[1];
    this.spawnInitialTraffic();
    this.attachListeners();
    this.running = true;
  }

  update() {
    if (!this.running || this.paused) return;

    // Smooth lane steering
    this.player.x += (this.player.targetX - this.player.x) * 0.25;

    // Nitro handling
    let currentSpeed = this.speed;
    if (this.isNitro && this.nitro > 0) {
      currentSpeed *= 1.5;
      this.nitro = Math.max(0, this.nitro - 0.6);
      if (this.nitro <= 0) this.isNitro = false;
    } else {
      this.nitro = Math.min(100, this.nitro + 0.15); // Auto-recharge
    }

    // Scroll road
    this.roadScrollY = (this.roadScrollY + currentSpeed) % 40;

    // Traffic updates & collisions
    for (let i = 0; i < this.traffic.length; i++) {
      const t = this.traffic[i];
      t.y += currentSpeed - t.speed;

      // Check collision
      const dx = Math.abs(this.player.x - t.x);
      const dy = Math.abs(this.player.y - t.y);

      if (dx < 36 && dy < 50) {
        // Crash!
        if (this.sound) this.sound.explosion();
        this.running = false;
        setTimeout(() => {
          if (this.onGameOver) this.onGameOver(this.score);
        }, 600);
        return;
      }

      // Near miss bonus
      if (dx < 55 && dy < 55 && !t.scoredNearMiss) {
        t.scoredNearMiss = true;
        this.nearMissCombo++;
        this.score += 250 * this.nearMissCombo;
        if (this.sound) this.sound.score();
      }

      // Recycle car when passed off bottom
      if (t.y > 600) {
        t.y = -120 - Math.random() * 80;
        t.x = this.lanes[Math.floor(Math.random() * 4)];
        t.scoredNearMiss = false;
      }
    }

    // Accumulate distance score & check stage completion
    this.distance += currentSpeed * 0.65;
    this.score += Math.floor(currentSpeed * 0.5);
    if (this.onScore) this.onScore(this.score);

    if (this.distance >= this.targetDistance && this.onStageComplete) {
      this.running = false;
      if (this.sound) this.sound.score();
      const stars = this.score >= this.targetDistance * 0.95 ? 3 : (this.score >= this.targetDistance * 0.65 ? 2 : 1);
      this.onStageComplete(this.score, stars, this.currentLevel);
    }
  }

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    // 5 European Autobahn Biome Palettes across 30 Stages
    const biomeIdx = Math.floor((this.currentLevel - 1) / 6) % 5;
    const shoulders = ['#1b3a2b', '#1e293b', '#3b2638', '#0f172a', '#162436'];
    ctx.fillStyle = shoulders[biomeIdx];
    ctx.fillRect(0, 0, w, h);

    // 4-Lane Highway (X: 250 to 730)
    ctx.fillStyle = '#11151d';
    ctx.fillRect(250, 0, 480, h);

    // Guardrails with Amber Reflectors
    for (let y = -20; y < h + 20; y += 40) {
      const gy = (y + this.roadScrollY) % h;
      ctx.fillStyle = '#475569';
      ctx.fillRect(240, gy, 8, 20);
      ctx.fillRect(732, gy, 8, 20);
      ctx.fillStyle = '#d6a85f';
      ctx.fillRect(244, gy + 6, 4, 8);
      ctx.fillRect(732, gy + 6, 4, 8);
    }

    // White dashed lane markers
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 3;
    ctx.setLineDash([20, 25]);
    ctx.lineDashOffset = -this.roadScrollY;

    [370, 490, 610].forEach(lx => {
      ctx.beginPath();
      ctx.moveTo(lx, 0); ctx.lineTo(lx, h);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // Draw Traffic Cars
    this.traffic.forEach(t => {
      CharacterRenderer.drawRealisticCar(
        ctx,
        t.x,
        t.y,
        Math.PI / 2, // Facing downward
        t.color,
        false
      );
    });

    // Draw Player Hypercar (Facing upward)
    CharacterRenderer.drawRealisticCar(
      ctx,
      this.player.x,
      this.player.y,
      -Math.PI / 2,
      '#d6a85f', // Gold edition supercar
      true
    );

    // Nitro exhaust flame
    if (this.isNitro) {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(this.player.x - 8, this.player.y + 28, 5 + Math.random() * 4, 0, Math.PI * 2);
      ctx.arc(this.player.x + 8, this.player.y + 28, 5 + Math.random() * 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // HUD (Speed, Nitro Tank, Score, Stage)
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel} / 30: SUPERCAR RUSH`, 24, 34);

    const kmh = Math.floor(this.speed * (this.isNitro ? 26 : 18));
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillStyle = '#78b8ff';
    ctx.fillText(`SPEED: ${kmh} KM/H`, 24, 56);

    // Nitro Bar
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(24, 68, 160, 8);
    ctx.fillStyle = this.nitro > 20 ? '#38bdf8' : '#ef4444';
    ctx.fillRect(24, 68, 160 * (this.nitro / 100), 8);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.fillText('NITRO BOOST [SPACE]', 24, 90);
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
