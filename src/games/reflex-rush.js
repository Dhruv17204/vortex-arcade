// Reflex Rush - High-Velocity Cognitive Reaction Arena
export class ReflexRush {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;

    this.running = false;
    this.animId = null;
    this.listenersAttached = false;

    this.sectors = [
      { id: 0, key: 'KeyW', keyName: 'W / UP', angle: -Math.PI / 2, color: '#00f2fe', label: 'CYAN' },
      { id: 1, key: 'KeyD', keyName: 'D / RIGHT', angle: 0, color: '#10b981', label: 'EMERALD' },
      { id: 2, key: 'KeyS', keyName: 'S / DOWN', angle: Math.PI / 2, color: '#f59e0b', label: 'AMBER' },
      { id: 3, key: 'KeyA', keyName: 'A / LEFT', angle: Math.PI, color: '#f43f5e', label: 'ROSE' }
    ];

    this.currentTarget = null;
    this.targetTimer = 0;
    this.targetDuration = 60;
    this.score = 0;
    this.combo = 1;
    this.streak = 0;
    this.particles = [];
    this.flashAlpha = 0;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
  }

  getControls() {
    return 'W, A, S, D / ARROW KEYS or CLICK glowing sectors before timer expires';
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
  }

  start() {
    if (this.animId) cancelAnimationFrame(this.animId);
    this.attachListeners();

    this.running = true;
    this.score = 0;
    this.combo = 1;
    this.streak = 0;
    this.targetDuration = 65;
    this.particles = [];

    this.nextTarget();
    if (this.onScore) this.onScore(0);
    this.loop();
  }

  nextTarget() {
    let next;
    do {
      next = Math.floor(Math.random() * 4);
    } while (this.currentTarget && next === this.currentTarget.id);

    this.currentTarget = this.sectors[next];
    this.targetTimer = this.targetDuration;
    if (this.sound) this.sound.hover();
  }

  handleKeyDown(e) {
    if (!this.running || !this.currentTarget) return;

    let hitSector = -1;
    if (e.code === 'KeyW' || e.code === 'ArrowUp') hitSector = 0;
    else if (e.code === 'KeyD' || e.code === 'ArrowRight') hitSector = 1;
    else if (e.code === 'KeyS' || e.code === 'ArrowDown') hitSector = 2;
    else if (e.code === 'KeyA' || e.code === 'ArrowLeft') hitSector = 3;

    if (hitSector !== -1) {
      e.preventDefault();
      this.evaluateHit(hitSector);
    }
  }

  handlePointerDown(e) {
    if (!this.running || !this.currentTarget) return;
    const rect = this.canvas.getBoundingClientRect();
    const cx = this.canvas.width / 2;
    const cy = this.canvas.height / 2;
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX - cx;
    const y = (e.clientY - rect.top) * scaleY - cy;

    const angle = Math.atan2(y, x);
    let sector = -1;
    if (angle > -Math.PI * 0.75 && angle <= -Math.PI * 0.25) sector = 0;
    else if (angle > -Math.PI * 0.25 && angle <= Math.PI * 0.25) sector = 1;
    else if (angle > Math.PI * 0.25 && angle <= Math.PI * 0.75) sector = 2;
    else sector = 3;

    this.evaluateHit(sector);
  }

  evaluateHit(sectorId) {
    if (sectorId === this.currentTarget.id) {
      this.streak++;
      if (this.streak % 4 === 0) {
        this.combo = Math.min(5, this.combo + 1);
      }
      const points = 50 * this.combo;
      this.score += points;
      if (this.onScore) this.onScore(this.score);
      if (this.sound) this.sound.score();

      const cx = this.canvas.width / 2;
      const cy = this.canvas.height / 2;
      const targetAngle = this.currentTarget.angle;
      const targetX = cx + Math.cos(targetAngle) * 140;
      const targetY = cy + Math.sin(targetAngle) * 140;

      for (let p = 0; p < 20; p++) {
        const a = Math.random() * Math.PI * 2;
        const spd = Math.random() * 8 + 3;
        this.particles.push({
          x: targetX,
          y: targetY,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          color: this.currentTarget.color,
          life: 1
        });
      }

      this.targetDuration = Math.max(22, 65 - Math.floor(this.streak * 1.2));
      this.nextTarget();
    } else {
      this.fail();
    }
  }

  fail() {
    this.running = false;
    if (this.sound) this.sound.gameOver();
    this.flashAlpha = 0.5;

    setTimeout(() => {
      if (this.onGameOver) this.onGameOver(this.score);
    }, 500);
  }

  update() {
    if (!this.running) return;

    this.targetTimer--;
    if (this.targetTimer <= 0) {
      this.fail();
      return;
    }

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

    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    ctx.fillStyle = '#06070e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    this.sectors.forEach(s => {
      const isTarget = this.currentTarget && this.currentTarget.id === s.id;
      const sx = cx + Math.cos(s.angle) * 140;
      const sy = cy + Math.sin(s.angle) * 140;

      ctx.save();
      ctx.shadowColor = s.color;
      ctx.shadowBlur = isTarget ? 30 : 8;

      ctx.fillStyle = isTarget ? s.color : 'rgba(15, 20, 34, 0.85)';
      ctx.strokeStyle = s.color;
      ctx.lineWidth = isTarget ? 4 : 2;

      ctx.beginPath();
      ctx.arc(sx, sy, isTarget ? 65 : 50, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isTarget ? '#07090e' : '#fff';
      ctx.font = `bold ${isTarget ? 18 : 15}px 'Space Grotesk', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.keyName, sx, sy);

      ctx.restore();
    });

    if (this.running && this.currentTarget) {
      const timerRatio = Math.max(0, this.targetTimer / this.targetDuration);

      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(cx, cy, 60, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = this.currentTarget.color;
      ctx.shadowColor = this.currentTarget.color;
      ctx.shadowBlur = 15;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(cx, cy, 60, -Math.PI / 2, -Math.PI / 2 + timerRatio * Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#fff';
      ctx.font = "bold 24px 'Space Grotesk', sans-serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`x${this.combo}`, cx, cy - 8);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(`COMBO`, cx, cy + 14);

      ctx.restore();
    }

    this.particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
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
