// Grid Drift - Synthwave Highway Speed Racer with Realistic Sports Cars & Headlights
export class GridDrift {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;

    this.running = false;
    this.animId = null;
    this.listenersAttached = false;

    this.lanes = [340, 480, 620];
    this.currentLane = 1;
    this.player = { x: 480, targetX: 480, y: 430, w: 46, h: 76 };

    this.speed = 8.5;
    this.score = 0;
    this.obstacles = [];
    this.boosts = [];
    this.particles = [];
    this.spawnTimer = 0;
    this.gridOffset = 0;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
  }

  getControls() {
    return 'A & D / ARROWS or CLICK to Weave Lanes | Avoid traffic & collect nitro boosts';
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
    if (this.canvas) {
      this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    }
    this.listenersAttached = true;
  }

  detachListeners() {
    if (!this.listenersAttached) return;
    window.removeEventListener('keydown', this.handleKeyDown);
    if (this.canvas) {
      this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    }
    this.listenersAttached = false;
  }

  resize() {
    if (!this.canvas) return;
    this.canvas.width = 960;
    this.canvas.height = 540;
    this.lanes = [340, 480, 620];
    this.player.y = this.canvas.height - 110;
  }

  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      e.preventDefault();
      this.switchLane(-1);
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      e.preventDefault();
      this.switchLane(1);
    }
  }

  handlePointerDown(e) {
    if (!this.running) return;
    const rect = this.canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * this.canvas.width;
    if (x < this.player.x) {
      this.switchLane(-1);
    } else {
      this.switchLane(1);
    }
  }

  switchLane(dir) {
    const next = Math.max(0, Math.min(this.lanes.length - 1, this.currentLane + dir));
    if (next !== this.currentLane) {
      this.currentLane = next;
      this.player.targetX = this.lanes[this.currentLane];
      if (this.sound) this.sound.jump();
    }
  }

  start() {
    if (this.animId) cancelAnimationFrame(this.animId);
    this.attachListeners();

    this.running = true;
    this.score = 0;
    this.speed = 8.5;
    this.currentLane = 1;
    this.player.x = this.lanes[1];
    this.player.targetX = this.lanes[1];
    this.obstacles = [];
    this.boosts = [];
    this.particles = [];
    this.spawnTimer = 45;

    if (this.onScore) this.onScore(0);
    this.loop();
  }

  spawnTraffic() {
    const lane = Math.floor(Math.random() * this.lanes.length);
    const isBoost = Math.random() < 0.25;

    if (isBoost) {
      this.boosts.push({
        lane,
        x: this.lanes[lane],
        y: -50,
        radius: 14,
        color: '#fbbf24'
      });
    } else {
      const colors = ['#f43f5e', '#a855f7', '#10b981'];
      this.obstacles.push({
        lane,
        x: this.lanes[lane],
        y: -90,
        w: 44,
        h: 74,
        color: colors[Math.floor(Math.random() * colors.length)],
        speed: Math.random() * 2 + 3.5
      });
    }
  }

  update() {
    if (!this.running) return;

    this.speed += 0.0022;
    this.score += 2;
    if (this.score % 20 === 0 && this.onScore) {
      this.onScore(Math.floor(this.score / 10));
    }

    this.gridOffset = (this.gridOffset + this.speed) % 60;

    // Smooth lane shift
    this.player.x += (this.player.targetX - this.player.x) * 0.22;

    // Exhaust Blue Flame Particles
    if (Math.random() < 0.8) {
      this.particles.push({
        x: this.player.x + (Math.random() - 0.5) * 18,
        y: this.player.y + this.player.h / 2 + 4,
        vx: (Math.random() - 0.5) * 2,
        vy: this.speed * 0.7,
        color: ['#00f2fe', '#38bdf8', '#ffffff'][Math.floor(Math.random() * 3)],
        life: 0.6
      });
    }

    // Spawn
    this.spawnTimer--;
    if (this.spawnTimer <= 0) {
      this.spawnTraffic();
      this.spawnTimer = Math.max(28, 62 - Math.floor(this.score / 400));
    }

    // Update Obstacles
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.y += this.speed - obs.speed;

      if (
        Math.abs(obs.x - this.player.x) < 36 &&
        Math.abs(obs.y - this.player.y) < 65
      ) {
        this.running = false;
        if (this.sound) this.sound.explosion();

        for (let p = 0; p < 40; p++) {
          const a = Math.random() * Math.PI * 2;
          const spd = Math.random() * 8 + 2;
          this.particles.push({
            x: this.player.x,
            y: this.player.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            color: ['#00f2fe', '#f43f5e', '#ffffff'][Math.floor(Math.random() * 3)],
            life: 1
          });
        }

        setTimeout(() => {
          if (this.onGameOver) this.onGameOver(Math.floor(this.score / 10));
        }, 500);
        return;
      }

      if (obs.y > this.canvas.height + 100) {
        this.obstacles.splice(i, 1);
      }
    }

    // Update Boosts
    for (let i = this.boosts.length - 1; i >= 0; i--) {
      const b = this.boosts[i];
      b.y += this.speed;

      if (
        Math.abs(b.x - this.player.x) < 36 &&
        Math.abs(b.y - this.player.y) < 45
      ) {
        if (this.sound) this.sound.score();
        this.score += 350;
        if (this.onScore) this.onScore(Math.floor(this.score / 10));

        for (let p = 0; p < 16; p++) {
          this.particles.push({
            x: b.x,
            y: b.y,
            vx: (Math.random() - 0.5) * 6,
            vy: (Math.random() - 0.5) * 6,
            color: '#fbbf24',
            life: 0.8
          });
        }
        this.boosts.splice(i, 1);
        continue;
      }

      if (b.y > this.canvas.height + 50) {
        this.boosts.splice(i, 1);
      }
    }

    // Update Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.04;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  // Draw Realistic Top-Down Supercar
  drawSupercar(x, y, w, h, color, isPlayer = false) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y);

    // Forward Headlight Beam Cones on Dark Highway
    const lightGrad = ctx.createLinearGradient(0, -h / 2, 0, -h / 2 - 140);
    lightGrad.addColorStop(0, isPlayer ? 'rgba(0, 242, 254, 0.45)' : 'rgba(255, 235, 120, 0.35)');
    lightGrad.addColorStop(1, 'transparent');

    ctx.fillStyle = lightGrad;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 4, -h / 2);
    ctx.lineTo(-w / 2 - 20, -h / 2 - 140);
    ctx.lineTo(w / 2 + 20, -h / 2 - 140);
    ctx.lineTo(w / 2 - 4, -h / 2);
    ctx.closePath();
    ctx.fill();

    // Drop Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.roundRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 10);
    ctx.fill();

    // 4 Wheels
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-w / 2 - 3, -h / 2 + 10, 5, 14);
    ctx.fillRect(w / 2 - 2, -h / 2 + 10, 5, 14);
    ctx.fillRect(-w / 2 - 3, h / 2 - 24, 5, 14);
    ctx.fillRect(w / 2 - 2, h / 2 - 24, 5, 14);

    // Metallic Chiseled Body
    const carGrad = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    carGrad.addColorStop(0, '#0f172a');
    carGrad.addColorStop(0.5, color);
    carGrad.addColorStop(1, '#1e293b');

    ctx.shadowColor = color;
    ctx.shadowBlur = isPlayer ? 18 : 10;
    ctx.fillStyle = carGrad;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 10);
    ctx.fill();

    // Racing Stripes
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-3, -h / 2, 2, h);
    ctx.fillRect(1, -h / 2, 2, h);

    // Aerodynamic Windshield Glass & Sun Reflection
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.roundRect(-w / 2 + 6, -h / 2 + 22, w - 12, 26, 4);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 8, -h / 2 + 24);
    ctx.lineTo(w / 2 - 8, -h / 2 + 46);
    ctx.stroke();

    // Rear Spoiler
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-w / 2 + 2, h / 2 - 6, w - 4, 4);

    // Taillights
    ctx.fillStyle = '#ef4444';
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = 10;
    ctx.fillRect(-w / 2 + 4, h / 2 - 3, 8, 3);
    ctx.fillRect(w / 2 - 12, h / 2 - 3, 8, 3);

    ctx.restore();
  }

  draw() {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#04050d';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Highway Road Surface with Textured Asphalt
    const roadLeft = 240;
    const roadRight = 720;
    const roadWidth = roadRight - roadLeft;

    ctx.fillStyle = '#0a0d18';
    ctx.fillRect(roadLeft, 0, roadWidth, canvas.height);

    // Glowing Road Borders
    ctx.save();
    ctx.shadowColor = '#9d4edd';
    ctx.shadowBlur = 16;
    ctx.strokeStyle = '#9d4edd';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(roadLeft, 0);
    ctx.lineTo(roadLeft, canvas.height);
    ctx.moveTo(roadRight, 0);
    ctx.lineTo(roadRight, canvas.height);
    ctx.stroke();
    ctx.restore();

    // Lane Dividers
    ctx.strokeStyle = 'rgba(0, 242, 254, 0.4)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([30, 30]);
    ctx.lineDashOffset = -this.gridOffset;

    ctx.beginPath();
    ctx.moveTo(410, 0);
    ctx.lineTo(410, canvas.height);
    ctx.moveTo(550, 0);
    ctx.lineTo(550, canvas.height);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw Boost Orbs
    this.boosts.forEach(b => {
      ctx.save();
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 18;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Draw Traffic Cars
    this.obstacles.forEach(obs => {
      this.drawSupercar(obs.x, obs.y, obs.w, obs.h, obs.color, false);
    });

    // Draw Player Supercar
    if (this.running) {
      this.drawSupercar(this.player.x, this.player.y, this.player.w, this.player.h, '#00f2fe', true);
    }

    // Draw Exhaust Particles
    this.particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  loop() {
    if (!this.running && this.particles.length === 0) return;
    this.update();
    this.draw();
    this.animId = requestAnimationFrame(() => this.loop());
  }

  restart() {
    if (this.animId) cancelAnimationFrame(this.animId);
    this.attachListeners();
    this.start();
  }

  destroy() {
    this.running = false;
    if (this.animId) cancelAnimationFrame(this.animId);
    this.detachListeners();
  }
}
