// Zombie Outbreak - Barricade Defense Shooter with 30 Levels
import { CharacterRenderer } from '../character-renderer.js';

export class ZombieSurvival {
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
    this.barricadeHp = 100;
    this.maxBarricadeHp = 100;

    // Player aiming
    this.aimX = 600;
    this.aimY = 300;
    this.ammo = 12;
    this.maxAmmo = 12;
    this.reloading = false;
    this.reloadTimer = 0;

    // Horde
    this.zombies = [];
    this.splatters = [];
    this.zombiesKilled = 0;
    this.waveTarget = 15;

    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleMouseDown = this.handleMouseDown.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);
  }

  getControls() {
    return 'Mouse: Aim Crosshair | Left Click: Shoot | R: Reload Ammo | Space: Flashlight Beam';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.attachListeners();
    this.startWave();
  }

  setLevel(levelNum, profile) {
    this.currentLevel = levelNum;
    this.waveTarget = 15 + levelNum * 4;
    this.barricadeHp = 100;
    this.zombiesKilled = 0;
    this.startWave();
  }

  startWave() {
    this.zombies = [];
    this.barricadeHp = 100;
    this.ammo = this.maxAmmo;
    this.reloading = false;
    this.zombiesKilled = 0;
  }

  attachListeners() {
    if (this.listenersAttached) return;
    if (this.canvas) {
      this.canvas.addEventListener('mousemove', this.handleMouseMove);
      this.canvas.addEventListener('mousedown', this.handleMouseDown);
    }
    window.addEventListener('keydown', this.handleKeyDown);
    this.listenersAttached = true;
  }

  detachListeners() {
    if (!this.listenersAttached) return;
    if (this.canvas) {
      this.canvas.removeEventListener('mousemove', this.handleMouseMove);
      this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    }
    window.removeEventListener('keydown', this.handleKeyDown);
    this.listenersAttached = false;
  }

  handleMouseMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    this.aimX = (e.clientX - rect.left) * (this.canvas.width / rect.width);
    this.aimY = (e.clientY - rect.top) * (this.canvas.height / rect.height);
  }

  handleMouseDown(e) {
    if (e.button === 0) {
      this.shoot();
    }
  }

  handleKeyDown(e) {
    if (e.code === 'KeyR') {
      this.reload();
    }
    if (e.code === 'Space') {
      e.preventDefault();
      this.shoot();
    }
  }

  reload() {
    if (this.reloading || this.ammo === this.maxAmmo) return;
    this.reloading = true;
    this.reloadTimer = 45;
  }

  shoot() {
    if (!this.running || this.reloading) return;

    if (this.ammo <= 0) {
      this.reload();
      return;
    }

    this.ammo--;
    if (this.sound) this.sound.shoot();

    // Check hit on closest zombie near crosshair
    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];
      const dist = Math.hypot(this.aimX - z.x, this.aimY - z.y);
      if (dist < 32) {
        // Hit!
        const isHeadshot = this.aimY < z.y - 12;
        const damage = isHeadshot ? 100 : 50;
        z.hp -= damage;
        z.hitTimer = 6;
        if (this.sound) this.sound.impact();

        // Blood splatter
        this.splatters.push({
          x: z.x,
          y: z.y,
          r: 6 + Math.random() * 8,
          alpha: 1.0
        });

        if (z.hp <= 0) {
          // Killed
          this.zombies.splice(i, 1);
          this.zombiesKilled++;
          this.score += isHeadshot ? 250 : 100;
          if (this.onScore) this.onScore(this.score);

          // Wave cleared?
          if (this.zombiesKilled >= this.waveTarget) {
            if (this.sound) this.sound.levelUp();
            this.score += 1500;
            if (this.onScore) this.onScore(this.score);
            setTimeout(() => {
              this.running = false;
              if (this.onGameOver) this.onGameOver(this.score);
            }, 800);
          }
        }
        break; // Only hit one per bullet
      }
    }
  }

  start() {
    this.running = true;
    this.loop();
  }

  restart() {
    this.score = 0;
    this.startWave();
    this.attachListeners();
    this.running = true;
  }

  update() {
    if (!this.running) return;

    // Reloading timer
    if (this.reloading) {
      this.reloadTimer--;
      if (this.reloadTimer <= 0) {
        this.reloading = false;
        this.ammo = this.maxAmmo;
      }
    }

    // Spawn zombies
    if (this.zombies.length < 8 && Math.random() < 0.035 + this.currentLevel * 0.003) {
      const laneY = 240 + Math.random() * 200;
      this.zombies.push({
        x: 980,
        y: laneY,
        speed: 0.8 + Math.random() * 0.7 + this.currentLevel * 0.04,
        walkCycle: Math.random() * 6,
        hp: 100,
        hitTimer: 0
      });
    }

    // Move zombies towards barricade at x = 200
    this.zombies.forEach(z => {
      z.walkCycle += 0.06;
      if (z.hitTimer > 0) z.hitTimer--;

      if (z.x > 210) {
        z.x -= z.speed;
      } else {
        // Attacking barricade!
        this.barricadeHp -= 0.12;
        if (Math.random() < 0.04 && this.sound) {
          this.sound.impact();
        }
      }
    });

    // Barricade breached
    if (this.barricadeHp <= 0) {
      this.barricadeHp = 0;
      if (this.sound) this.sound.explosion();
      this.running = false;
      if (this.onGameOver) this.onGameOver(this.score);
    }
  }

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    // Dark foggy apocalyptic street
    const streetGrad = ctx.createLinearGradient(0, 0, 0, h);
    streetGrad.addColorStop(0, '#090a0f');
    streetGrad.addColorStop(0.4, '#12141c');
    streetGrad.addColorStop(1, '#1c1917');
    ctx.fillStyle = streetGrad;
    ctx.fillRect(0, 0, w, h);

    // Flashlight cone from player barricade
    const flashGrad = ctx.createRadialGradient(160, 320, 20, this.aimX, this.aimY, 260);
    flashGrad.addColorStop(0, 'rgba(254, 240, 138, 0.22)');
    flashGrad.addColorStop(0.8, 'rgba(254, 240, 138, 0.05)');
    flashGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = flashGrad;
    ctx.beginPath();
    ctx.moveTo(160, 320);
    ctx.lineTo(this.aimX - 120, this.aimY - 180);
    ctx.lineTo(this.aimX + 120, this.aimY + 180);
    ctx.closePath();
    ctx.fill();

    // Blood splatters on ground
    this.splatters.forEach(s => {
      ctx.fillStyle = 'rgba(127, 29, 29, 0.7)';
      ctx.beginPath();
      ctx.arc(s.x, s.y + 24, s.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Barricade at X = 180 (Sandbags & Barbed Wire)
    ctx.fillStyle = '#78350f'; // Sandbags
    for (let by = 200; by < 480; by += 32) {
      ctx.beginPath();
      ctx.roundRect(170, by, 30, 26, 6);
      ctx.roundRect(190, by + 12, 28, 24, 6);
      ctx.fill();
      ctx.strokeStyle = '#451a03';
      ctx.strokeRect(170, by, 30, 26);
    }

    // Barbed Wire coils
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    for (let wy = 210; wy < 460; wy += 25) {
      ctx.beginPath();
      ctx.arc(220, wy, 14, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Draw Advancing Realistic Zombies
    this.zombies.forEach(z => {
      CharacterRenderer.drawZombie(
        ctx,
        z.x,
        z.y,
        z.walkCycle,
        z.hitTimer > 0
      );

      // Zombie HP Bar
      if (z.hp < 100) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(z.x - 14, z.y - 40, 28, 4);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(z.x - 14, z.y - 40, 28 * (z.hp / 100), 4);
      }
    });

    // Crosshair (Tactical Red Dot Reticle)
    ctx.save();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(this.aimX, this.aimY, 14, 0, Math.PI * 2);
    ctx.moveTo(this.aimX - 20, this.aimY); ctx.lineTo(this.aimX + 20, this.aimY);
    ctx.moveTo(this.aimX, this.aimY - 20); ctx.lineTo(this.aimX, this.aimY + 20);
    ctx.stroke();
    ctx.restore();

    // HUD (Barricade Integrity, Ammo, Kills)
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "Space Grotesk", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel} / 30: DEFENSE OUTPOST`, 24, 34);

    // Barricade Health Bar
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(24, 46, 220, 14);
    const hpColor = this.barricadeHp > 50 ? '#22c55e' : this.barricadeHp > 25 ? '#f59e0b' : '#ef4444';
    ctx.fillStyle = hpColor;
    ctx.fillRect(24, 46, 220 * (this.barricadeHp / 100), 14);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 10px monospace';
    ctx.fillText(`BARRICADE: ${Math.round(this.barricadeHp)}%`, 30, 57);

    // Ammo
    ctx.font = '700 14px monospace';
    ctx.fillStyle = this.ammo > 3 ? '#38bdf8' : '#ef4444';
    const ammoStr = this.reloading ? 'RELOADING...' : `AMMO: ${this.ammo} / ${this.maxAmmo} [R]`;
    ctx.fillText(ammoStr, 24, 84);

    // Wave Progress
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`KILLS: ${this.zombiesKilled} / ${this.waveTarget}`, 24, 106);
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
