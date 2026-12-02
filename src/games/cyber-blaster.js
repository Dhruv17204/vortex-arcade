// Cyber Blaster - Retro Modern Arcade Space Shooter
export class CyberBlaster {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;

    this.running = false;
    this.animId = null;
    this.listenersAttached = false;

    this.ship = {
      x: 480,
      y: 440,
      w: 36,
      h: 42,
      vx: 0,
      vy: 0,
      speed: 7,
      shield: 100,
      weaponLevel: 1
    };

    this.keys = {};
    this.mouse = { x: 480, y: 440, active: false };

    this.bullets = [];
    this.enemies = [];
    this.particles = [];
    this.stars = [];
    this.powerups = [];

    this.score = 0;
    this.wave = 1;
    this.fireTimer = 0;
    this.spawnTimer = 0;
    this.shake = 0;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleMouseMove = this.handleMouseMove.bind(this);
  }

  getControls() {
    return 'MOUSE or WASD/ARROWS to Move | Auto-firing Twin Plasma Lasers';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.resize();
    this.initStars();
    this.attachListeners();
  }

  attachListeners() {
    if (this.listenersAttached) return;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    if (this.canvas) {
      this.canvas.addEventListener('mousemove', this.handleMouseMove);
    }
    this.listenersAttached = true;
  }

  detachListeners() {
    if (!this.listenersAttached) return;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    if (this.canvas) {
      this.canvas.removeEventListener('mousemove', this.handleMouseMove);
    }
    this.listenersAttached = false;
  }

  resize() {
    if (!this.canvas) return;
    this.canvas.width = 960;
    this.canvas.height = 540;
  }

  initStars() {
    this.stars = [];
    for (let i = 0; i < 90; i++) {
      this.stars.push({
        x: Math.random() * this.canvas.width,
        y: Math.random() * this.canvas.height,
        size: Math.random() * 2 + 1,
        speed: Math.random() * 3 + 1,
        color: ['#38bdf8', '#818cf8', '#ffffff', '#c084fc'][Math.floor(Math.random() * 4)]
      });
    }
  }

  handleKeyDown(e) {
    this.keys[e.code] = true;
    this.mouse.active = false;
  }

  handleKeyUp(e) {
    this.keys[e.code] = false;
  }

  handleMouseMove(e) {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    this.mouse.x = (e.clientX - rect.left) * scaleX;
    this.mouse.y = (e.clientY - rect.top) * scaleY;
    this.mouse.active = true;
  }

  start() {
    if (this.animId) cancelAnimationFrame(this.animId);
    this.attachListeners();

    this.running = true;
    this.score = 0;
    this.wave = 1;
    this.ship.x = this.canvas.width / 2;
    this.ship.y = this.canvas.height - 80;
    this.ship.shield = 100;
    this.ship.weaponLevel = 1;

    this.bullets = [];
    this.enemies = [];
    this.particles = [];
    this.powerups = [];
    this.keys = {};
    this.fireTimer = 0;
    this.spawnTimer = 40;
    this.shake = 0;

    if (this.onScore) this.onScore(0);
    this.loop();
  }

  spawnEnemy() {
    const types = ['drone', 'fighter', 'asteroid'];
    const type = types[Math.floor(Math.random() * types.length)];
    const x = Math.random() * (this.canvas.width - 120) + 60;

    if (type === 'drone') {
      this.enemies.push({
        type: 'drone',
        x,
        y: -40,
        w: 32,
        h: 28,
        hp: 1,
        vy: Math.random() * 2 + 2.5,
        vx: (Math.random() - 0.5) * 2,
        color: '#f43f5e',
        scoreVal: 50
      });
    } else if (type === 'fighter') {
      this.enemies.push({
        type: 'fighter',
        x,
        y: -50,
        w: 42,
        h: 36,
        hp: 3,
        vy: Math.random() * 1.5 + 1.8,
        vx: Math.sin(Date.now() / 300) * 2,
        color: '#a855f7',
        scoreVal: 120
      });
    } else {
      this.enemies.push({
        type: 'asteroid',
        x,
        y: -60,
        w: 48,
        h: 48,
        hp: 4,
        vy: Math.random() * 1.2 + 1.2,
        vx: (Math.random() - 0.5) * 1.5,
        rotation: 0,
        rotSpeed: (Math.random() - 0.5) * 0.05,
        color: '#94a3b8',
        scoreVal: 150
      });
    }
  }

  triggerExplosion(x, y, color = '#f43f5e') {
    this.shake = 12;
    if (this.sound) this.sound.explosion();

    for (let i = 0; i < 24; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 7 + 2;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * 4 + 2,
        color,
        life: 1
      });
    }
  }

  update() {
    if (!this.running) return;

    this.stars.forEach(s => {
      s.y += s.speed;
      if (s.y > this.canvas.height) {
        s.y = 0;
        s.x = Math.random() * this.canvas.width;
      }
    });

    if (this.mouse.active) {
      this.ship.x += (this.mouse.x - this.ship.x) * 0.15;
      this.ship.y += (this.mouse.y - this.ship.y) * 0.15;
    } else {
      if (this.keys['ArrowLeft'] || this.keys['KeyA']) this.ship.x -= this.ship.speed;
      if (this.keys['ArrowRight'] || this.keys['KeyD']) this.ship.x += this.ship.speed;
      if (this.keys['ArrowUp'] || this.keys['KeyW']) this.ship.y -= this.ship.speed;
      if (this.keys['ArrowDown'] || this.keys['KeyS']) this.ship.y += this.ship.speed;
    }

    this.ship.x = Math.max(30, Math.min(this.canvas.width - 30, this.ship.x));
    this.ship.y = Math.max(50, Math.min(this.canvas.height - 40, this.ship.y));

    this.fireTimer++;
    if (this.fireTimer >= 10) {
      this.fireTimer = 0;
      if (this.sound) this.sound.laser();

      if (this.ship.weaponLevel === 1) {
        this.bullets.push({ x: this.ship.x - 12, y: this.ship.y - 15, vy: -12, color: '#00f2fe' });
        this.bullets.push({ x: this.ship.x + 12, y: this.ship.y - 15, vy: -12, color: '#00f2fe' });
      } else {
        this.bullets.push({ x: this.ship.x, y: this.ship.y - 20, vy: -13, vx: 0, color: '#fbbf24' });
        this.bullets.push({ x: this.ship.x - 14, y: this.ship.y - 15, vy: -12, vx: -2, color: '#00f2fe' });
        this.bullets.push({ x: this.ship.x + 14, y: this.ship.y - 15, vy: -12, vx: 2, color: '#00f2fe' });
      }
    }

    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.y += b.vy;
      if (b.vx) b.x += b.vx;
      if (b.y < -20) {
        this.bullets.splice(i, 1);
      }
    }

    this.spawnTimer--;
    if (this.spawnTimer <= 0) {
      this.spawnEnemy();
      this.spawnTimer = Math.max(25, 60 - this.wave * 3);
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const en = this.enemies[i];
      en.y += en.vy;
      en.x += en.vx;

      if (en.type === 'asteroid') {
        en.rotation += en.rotSpeed;
      }

      const distShip = Math.hypot(en.x - this.ship.x, en.y - this.ship.y);
      if (distShip < (en.w / 2 + this.ship.w / 2)) {
        this.triggerExplosion(en.x, en.y, en.color);
        this.enemies.splice(i, 1);
        this.ship.shield -= 35;
        if (this.ship.shield <= 0) {
          this.running = false;
          this.triggerExplosion(this.ship.x, this.ship.y, '#00f2fe');
          setTimeout(() => {
            if (this.onGameOver) this.onGameOver(this.score);
          }, 600);
          return;
        }
        continue;
      }

      for (let j = this.bullets.length - 1; j >= 0; j--) {
        const b = this.bullets[j];
        if (
          b.x > en.x - en.w / 2 &&
          b.x < en.x + en.w / 2 &&
          b.y > en.y - en.h / 2 &&
          b.y < en.y + en.h / 2
        ) {
          this.bullets.splice(j, 1);
          en.hp--;

          if (en.hp <= 0) {
            this.triggerExplosion(en.x, en.y, en.color);
            this.score += en.scoreVal;
            if (this.onScore) this.onScore(this.score);

            if (Math.random() < 0.15) {
              this.powerups.push({
                x: en.x,
                y: en.y,
                vy: 2,
                type: Math.random() < 0.5 ? 'weapon' : 'shield'
              });
            }

            this.enemies.splice(i, 1);
            break;
          }
        }
      }

      if (en.y > this.canvas.height + 60) {
        this.enemies.splice(i, 1);
      }
    }

    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const p = this.powerups[i];
      p.y += p.vy;
      const d = Math.hypot(p.x - this.ship.x, p.y - this.ship.y);
      if (d < 35) {
        if (this.sound) this.sound.score();
        if (p.type === 'weapon') {
          this.ship.weaponLevel = 2;
        } else {
          this.ship.shield = Math.min(100, this.ship.shield + 40);
        }
        this.powerups.splice(i, 1);
        continue;
      }
      if (p.y > this.canvas.height + 30) {
        this.powerups.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.035;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    if (this.shake > 0) this.shake *= 0.85;
  }

  draw() {
    const { ctx, canvas } = this;
    ctx.save();

    if (this.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    ctx.fillStyle = '#05070d';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    this.stars.forEach(s => {
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x, s.y, s.size, s.size);
    });

    this.bullets.forEach(b => {
      ctx.save();
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 10;
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x - 2, b.y, 4, 16);
      ctx.restore();
    });

    this.powerups.forEach(p => {
      ctx.save();
      ctx.shadowColor = p.type === 'weapon' ? '#fbbf24' : '#10b981';
      ctx.shadowBlur = 12;
      ctx.fillStyle = p.type === 'weapon' ? '#fbbf24' : '#10b981';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#000';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.type === 'weapon' ? 'W' : 'S', p.x, p.y);
      ctx.restore();
    });

    this.enemies.forEach(en => {
      ctx.save();
      ctx.translate(en.x, en.y);
      ctx.shadowColor = en.color;
      ctx.shadowBlur = 12;

      if (en.type === 'drone') {
        ctx.fillStyle = en.color;
        ctx.beginPath();
        ctx.moveTo(0, en.h / 2);
        ctx.lineTo(-en.w / 2, -en.h / 2);
        ctx.lineTo(en.w / 2, -en.h / 2);
        ctx.closePath();
        ctx.fill();
      } else if (en.type === 'fighter') {
        ctx.fillStyle = en.color;
        ctx.beginPath();
        ctx.moveTo(0, en.h / 2);
        ctx.lineTo(-en.w / 2, 0);
        ctx.lineTo(-en.w / 4, -en.h / 2);
        ctx.lineTo(en.w / 4, -en.h / 2);
        ctx.lineTo(en.w / 2, 0);
        ctx.closePath();
        ctx.fill();
      } else if (en.type === 'asteroid') {
        ctx.rotate(en.rotation);
        ctx.fillStyle = en.color;
        ctx.beginPath();
        ctx.arc(0, 0, en.w / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    });

    if (this.running) {
      ctx.save();
      ctx.translate(this.ship.x, this.ship.y);

      ctx.fillStyle = '#00f2fe';
      ctx.shadowColor = '#00f2fe';
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.moveTo(-8, 20);
      ctx.lineTo(0, 32 + Math.random() * 8);
      ctx.lineTo(8, 20);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(18, 18);
      ctx.lineTo(8, 14);
      ctx.lineTo(-8, 14);
      ctx.lineTo(-18, 18);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#00f2fe';
      ctx.fillRect(-18, 10, 6, 8);
      ctx.fillRect(12, 10, 6, 8);

      if (this.ship.shield < 100) {
        ctx.strokeStyle = `rgba(0, 242, 254, ${this.ship.shield / 100})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 32, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }

    this.particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(20, 20, 120, 10);
    ctx.fillStyle = this.ship.shield > 40 ? '#10b981' : '#f43f5e';
    ctx.fillRect(20, 20, (this.ship.shield / 100) * 120, 10);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.strokeRect(20, 20, 120, 10);

    ctx.restore();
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
