// Neon Hoops - Realistic Physics Basketball with Hardwood Court & Animated Net
export class NeonHoops {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;

    this.running = false;
    this.animId = null;
    this.listenersAttached = false;

    this.groundY = 460;
    this.keys = {};

    this.player = {
      x: 220,
      y: 360,
      vx: 0,
      vy: 0,
      w: 42,
      h: 88,
      isGrounded: true,
      hasBall: true,
      charge: 0,
      isCharging: false,
      shootAnim: 0
    };

    this.defender = {
      x: 580,
      y: 360,
      vx: 0,
      vy: 0,
      w: 42,
      h: 88,
      isGrounded: true,
      aiTimer: 0
    };

    this.ball = {
      x: 240,
      y: 380,
      vx: 0,
      vy: 0,
      radius: 14,
      rotation: 0,
      inAir: false,
      flame: false
    };

    this.hoop = {
      x: 770,
      y: 210,
      rimRadius: 30,
      backboardX: 805,
      backboardTop: 150,
      backboardBottom: 280,
      netRipple: 0
    };

    this.timeLeft = 45;
    this.timerTick = 60;
    this.score = 0;
    this.streak = 0;
    this.particles = [];

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
  }

  getControls() {
    return 'A & D to Dribble | W to Jump | HOLD & RELEASE SPACEBAR to Shoot Parabolic Jump Shots';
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
    window.addEventListener('keyup', this.handleKeyUp);
    this.listenersAttached = true;
  }

  detachListeners() {
    if (!this.listenersAttached) return;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.listenersAttached = false;
  }

  resize() {
    if (!this.canvas) return;
    this.canvas.width = 960;
    this.canvas.height = 540;
    this.groundY = 460;
  }

  handleKeyDown(e) {
    if (!this.running) return;
    this.keys[e.code] = true;

    if (e.code === 'Space' && this.player.hasBall) {
      e.preventDefault();
      this.player.isCharging = true;
    }
  }

  handleKeyUp(e) {
    this.keys[e.code] = false;

    if (e.code === 'Space' && this.player.isCharging) {
      e.preventDefault();
      this.shootBall();
    }
  }

  shootBall() {
    this.player.isCharging = false;
    this.player.hasBall = false;
    this.player.shootAnim = 16;
    this.ball.inAir = true;

    if (this.sound) this.sound.jump();

    const power = 10.5 + (this.player.charge / 100) * 12.5;
    const angle = -Math.PI / 3;

    this.ball.x = this.player.x + 24;
    this.ball.y = this.player.y - 15;
    this.ball.vx = Math.cos(angle) * power * 1.35;
    this.ball.vy = Math.sin(angle) * power;
    this.player.charge = 0;
  }

  start() {
    if (this.animId) cancelAnimationFrame(this.animId);
    this.attachListeners();

    this.running = true;
    this.score = 0;
    this.streak = 0;
    this.timeLeft = 45;
    this.timerTick = 60;

    this.player.x = 220;
    this.player.y = this.groundY - this.player.h;
    this.player.hasBall = true;
    this.player.charge = 0;
    this.player.isCharging = false;
    this.player.shootAnim = 0;

    this.defender.x = 580;
    this.defender.y = this.groundY - this.defender.h;

    this.ball.inAir = false;
    this.ball.flame = false;
    this.particles = [];
    this.keys = {};

    if (this.onScore) this.onScore(0);
    this.loop();
  }

  update() {
    if (!this.running) return;

    if (this.hoop.netRipple > 0) this.hoop.netRipple -= 0.05;

    // Shot Clock
    this.timerTick--;
    if (this.timerTick <= 0) {
      this.timerTick = 60;
      this.timeLeft--;
      if (this.timeLeft <= 0) {
        this.running = false;
        if (this.sound) this.sound.gameOver();
        setTimeout(() => {
          if (this.onGameOver) this.onGameOver(this.score);
        }, 500);
        return;
      }
    }

    // Charge Shot
    if (this.player.isCharging) {
      this.player.charge = Math.min(100, this.player.charge + 3.8);
    }
    if (this.player.shootAnim > 0) this.player.shootAnim--;

    // Movement
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) this.player.vx = -4.8;
    else if (this.keys['KeyD'] || this.keys['ArrowRight']) this.player.vx = 4.8;
    else this.player.vx *= 0.65;

    if ((this.keys['KeyW'] || this.keys['ArrowUp']) && this.player.isGrounded) {
      this.player.vy = -13.0;
      this.player.isGrounded = false;
      if (this.sound) this.sound.bounce();
    }

    // Gravity
    this.player.vy += 0.72;
    this.player.x += this.player.vx;
    this.player.y += this.player.vy;

    if (this.player.y >= this.groundY - this.player.h) {
      this.player.y = this.groundY - this.player.h;
      this.player.vy = 0;
      this.player.isGrounded = true;
    }

    this.player.x = Math.max(50, Math.min(680, this.player.x));

    // Defender AI
    this.defender.aiTimer--;
    if (this.defender.aiTimer <= 0) {
      this.defender.aiTimer = 32;
      if (this.ball.inAir && this.ball.x > 480) {
        if (this.defender.isGrounded && Math.random() < 0.65) {
          this.defender.vy = -12;
          this.defender.isGrounded = false;
        }
      }
    }

    this.defender.x += (Math.max(480, Math.min(700, this.player.x + 130)) - this.defender.x) * 0.055;
    this.defender.vy += 0.72;
    this.defender.y += this.defender.vy;

    if (this.defender.y >= this.groundY - this.defender.h) {
      this.defender.y = this.groundY - this.defender.h;
      this.defender.vy = 0;
      this.defender.isGrounded = true;
    }

    // Ball Physics
    if (this.player.hasBall) {
      this.ball.x = this.player.x + 26;
      this.ball.y = this.player.y + (this.player.isCharging ? 12 : 38);
      this.ball.rotation = 0;
    } else if (this.ball.inAir) {
      this.ball.vy += 0.49;
      this.ball.x += this.ball.vx;
      this.ball.y += this.ball.vy;
      this.ball.rotation += this.ball.vx * 0.08; // Real rotation in flight!

      // Flame Trail on Streaks
      if (this.streak >= 2) {
        for (let i = 0; i < 2; i++) {
          this.particles.push({
            x: this.ball.x + (Math.random() - 0.5) * 6,
            y: this.ball.y + (Math.random() - 0.5) * 6,
            vx: -this.ball.vx * 0.2 + (Math.random() - 0.5) * 2,
            vy: -this.ball.vy * 0.2 + (Math.random() - 0.5) * 2,
            color: ['#f97316', '#fbbf24', '#ffffff'][Math.floor(Math.random() * 3)],
            life: 0.6
          });
        }
      }

      // Backboard Bounce
      if (
        this.ball.x + this.ball.radius >= this.hoop.backboardX &&
        this.ball.x - this.ball.radius <= this.hoop.backboardX + 14 &&
        this.ball.y >= this.hoop.backboardTop &&
        this.ball.y <= this.hoop.backboardBottom
      ) {
        this.ball.vx *= -0.75;
        this.ball.x = this.hoop.backboardX - this.ball.radius;
        if (this.sound) this.sound.bounce();
      }

      // Rim Swish
      const rimCenterX = this.hoop.x;
      const rimCenterY = this.hoop.y;
      if (
        this.ball.vy > 0 &&
        Math.abs(this.ball.x - rimCenterX) < this.hoop.rimRadius - 2 &&
        Math.abs(this.ball.y - rimCenterY) < 16
      ) {
        this.streak++;
        this.hoop.netRipple = 1.0; // Animate net ripple!
        const points = (this.streak >= 2 ? 3 : 2) * 100;
        this.score += points;
        if (this.sound) this.sound.score();
        if (this.onScore) this.onScore(this.score);

        // Confetti / Swish Stars
        for (let p = 0; p < 25; p++) {
          const a = Math.random() * Math.PI * 2;
          const s = Math.random() * 7 + 2;
          this.particles.push({
            x: rimCenterX,
            y: rimCenterY,
            vx: Math.cos(a) * s,
            vy: Math.sin(a) * s,
            color: '#00f2fe',
            life: 0.8
          });
        }
      }

      // Floor Rebound
      if (this.ball.y >= this.groundY - this.ball.radius) {
        this.ball.y = this.groundY - this.ball.radius;
        this.ball.vy *= -0.62;
        this.ball.vx *= 0.82;
        if (this.sound) this.sound.bounce();

        if (Math.abs(this.ball.vy) < 2.2) {
          this.ball.inAir = false;
          this.player.hasBall = true;
          this.player.x = 220;
        }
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

  // Realistic Hardwood Court Renderer
  drawCourt() {
    const { ctx, canvas } = this;

    // Polished Oak Wood Floor
    const courtGrad = ctx.createLinearGradient(0, this.groundY, 0, canvas.height);
    courtGrad.addColorStop(0, '#c28847');
    courtGrad.addColorStop(0.5, '#ad7539');
    courtGrad.addColorStop(1, '#8c5925');
    ctx.fillStyle = courtGrad;
    ctx.fillRect(0, this.groundY, canvas.width, canvas.height - this.groundY);

    // Parquet Hardwood Plank Lines
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.15)';
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 35) {
      ctx.beginPath();
      ctx.moveTo(x, this.groundY);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = this.groundY; y < canvas.height; y += 18) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // White Baseline & 3-Point Boundary
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, this.groundY);
    ctx.lineTo(canvas.width, this.groundY);
    ctx.stroke();

    // Key / Paint Arena
    ctx.fillStyle = 'rgba(14, 165, 233, 0.2)';
    ctx.fillRect(600, this.groundY, 260, canvas.height - this.groundY);
    ctx.strokeRect(600, this.groundY, 260, canvas.height - this.groundY);

    // 3-Point Line Arc
    ctx.beginPath();
    ctx.arc(800, this.groundY, 320, Math.PI * 0.95, Math.PI * 1.5);
    ctx.stroke();
  }

  // Realistic Basketball Player Sprite with Jersey, Sneakers & Animation
  drawPlayer(p, jerseyColor, num, isShooting) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(p.x + p.w / 2, p.y + p.h / 2);

    // Floor Reflection on Polished Court
    ctx.save();
    ctx.translate(0, p.h / 2);
    ctx.scale(1, -0.25);
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = jerseyColor;
    ctx.fillRect(-p.w / 2, 0, p.w, p.h);
    ctx.restore();

    // Drop Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(0, p.h / 2 - 2, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // 1. Legs & White Sneakers
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-12, 14, 8, 26);
    ctx.fillRect(4, 14, 8, 26);

    // Basketball Sneakers
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-14, 34, 12, 10, 3);
    ctx.roundRect(2, 34, 12, 10, 3);
    ctx.fill();

    // 2. Athletic Basketball Shorts
    ctx.fillStyle = jerseyColor;
    ctx.beginPath();
    ctx.roundRect(-16, 4, 32, 18, 4);
    ctx.fill();

    // 3. Team Jersey
    ctx.fillStyle = jerseyColor;
    ctx.beginPath();
    ctx.roundRect(-14, -24, 28, 30, 4);
    ctx.fill();

    // Jersey Number
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(num, 0, -6);

    // 4. Player Head & Headband
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(0, -32, 13, 0, Math.PI * 2);
    ctx.fill();

    // Neon Headband
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-12, -37, 24, 5);

    // 5. Shooting Arm
    ctx.fillStyle = '#e2e8f0';
    if (isShooting || p.shootAnim > 0) {
      // Extended upwards shooting follow-through!
      ctx.fillRect(8, -35, 8, 26);
    } else {
      ctx.fillRect(8, -18, 8, 22);
    }

    ctx.restore();
  }

  // Realistic Textured Basketball with Curved Seams & Rotation
  drawTexturedBall() {
    const { ctx } = this;
    ctx.save();
    ctx.translate(this.ball.x, this.ball.y);
    ctx.rotate(this.ball.rotation);

    // Leather Ball Sphere
    const ballGrad = ctx.createRadialGradient(-4, -4, 2, 0, 0, this.ball.radius);
    ballGrad.addColorStop(0, '#fb923c');
    ballGrad.addColorStop(0.7, '#ea580c');
    ballGrad.addColorStop(1, '#9a3412');

    ctx.shadowColor = this.streak >= 2 ? '#fbbf24' : '#ea580c';
    ctx.shadowBlur = this.streak >= 2 ? 22 : 10;
    ctx.fillStyle = ballGrad;
    ctx.beginPath();
    ctx.arc(0, 0, this.ball.radius, 0, Math.PI * 2);
    ctx.fill();

    // Realistic Black Rubber Seams
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    // Cross lines
    ctx.moveTo(-this.ball.radius, 0);
    ctx.lineTo(this.ball.radius, 0);
    ctx.moveTo(0, -this.ball.radius);
    ctx.lineTo(0, this.ball.radius);
    // Elliptic curve
    ctx.arc(0, 0, this.ball.radius * 0.7, 0, Math.PI);
    ctx.stroke();

    ctx.restore();
  }

  // Realistic Tempered Glass Backboard & Physics Woven Net
  drawHoopAssembly() {
    const { ctx } = this;

    // 1. Heavy Steel Mounting Stanchion Arm
    ctx.fillStyle = '#334155';
    ctx.fillRect(this.hoop.backboardX + 10, this.hoop.backboardTop + 40, 60, 16);
    ctx.fillRect(this.hoop.backboardX + 70, this.hoop.backboardTop + 40, 18, 300);

    // 2. Transparent Tempered Glass Backboard
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    const bbH = this.hoop.backboardBottom - this.hoop.backboardTop;
    ctx.fillRect(this.hoop.backboardX, this.hoop.backboardTop, 12, bbH);
    ctx.strokeRect(this.hoop.backboardX, this.hoop.backboardTop, 12, bbH);

    // Red Target Rectangle on Glass
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(this.hoop.backboardX - 1, this.hoop.y - 25, 6, 40);

    // 3. Orange Breakaway Steel Rim
    ctx.strokeStyle = '#ea580c';
    ctx.shadowColor = '#ea580c';
    ctx.shadowBlur = 14;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(this.hoop.x - this.hoop.rimRadius, this.hoop.y);
    ctx.lineTo(this.hoop.x + this.hoop.rimRadius, this.hoop.y);
    ctx.stroke();

    // 4. Animated Woven Nylon Net with Wave Ripple Physics
    const netY = this.hoop.y;
    const ripple = this.hoop.netRipple * 16;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();

    // Outer mesh lines
    ctx.moveTo(this.hoop.x - this.hoop.rimRadius, netY);
    ctx.quadraticCurveTo(this.hoop.x - 16, netY + 25 + ripple, this.hoop.x - 10, netY + 45 + ripple);
    ctx.lineTo(this.hoop.x + 10, netY + 45 + ripple);
    ctx.quadraticCurveTo(this.hoop.x + 16, netY + 25 + ripple, this.hoop.x + this.hoop.rimRadius, netY);
    ctx.stroke();

    // Cross mesh strings
    for (let i = 0; i < 4; i++) {
      const my = netY + 10 + i * 8 + (ripple * 0.4);
      ctx.beginPath();
      ctx.moveTo(this.hoop.x - this.hoop.rimRadius + i * 4, my);
      ctx.lineTo(this.hoop.x + this.hoop.rimRadius - i * 4, my);
      ctx.stroke();
    }
  }

  draw() {
    const { ctx, canvas } = this;
    ctx.save();

    // 1. Stadium Night Arena Background
    const skyGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    skyGrad.addColorStop(0, '#04050a');
    skyGrad.addColorStop(0.7, '#0b0e1a');
    skyGrad.addColorStop(1, '#1e142e');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Stadium Crowd Silhouette
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    for (let i = 0; i < canvas.width; i += 24) {
      ctx.beginPath();
      ctx.arc(i, 400 + Math.sin(i * 0.2) * 8, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Hardwood Court
    this.drawCourt();

    // 3. Hoop Assembly
    this.drawHoopAssembly();

    // 4. Draw Players
    this.drawPlayer(this.player, '#00f2fe', '23', this.player.isCharging);
    this.drawPlayer(this.defender, '#f43f5e', '09', false);

    // Shot Power Meter
    if (this.player.isCharging) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.fillRect(this.player.x - 10, this.player.y - 45, 60, 10);
      const chargeGrad = ctx.createLinearGradient(this.player.x - 10, 0, this.player.x + 50, 0);
      chargeGrad.addColorStop(0, '#38bdf8');
      chargeGrad.addColorStop(1, '#fbbf24');
      ctx.fillStyle = chargeGrad;
      ctx.fillRect(this.player.x - 10, this.player.y - 45, (this.player.charge / 100) * 60, 10);
    }

    // 5. Draw Textured Basketball
    this.drawTexturedBall();

    // 6. Draw Particles
    this.particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 7. Official NBA/Arcade Scoreboard HUD
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(50, 24, 260, 40);
    ctx.strokeStyle = '#38bdf8';
    ctx.strokeRect(50, 24, 260, 40);

    ctx.fillStyle = '#ffffff';
    ctx.font = "bold 18px 'Space Grotesk', sans-serif";
    ctx.fillText(`SCORE: ${this.score}`, 65, 50);

    // Shot Clock
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(canvas.width - 200, 24, 150, 40);
    ctx.strokeStyle = this.timeLeft <= 10 ? '#ef4444' : '#fbbf24';
    ctx.strokeRect(canvas.width - 200, 24, 150, 40);

    ctx.fillStyle = this.timeLeft <= 10 ? '#ef4444' : '#fbbf24';
    ctx.textAlign = 'right';
    ctx.font = "bold 20px 'Space Grotesk', sans-serif";
    ctx.fillText(`CLOCK: ${this.timeLeft}s`, canvas.width - 65, 52);

    if (this.streak >= 2) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fbbf24';
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 12;
      ctx.fillText(`🔥 ON FIRE x${this.streak}!`, canvas.width / 2, 50);
    }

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
