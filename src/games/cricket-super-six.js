// Cricket Super Six - Stadium Floodlight Batting Simulator with 30 Levels
export class CricketSuperSix {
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
    this.ballsLeft = 6;
    this.sixesHit = 0;

    // Pitch & Ball Mechanics
    this.ball = {
      x: 480,
      y: 180,
      z: 0, // 0 = at bowler hand, 1 = at batsman crease
      vx: 0,
      vy: 0,
      radius: 12,
      state: 'ready', // 'ready', 'bowled', 'hit', 'miss'
      hitDistance: 0
    };

    // Batsman & Timing
    this.batter = {
      x: 480,
      y: 440,
      swingState: 'ready', // 'ready', 'swing', 'followThrough'
      shotAngle: 0
    };

    this.timingSweetSpot = 0.85; // When z is 0.85 to 0.95
    this.shotResultText = '';

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleClick = this.handleClick.bind(this);
  }

  getControls() {
    return 'Space / Click: Time Bat Swing | A / D / Arrows: Directional Shot Placement';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.attachListeners();
    this.resetDelivery();
  }

  setLevel(levelNum, profile) {
    this.currentLevel = levelNum;
    this.ballsLeft = 6;
    this.sixesHit = 0;
    this.resetDelivery();
  }

  resetDelivery() {
    this.ball.x = 480 + (Math.random() - 0.5) * 30;
    this.ball.y = 180;
    this.ball.z = 0;
    this.ball.radius = 10;
    this.ball.state = 'ready';
    this.ball.hitDistance = 0;
    this.batter.swingState = 'ready';
    this.shotResultText = '';

    // Auto-bowl after 1 second
    setTimeout(() => {
      if (this.running && this.ball.state === 'ready') {
        this.bowlBall();
      }
    }, 1000);
  }

  bowlBall() {
    this.ball.state = 'bowled';
    if (this.sound) this.sound.bounce();
  }

  attachListeners() {
    if (this.listenersAttached) return;
    window.addEventListener('keydown', this.handleKeyDown);
    if (this.canvas) {
      this.canvas.addEventListener('click', this.handleClick);
    }
    this.listenersAttached = true;
  }

  detachListeners() {
    if (!this.listenersAttached) return;
    window.removeEventListener('keydown', this.handleKeyDown);
    if (this.canvas) {
      this.canvas.removeEventListener('click', this.handleClick);
    }
    this.listenersAttached = false;
  }

  handleKeyDown(e) {
    if (e.code === 'Space') {
      e.preventDefault();
      this.swingBat();
    }
  }

  handleClick() {
    this.swingBat();
  }

  swingBat() {
    if (!this.running || this.batter.swingState !== 'ready') return;

    this.batter.swingState = 'swing';

    if (this.ball.state === 'bowled') {
      // Check timing accuracy
      const diff = Math.abs(this.ball.z - this.timingSweetSpot);

      if (diff < 0.08) {
        // MAXIMUM SIX! Perfect Sweet Spot
        this.ball.state = 'hit';
        this.sixesHit++;
        const dist = 95 + Math.floor(Math.random() * 35);
        this.ball.hitDistance = dist;
        this.score += 600 + dist;
        this.shotResultText = `🚀 MAXIMUM SIX! ${dist}M!`;
        if (this.sound) this.sound.batHit();
        if (this.onScore) this.onScore(this.score);
      } else if (diff < 0.16) {
        // FOUR!
        this.ball.state = 'hit';
        this.score += 400;
        this.shotResultText = '⚡ FOUR! CRACKING SHOT!';
        if (this.sound) this.sound.batHit();
        if (this.onScore) this.onScore(this.score);
      } else {
        // Miss / Wicket
        this.ball.state = 'miss';
        this.shotResultText = 'MISS! BEATEN OUTSIDE OFF!';
        if (this.sound) this.sound.impact();
      }

      this.ballsLeft--;

      setTimeout(() => {
        if (this.ballsLeft <= 0) {
          this.running = false;
          if (this.onGameOver) this.onGameOver(this.score);
        } else {
          this.resetDelivery();
        }
      }, 1800);
    }
  }

  start() {
    this.running = true;
    this.loop();
  }

  restart() {
    this.score = 0;
    this.ballsLeft = 6;
    this.sixesHit = 0;
    this.resetDelivery();
    this.attachListeners();
    this.running = true;
  }

  update() {
    if (!this.running) return;

    if (this.ball.state === 'bowled') {
      const bowlSpeed = 0.02 + this.currentLevel * 0.0012;
      this.ball.z += bowlSpeed;
      this.ball.y = 180 + this.ball.z * 260;
      this.ball.radius = 10 + this.ball.z * 10;

      // Missed completely without swinging
      if (this.ball.z >= 1.05) {
        this.ball.state = 'miss';
        this.shotResultText = 'BOWLED! KNOCKED THE STUMPS!';
        this.ballsLeft--;
        if (this.sound) this.sound.impact();

        setTimeout(() => {
          if (this.ballsLeft <= 0) {
            this.running = false;
            if (this.onGameOver) this.onGameOver(this.score);
          } else {
            this.resetDelivery();
          }
        }, 1800);
      }
    } else if (this.ball.state === 'hit') {
      // Ball sailing into grandstands
      this.ball.y -= 12;
      this.ball.radius = Math.max(6, this.ball.radius - 0.25);
    }
  }

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    // Night Cricket Stadium Sky & Floodlights
    ctx.fillStyle = '#060a12';
    ctx.fillRect(0, 0, w, h);

    // Stadium Grandstands
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 40, w, 110);

    // Floodlight Halos
    [180, 780].forEach(fx => {
      const fgrad = ctx.createRadialGradient(fx, 60, 10, fx, 60, 140);
      fgrad.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
      fgrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = fgrad;
      ctx.beginPath();
      ctx.arc(fx, 60, 140, 0, Math.PI * 2);
      ctx.fill();
    });

    // Lush Green Outfield
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(0, 150, w, h - 150);

    // Clay Cricket Pitch (Perspective)
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.moveTo(430, 180);
    ctx.lineTo(530, 180);
    ctx.lineTo(580, 500);
    ctx.lineTo(380, 500);
    ctx.closePath();
    ctx.fill();

    // Popping Crease White Lines
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(400, 440); ctx.lineTo(560, 440);
    ctx.stroke();

    // Wooden Stumps at Crease
    ctx.fillStyle = '#fbbf24';
    [-10, 0, 10].forEach(sx => {
      ctx.fillRect(480 + sx, 420, 4, 25);
    });

    // Timing Ring indicator around crease
    if (this.ball.state === 'bowled') {
      ctx.strokeStyle = 'rgba(214, 168, 95, 0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(480, 440, 60, 20, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Cricket Ball (Red Leather Duke/Kookaburra)
    if (this.ball.state !== 'ready') {
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(this.ball.x, this.ball.y, this.ball.radius, 0, Math.PI * 2);
      ctx.fill();

      // White stitched seam
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(this.ball.x, this.ball.y, this.ball.radius, -0.4, 0.4);
      ctx.stroke();
    }

    // Result Text
    if (this.shotResultText) {
      ctx.fillStyle = this.shotResultText.includes('SIX') ? '#d6a85f' : '#ffffff';
      ctx.font = '900 36px "Syne", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(this.shotResultText, w / 2, 280);
      ctx.textAlign = 'left';
    }

    // HUD (Over & Ball count, Score, Sixes)
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "Syne", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel} / 30: SUPER OVER`, 24, 45);

    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.fillStyle = '#78b8ff';
    ctx.fillText(`BALLS LEFT: ${this.ballsLeft} / 6`, 24, 75);

    ctx.fillStyle = '#d6a85f';
    ctx.fillText(`SIXES HIT: ${this.sixesHit} 🚀`, 24, 105);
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
