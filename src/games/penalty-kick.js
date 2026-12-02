// Penalty Kick Pro - Realistic 3D Soccer Shootout & Goalkeeper Simulation
import { CharacterRenderer } from '../character-renderer.js';

export class PenaltyKick {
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
    this.attemptsLeft = 5;
    this.goalsScored = 0;

    // Ball state
    this.ball = {
      x: 480,
      y: 450,
      z: 0, // 0 (penalty spot) to 1 (goal line)
      vx: 0,
      vy: 0,
      vz: 0,
      radius: 18,
      rotation: 0,
      state: 'ready' // 'ready', 'in_flight', 'goal', 'saved', 'miss'
    };

    // Goalkeeper state
    this.keeper = {
      x: 480,
      y: 260,
      diveX: 0,
      diveY: 0,
      state: 'ready', // 'ready', 'dive-left', 'dive-right'
      speed: 1.0
    };

    // Aiming state
    this.aimX = 480;
    this.aimY = 220;
    this.aimCurve = 0;
    this.power = 0;
    this.chargingPower = false;
    this.powerDir = 1;

    // Goal posts geometry
    this.goal = {
      left: 280,
      right: 680,
      top: 170,
      bottom: 300
    };

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleMouseDown = this.handleMouseDown.bind(this);
    this.handleMouseUp = this.handleMouseUp.bind(this);
  }

  getControls() {
    return 'Mouse: Aim Target | Hold Left Click / Space: Charge Power | A / D: Apply Curve Swerve';
  }

  init(canvas, sound, onScore, onGameOver) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;

    this.attachListeners();
  }

  setLevel(levelNum, profile) {
    this.currentLevel = levelNum;
    this.keeper.speed = 1.0 + (levelNum - 1) * 0.08;
    this.attemptsLeft = 5;
    this.goalsScored = 0;
  }

  attachListeners() {
    if (this.listenersAttached) return;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    if (this.canvas) {
      this.canvas.addEventListener('mousemove', this.handleMouseMove);
      this.canvas.addEventListener('mousedown', this.handleMouseDown);
      this.canvas.addEventListener('mouseup', this.handleMouseUp);
    }
    this.listenersAttached = true;
  }

  detachListeners() {
    if (!this.listenersAttached) return;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    if (this.canvas) {
      this.canvas.removeEventListener('mousemove', this.handleMouseMove);
      this.canvas.removeEventListener('mousedown', this.handleMouseDown);
      this.canvas.removeEventListener('mouseup', this.handleMouseUp);
    }
    this.listenersAttached = false;
  }

  handleKeyDown(e) {
    if (e.code === 'Space' && this.ball.state === 'ready') {
      e.preventDefault();
      this.chargingPower = true;
    }
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
      this.aimCurve = Math.max(-1.5, this.aimCurve - 0.2);
    }
    if (e.code === 'KeyD' || e.code === 'ArrowRight') {
      this.aimCurve = Math.min(1.5, this.aimCurve + 0.2);
    }
  }

  handleKeyUp(e) {
    if (e.code === 'Space' && this.chargingPower) {
      this.shoot();
    }
  }

  handleMouseMove(e) {
    if (this.ball.state !== 'ready') return;
    const rect = this.canvas.getBoundingClientRect();
    const mouseX = (e.clientX - rect.left) * (this.canvas.width / rect.width);
    const mouseY = (e.clientY - rect.top) * (this.canvas.height / rect.height);

    // Limit target within reasonable goal area
    this.aimX = Math.max(250, Math.min(710, mouseX));
    this.aimY = Math.max(150, Math.min(320, mouseY));
  }

  handleMouseDown(e) {
    if (this.ball.state === 'ready') {
      this.chargingPower = true;
    }
  }

  handleMouseUp(e) {
    if (this.chargingPower) {
      this.shoot();
    }
  }

  shoot() {
    this.chargingPower = false;
    this.ball.state = 'in_flight';
    if (this.sound) this.sound.shoot();

    // Calculate velocities towards aim target
    const targetZ = 1.0;
    const totalFrames = 35 - Math.floor(this.power * 12);
    this.ball.vz = targetZ / totalFrames;
    this.ball.vx = (this.aimX - this.ball.x) / totalFrames;
    this.ball.vy = (this.aimY - this.ball.y) / totalFrames;

    // AI Goalkeeper dive prediction
    setTimeout(() => {
      this.triggerGoalkeeperDive();
    }, 120 / this.keeper.speed);
  }

  triggerGoalkeeperDive() {
    // Goalkeeper predicts shot direction with error based on level
    const accuracy = 0.55 + this.currentLevel * 0.015;
    const predictX = Math.random() < accuracy ? this.aimX : (this.aimX < 480 ? 560 : 400);

    const diffX = predictX - this.keeper.x;
    if (diffX < -30) {
      this.keeper.state = 'dive-left';
      this.keeper.diveX = -70 * this.keeper.speed;
      this.keeper.diveY = (this.aimY - this.keeper.y) * 0.5;
    } else if (diffX > 30) {
      this.keeper.state = 'dive-right';
      this.keeper.diveX = 70 * this.keeper.speed;
      this.keeper.diveY = (this.aimY - this.keeper.y) * 0.5;
    } else {
      this.keeper.state = 'ready';
      this.keeper.diveY = (this.aimY - this.keeper.y) * 0.4;
    }
  }

  start() {
    this.running = true;
    this.resetShot();
    this.loop();
  }

  resetShot() {
    this.ball.x = 480;
    this.ball.y = 450;
    this.ball.z = 0;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    this.ball.radius = 18;
    this.ball.rotation = 0;
    this.ball.state = 'ready';

    this.keeper.x = 480;
    this.keeper.y = 260;
    this.keeper.diveX = 0;
    this.keeper.diveY = 0;
    this.keeper.state = 'ready';

    this.power = 0;
    this.chargingPower = false;
  }

  restart() {
    this.score = 0;
    this.attemptsLeft = 5;
    this.goalsScored = 0;
    this.resetShot();
    this.attachListeners();
    this.running = true;
  }

  update() {
    if (!this.running) return;

    // Power charge
    if (this.chargingPower) {
      this.power += 0.035 * this.powerDir;
      if (this.power >= 1.0) {
        this.power = 1.0;
        this.powerDir = -1;
      } else if (this.power <= 0.2) {
        this.power = 0.2;
        this.powerDir = 1;
      }
    }

    // Ball flight
    if (this.ball.state === 'in_flight') {
      this.ball.z += this.ball.vz;
      this.ball.x += this.ball.vx + this.aimCurve * (1 - this.ball.z) * 1.5;
      this.ball.y += this.ball.vy + 0.3 * (1 - this.ball.z); // Gravity arc
      this.ball.radius = 18 * (1 - this.ball.z * 0.45); // Perspective scaling
      this.ball.rotation += 0.2;

      // Check arrival at goal line (z >= 1.0)
      if (this.ball.z >= 1.0) {
        this.resolveGoalLineResult();
      }
    }
  }

  resolveGoalLineResult() {
    const bx = this.ball.x;
    const by = this.ball.y;

    // Check Goalkeeper save distance
    const kx = this.keeper.x + this.keeper.diveX;
    const ky = this.keeper.y + this.keeper.diveY;
    const distToKeeper = Math.hypot(bx - kx, by - ky);

    if (distToKeeper < 45) {
      // Saved by keeper!
      this.ball.state = 'saved';
      if (this.sound) this.sound.impact();
    } else if (
      bx >= this.goal.left + 15 &&
      bx <= this.goal.right - 15 &&
      by >= this.goal.top + 10 &&
      by <= this.goal.bottom
    ) {
      // GOAL!
      this.ball.state = 'goal';
      if (this.sound) this.sound.levelUp();
      this.goalsScored++;
      this.score += 500 + Math.floor(this.power * 250);
      if (this.onScore) this.onScore(this.score);
    } else {
      // Missed wide or over crossbar
      this.ball.state = 'miss';
      if (this.sound) this.sound.impact();
    }

    this.attemptsLeft--;

    setTimeout(() => {
      if (this.attemptsLeft <= 0) {
        this.running = false;
        if (this.onGameOver) this.onGameOver(this.score);
      } else {
        this.resetShot();
      }
    }, 1500);
  }

  draw() {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;

    // Stadium & Night Sky
    ctx.fillStyle = '#060a12';
    ctx.fillRect(0, 0, w, h);

    // Stadium Crowd Floodlights
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(300, 320); ctx.lineTo(0, 320);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w, 0); ctx.lineTo(w - 300, 320); ctx.lineTo(w, 320);
    ctx.fill();

    // Stadium Grandstand Silhouette
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 80, w, 80);
    // Crowd pixel specks
    for (let cx = 10; cx < w; cx += 14) {
      for (let cy = 90; cy < 150; cy += 12) {
        ctx.fillStyle = (cx + cy) % 3 === 0 ? '#ef4444' : (cx + cy) % 2 === 0 ? '#ffffff' : '#38bdf8';
        ctx.fillRect(cx, cy, 3, 3);
      }
    }

    // Authentic Grass Pitch (Lawn mowed stripes)
    const pitchTop = 160;
    const stripeH = 38;
    for (let sy = pitchTop; sy < h; sy += stripeH) {
      const isAlt = Math.floor((sy - pitchTop) / stripeH) % 2 === 0;
      ctx.fillStyle = isAlt ? '#15803d' : '#166534';
      ctx.fillRect(0, sy, w, stripeH);
    }

    // Penalty Box Chalk Lines (Perspective)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    // Goal line
    ctx.moveTo(180, 300); ctx.lineTo(780, 300);
    // Penalty box box lines
    ctx.moveTo(180, 300); ctx.lineTo(100, 520);
    ctx.moveTo(780, 300); ctx.lineTo(860, 520);
    ctx.moveTo(100, 520); ctx.lineTo(860, 520);
    ctx.stroke();

    // Penalty Spot
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(480, 450, 4, 0, Math.PI * 2);
    ctx.fill();

    // Goal Net & Realistic Posts
    const g = this.goal;
    // Goal Net Mesh (Depth behind posts)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1;
    for (let nx = g.left; nx <= g.right; nx += 16) {
      ctx.beginPath();
      ctx.moveTo(nx, g.top);
      ctx.lineTo(nx + (nx - 480) * 0.15, g.top - 20);
      ctx.lineTo(nx, g.bottom);
      ctx.stroke();
    }
    for (let ny = g.top; ny <= g.bottom; ny += 14) {
      ctx.beginPath();
      ctx.moveTo(g.left, ny);
      ctx.lineTo(g.right, ny);
      ctx.stroke();
    }

    // Steel White Goal Posts (Crossbar & Uprights)
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(g.left, g.bottom);
    ctx.lineTo(g.left, g.top);
    ctx.lineTo(g.right, g.top);
    ctx.lineTo(g.right, g.bottom);
    ctx.stroke();

    // Goalkeeper
    CharacterRenderer.drawRealisticGoalkeeper(
      ctx,
      this.keeper.x,
      this.keeper.y,
      this.keeper.diveX,
      this.keeper.diveY,
      this.keeper.state
    );

    // Aim Crosshair & Arc indicator (When ready)
    if (this.ball.state === 'ready') {
      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.aimX, this.aimY, 12, 0, Math.PI * 2);
      ctx.moveTo(this.aimX - 18, this.aimY); ctx.lineTo(this.aimX + 18, this.aimY);
      ctx.moveTo(this.aimX, this.aimY - 18); ctx.lineTo(this.aimX, this.aimY + 18);
      ctx.stroke();

      // Power Bar
      if (this.chargingPower) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.roundRect(this.aimX - 50, this.aimY + 24, 100, 12, 4);
        ctx.fill();
        const pColor = this.power > 0.8 ? '#ef4444' : this.power > 0.5 ? '#f59e0b' : '#22c55e';
        ctx.fillStyle = pColor;
        ctx.roundRect(this.aimX - 48, this.aimY + 26, 96 * this.power, 8, 3);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3D Realistic Soccer Ball
    CharacterRenderer.drawSoccerBall(
      ctx,
      this.ball.x,
      this.ball.y,
      this.ball.radius,
      this.ball.rotation
    );

    // Result Text Banner
    if (this.ball.state === 'goal') {
      ctx.fillStyle = '#22c55e';
      ctx.font = '900 48px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚽ GOAAAL!!', w / 2, 140);
    } else if (this.ball.state === 'saved') {
      ctx.fillStyle = '#ef4444';
      ctx.font = '900 44px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🧤 SAVED BY KEEPER!', w / 2, 140);
    } else if (this.ball.state === 'miss') {
      ctx.fillStyle = '#fbbf24';
      ctx.font = '900 44px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('OUT WIDE!', w / 2, 140);
    }
    ctx.textAlign = 'left';

    // HUD (Stage, Attempts Left, Goals)
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "Space Grotesk", sans-serif';
    ctx.fillText(`STAGE ${this.currentLevel} / 30`, 24, 34);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 13px monospace';
    ctx.fillText(`KICKS REMAINING: ${this.attemptsLeft}`, 24, 56);

    ctx.fillStyle = '#22c55e';
    ctx.fillText(`GOALS SCORED: ${this.goalsScored}`, 24, 76);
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
