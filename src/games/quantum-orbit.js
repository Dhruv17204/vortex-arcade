// Quantum Orbit - Gravitational Singularity Runner
export class QuantumOrbit {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;

    this.running = false;
    this.animId = null;
    this.listenersAttached = false;

    this.center = { x: 480, y: 270 };
    this.orbits = [80, 140, 200];
    this.currentOrbitIndex = 1;

    this.playerAngle = 0;
    this.angularSpeed = 0.045;
    this.score = 0;

    this.hazards = [];
    this.fluxOrbs = [];
    this.particles = [];
    this.spawnTimer = 0;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
  }

  getControls() {
    return 'SPACE / W & S / CLICK to Switch Orbits | Avoid red anomalies & absorb blue flux';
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
    this.center = { x: this.canvas.width / 2, y: this.canvas.height / 2 };
  }

  handleKeyDown(e) {
    if (!this.running) return;
    if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') {
      e.preventDefault();
      this.shiftOrbit(-1);
    } else if (e.code === 'KeyS' || e.code === 'ArrowDown') {
      e.preventDefault();
      this.shiftOrbit(1);
    }
  }

  handlePointerDown(e) {
    if (!this.running) return;
    e.preventDefault();
    this.shiftOrbit(-1);
  }

  shiftOrbit(dir) {
    let next = this.currentOrbitIndex + dir;
    if (next < 0) next = this.orbits.length - 1;
    if (next >= this.orbits.length) next = 0;

    if (next !== this.currentOrbitIndex) {
      this.currentOrbitIndex = next;
      if (this.sound) this.sound.jump();

      const r = this.orbits[this.currentOrbitIndex];
      const px = this.center.x + Math.cos(this.playerAngle) * r;
      const py = this.center.y + Math.sin(this.playerAngle) * r;
      for (let i = 0; i < 8; i++) {
        this.particles.push({
          x: px,
          y: py,
          vx: (Math.random() - 0.5) * 5,
          vy: (Math.random() - 0.5) * 5,
          color: '#00f2fe',
          life: 0.8
        });
      }
    }
  }

  start() {
    if (this.animId) cancelAnimationFrame(this.animId);
    this.attachListeners();

    this.running = true;
    this.score = 0;
    this.currentOrbitIndex = 1;
    this.playerAngle = 0;
    this.angularSpeed = 0.045;
    this.hazards = [];
    this.fluxOrbs = [];
    this.particles = [];
    this.spawnTimer = 40;

    if (this.onScore) this.onScore(0);
    this.loop();
  }

  spawnEntities() {
    const orbitIdx = Math.floor(Math.random() * this.orbits.length);
    const spawnAngle = this.playerAngle + Math.PI + (Math.random() - 0.5);

    if (Math.random() < 0.65) {
      this.hazards.push({
        orbitIndex: orbitIdx,
        angle: spawnAngle,
        radius: 14,
        color: '#f43f5e',
        speed: (Math.random() - 0.5) * 0.015
      });
    } else {
      this.fluxOrbs.push({
        orbitIndex: orbitIdx,
        angle: spawnAngle,
        radius: 9,
        color: '#00f2fe'
      });
    }
  }

  update() {
    if (!this.running) return;

    this.playerAngle += this.angularSpeed;
    this.score += 1;
    if (this.score % 15 === 0 && this.onScore) {
      this.onScore(Math.floor(this.score / 5));
    }

    this.angularSpeed += 0.00003;

    this.spawnTimer--;
    if (this.spawnTimer <= 0) {
      this.spawnEntities();
      this.spawnTimer = Math.max(25, 55 - Math.floor(this.score / 150));
    }

    const currentR = this.orbits[this.currentOrbitIndex];
    const px = this.center.x + Math.cos(this.playerAngle) * currentR;
    const py = this.center.y + Math.sin(this.playerAngle) * currentR;

    // Hazards check
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.angle += h.speed;

      const hr = this.orbits[h.orbitIndex];
      const hx = this.center.x + Math.cos(h.angle) * hr;
      const hy = this.center.y + Math.sin(h.angle) * hr;

      const d = Math.hypot(px - hx, py - hy);
      if (d < 22 && h.orbitIndex === this.currentOrbitIndex) {
        this.running = false;
        if (this.sound) this.sound.explosion();
        for (let p = 0; p < 35; p++) {
          const a = Math.random() * Math.PI * 2;
          const s = Math.random() * 8 + 2;
          this.particles.push({
            x: px,
            y: py,
            vx: Math.cos(a) * s,
            vy: Math.sin(a) * s,
            color: '#00f2fe',
            life: 1
          });
        }
        setTimeout(() => {
          if (this.onGameOver) this.onGameOver(Math.floor(this.score / 5));
        }, 500);
        return;
      }
    }

    // Flux collect check
    for (let i = this.fluxOrbs.length - 1; i >= 0; i--) {
      const f = this.fluxOrbs[i];
      const fr = this.orbits[f.orbitIndex];
      const fx = this.center.x + Math.cos(f.angle) * fr;
      const fy = this.center.y + Math.sin(f.angle) * fr;

      const d = Math.hypot(px - fx, py - fy);
      if (d < 24 && f.orbitIndex === this.currentOrbitIndex) {
        if (this.sound) this.sound.score();
        this.score += 150;
        if (this.onScore) this.onScore(Math.floor(this.score / 5));

        for (let p = 0; p < 12; p++) {
          this.particles.push({
            x: fx,
            y: fy,
            vx: (Math.random() - 0.5) * 6,
            vy: (Math.random() - 0.5) * 6,
            color: '#00f2fe',
            life: 0.8
          });
        }
        this.fluxOrbs.splice(i, 1);
      }
    }

    // Update Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.04;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  draw() {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#05070d';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Singularity Core in center
    ctx.save();
    ctx.shadowColor = '#9d4edd';
    ctx.shadowBlur = 35;
    ctx.fillStyle = '#1e1138';
    ctx.beginPath();
    ctx.arc(this.center.x, this.center.y, 40, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(this.center.x, this.center.y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Draw Orbit Rings
    this.orbits.forEach((r, idx) => {
      ctx.save();
      const isActive = idx === this.currentOrbitIndex;
      ctx.strokeStyle = isActive ? 'rgba(0, 242, 254, 0.45)' : 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = isActive ? 2.5 : 1.5;
      if (isActive) {
        ctx.shadowColor = '#00f2fe';
        ctx.shadowBlur = 10;
      }
      ctx.beginPath();
      ctx.arc(this.center.x, this.center.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // Draw Hazards
    this.hazards.forEach(h => {
      const hr = this.orbits[h.orbitIndex];
      const hx = this.center.x + Math.cos(h.angle) * hr;
      const hy = this.center.y + Math.sin(h.angle) * hr;

      ctx.save();
      ctx.shadowColor = h.color;
      ctx.shadowBlur = 14;
      ctx.fillStyle = h.color;
      ctx.beginPath();
      ctx.arc(hx, hy, h.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(hx, hy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Draw Flux Orbs
    this.fluxOrbs.forEach(f => {
      const fr = this.orbits[f.orbitIndex];
      const fx = this.center.x + Math.cos(f.angle) * fr;
      const fy = this.center.y + Math.sin(f.angle) * fr;

      ctx.save();
      ctx.shadowColor = f.color;
      ctx.shadowBlur = 16;
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(fx, fy, f.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Draw Player Ship
    if (this.running) {
      const pr = this.orbits[this.currentOrbitIndex];
      const px = this.center.x + Math.cos(this.playerAngle) * pr;
      const py = this.center.y + Math.sin(this.playerAngle) * pr;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(this.playerAngle + Math.PI / 2);

      ctx.shadowColor = '#00f2fe';
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#00f2fe';
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(10, 10);
      ctx.lineTo(0, 6);
      ctx.lineTo(-10, 10);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Draw Particles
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
