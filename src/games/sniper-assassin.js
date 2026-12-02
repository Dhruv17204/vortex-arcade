// Sniper Assassin - Realistic Rooftop Tactical Sniper Simulation with 30 Levels
import { CharacterRenderer } from '../character-renderer.js';

export class SniperAssassin {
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
    this.bullets = 3;
    this.missionCleared = false;

    // Scope crosshair position
    this.scopeX = 480;
    this.scopeY = 270;
    this.zoom = 1;

    // Wind conditions
    this.wind = 0; // -2 to +2
    this.breatheBob = 0;

    // Urban City Rooftops & Civilians / Syndicate Targets
    this.targets = [];
    this.targetId = 0;
    this.shotsFired = 0;

    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleMouseDown = this.handleMouseDown.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);
  }

  getControls() {
    return 'Mouse: Aim Tactical Scope | Left Click: Fire High-Caliber Round | Right Click / Shift: Hold Breath Steady';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.attachListeners();
    this.spawnMission();
  }

  setLevel(levelNum, profile) {
    this.currentLevel = levelNum;
    this.bullets = Math.max(2, 4 - Math.floor(levelNum / 10));
    this.wind = (Math.random() - 0.5) * (levelNum * 0.4);
    this.spawnMission();
  }

  spawnMission() {
    this.targets = [];
    this.bullets = 3;
    this.missionCleared = false;
    this.shotsFired = 0;

    // Generate 4-7 urban pedestrians on rooftops
    const numPeople = 4 + Math.min(6, this.currentLevel);
    const targetIdx = Math.floor(Math.random() * numPeople);

    for (let i = 0; i < numPeople; i++) {
      const isTarget = i === targetIdx;
      this.targets.push({
        id: i,
        x: 180 + i * 110 + (Math.random() - 0.5) * 40,
        y: 310 + (i % 2 === 0 ? 0 : 35),
        vx: (Math.random() - 0.5) * (0.6 + this.currentLevel * 0.05),
        walkCycle: Math.random() * Math.PI * 2,
        isTarget,
        alive: true
      });
    }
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
    this.scopeX = (e.clientX - rect.left) * (this.canvas.width / rect.width);
    this.scopeY = (e.clientY - rect.top) * (this.canvas.height / rect.height);
  }

  handleMouseDown(e) {
    if (e.button === 0) {
      this.fireBullet();
    }
  }

  handleKeyDown(e) {
    if (e.code === 'Space') {
      e.preventDefault();
      this.fireBullet();
    }
  }

  fireBullet() {
    if (!this.running || this.bullets <= 0 || this.missionCleared) return;

    this.bullets--;
    this.shotsFired++;
    if (this.sound) this.sound.shoot();

    // Calculate actual impact point adjusted for wind
    const impactX = this.scopeX + this.wind * 15;
    const impactY = this.scopeY;

    // Check target hits
    let hitAny = false;
    this.targets.forEach(t => {
      if (!t.alive) return;
      const hitDist = Math.hypot(impactX - t.x, impactY - (t.y - 10));
      if (hitDist < 25) {
        // Hit person!
        t.alive = false;
        hitAny = true;
        if (this.sound) this.sound.impact();

        if (t.isTarget) {
          // Mission Success!
          this.missionCleared = true;
          this.score += 1500 + this.bullets * 500;
          if (this.sound) this.sound.levelUp();
          if (this.onScore) this.onScore(this.score);

          setTimeout(() => {
            this.running = false;
            if (this.onGameOver) this.onGameOver(this.score);
          }, 1200);
        } else {
          // Hit civilian (penalty)
          this.score = Math.max(0, this.score - 500);
          if (this.onScore) this.onScore(this.score);
        }
      }
    });

    // If out of bullets without clearing target
    if (this.bullets <= 0 && !this.missionCleared) {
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
    this.spawnMission();
    this.attachListeners();
    this.running = true;
  }

  update() {
    if (!this.running) return;

    this.breatheBob = Math.sin(Date.now() * 0.002) * 1.5;

    // Move targets on rooftop
    this.targets.forEach(t => {
      if (!t.alive) return;
      t.x += t.vx;
      t.walkCycle += 0.05;

      if (t.x < 120 || t.x > 840) {
        t.vx *= -1;
      }
    });
  }

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    // Realistic Urban Dusk Sky
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, '#0c1022');
    skyGrad.addColorStop(0.5, '#1e243d');
    skyGrad.addColorStop(1, '#3b2d4a');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // City Skyline & Skyscraper silhouettes
    ctx.fillStyle = '#070a14';
    ctx.fillRect(80, 160, 140, 380);
    ctx.fillRect(260, 120, 160, 420);
    ctx.fillRect(460, 140, 180, 400);
    ctx.fillRect(680, 180, 150, 360);

    // Skyscraper office windows (lit and dark)
    for (let wx = 95; wx < 820; wx += 35) {
      for (let wy = 170; wy < 480; wy += 28) {
        if ((wx + wy) % 5 === 0) {
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(wx, wy, 16, 12);
        }
      }
    }

    // Rooftop Foreground Ledge
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(100, 340, 760, 200);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.strokeRect(100, 340, 760, 200);

    // AC units & rooftop water towers
    ctx.fillStyle = '#475569';
    ctx.fillRect(140, 290, 50, 50); // Water tank
    ctx.fillRect(720, 310, 45, 30); // HVAC unit

    // Draw Urban Pedestrians / Targets
    this.targets.forEach(t => {
      if (t.alive) {
        CharacterRenderer.drawUrbanPerson(
          ctx,
          t.x,
          t.y,
          t.walkCycle,
          t.isTarget
        );
      } else {
        // Neutralized Target on Ground
        ctx.fillStyle = '#7f1d1d';
        ctx.beginPath();
        ctx.ellipse(t.x, t.y + 30, 24, 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Draw Tactical Sniper Optical Scope Overlay
    CharacterRenderer.drawSniperScope(
      ctx,
      this.scopeX,
      this.scopeY + this.breatheBob,
      w,
      h,
      this.zoom
    );

    // Mission Brief HUD
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "Space Grotesk", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel} / 30: OPERATION SILENT EAGLE`, 24, 34);

    ctx.fillStyle = '#f87171';
    ctx.font = '700 13px monospace';
    ctx.fillText(`TARGET: RED TIE SYNDICATE AGENT WITH BRIEFCASE`, 24, 56);

    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`ROUNDS: ${'▮ '.repeat(this.bullets)}${'▯ '.repeat(3 - this.bullets)}`, 24, 78);

    const windStr = this.wind > 0 ? `→ ${this.wind.toFixed(1)} M/S` : `← ${Math.abs(this.wind).toFixed(1)} M/S`;
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`WIND DRIFT: ${windStr}`, 24, 100);

    if (this.missionCleared) {
      ctx.fillStyle = '#22c55e';
      ctx.font = '900 42px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TARGET ELIMINATED', w / 2, 80);
      ctx.textAlign = 'left';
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
    this.detachListeners();
  }
}
