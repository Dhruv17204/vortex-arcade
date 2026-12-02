// Cyber Strike - High-Fidelity 1v1 Fighting / Brawler with Realistic Human Characters
import { CharacterRenderer } from '../character-renderer.js';

export class CyberStrike {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;

    this.running = false;
    this.animId = null;
    this.listenersAttached = false;

    this.groundY = 440;
    this.keys = {};

    this.player = this.createFighter(260, true, '#00f2fe', '#38bdf8');
    this.enemy = this.createFighter(700, false, '#f43f5e', '#fb7185');

    this.projectiles = [];
    this.particles = [];
    this.combos = [];
    this.sparks = [];
    this.score = 0;
    this.round = 1;
    this.shake = 0;
    this.flash = 0;
    this.animTime = 0;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
  }

  createFighter(x, isPlayer, primaryColor, accentColor) {
    return {
      x,
      y: 320,
      vx: 0,
      vy: 0,
      w: 54,
      h: 110,
      facing: isPlayer ? 1 : -1,
      hp: 100,
      maxHp: 100,
      energy: 30,
      isGrounded: true,
      state: 'idle', // 'idle', 'walk', 'punch', 'kick', 'block', 'special', 'hit'
      animTimer: 0,
      walkCycle: 0,
      combo: 0,
      isPlayer,
      primaryColor,
      accentColor,
      aiTimer: 30,
      // Joint angles for skeletal rendering
      joints: {
        headAngle: 0,
        torsoAngle: 0,
        lArmAngle: 0.2,
        rArmAngle: -0.3,
        lLegAngle: 0.1,
        rLegAngle: -0.1,
        punchExtend: 0,
        kickExtend: 0
      }
    };
  }

  getControls() {
    return 'A & D: Move | W: Jump | S: Shield Block | J / Z: Punch Combo | K / X: Roundhouse Kick | L / C: Plasma Blast';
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
    this.groundY = 440;
  }

  handleKeyDown(e) {
    if (!this.running) return;
    this.keys[e.code] = true;

    if (this.player.state === 'idle' || this.player.state === 'walk') {
      if (e.code === 'KeyJ' || e.code === 'KeyZ') {
        this.performAttack('punch');
      } else if (e.code === 'KeyK' || e.code === 'KeyX') {
        this.performAttack('kick');
      } else if ((e.code === 'KeyL' || e.code === 'KeyC') && this.player.energy >= 35) {
        this.performSpecial();
      }
    }
  }

  handleKeyUp(e) {
    this.keys[e.code] = false;
  }

  performAttack(type) {
    this.player.state = type;
    this.player.animTimer = type === 'punch' ? 14 : 20;
    if (this.sound) this.sound.jump();

    const reach = type === 'punch' ? 80 : 95;
    const hitY = this.player.y + (type === 'punch' ? 25 : 45);
    const hitbox = {
      x: this.player.facing === 1 ? this.player.x + 10 : this.player.x - reach,
      y: hitY,
      w: reach,
      h: 36
    };

    if (
      hitbox.x + hitbox.w > this.enemy.x &&
      hitbox.x < this.enemy.x + this.enemy.w &&
      hitbox.y + hitbox.h > this.enemy.y &&
      hitbox.y < this.enemy.y + this.enemy.h
    ) {
      this.hitFighter(this.player, this.enemy, type);
    }
  }

  performSpecial() {
    this.player.energy -= 35;
    this.player.state = 'special';
    this.player.animTimer = 24;
    this.shake = 6;
    if (this.sound) this.sound.laser();

    // Spawn animated plasma orb
    this.projectiles.push({
      x: this.player.x + (this.player.facing === 1 ? 65 : -30),
      y: this.player.y + 35,
      vx: this.player.facing * 13,
      owner: this.player,
      radius: 22,
      color: '#00f2fe',
      tail: []
    });
  }

  hitFighter(attacker, defender, attackType) {
    const isBlocking = defender.state === 'block';
    const baseDmg = attackType === 'punch' ? 12 : attackType === 'kick' ? 18 : 28;
    const finalDmg = isBlocking ? Math.floor(baseDmg * 0.25) : baseDmg;

    defender.hp = Math.max(0, defender.hp - finalDmg);
    defender.vx = attacker.facing * (isBlocking ? 3 : 9);
    defender.state = 'hit';
    defender.animTimer = 16;

    attacker.energy = Math.min(100, attacker.energy + 14);
    if (attacker.isPlayer) {
      attacker.combo++;
      this.score += finalDmg * 15 * attacker.combo;
      if (this.onScore) this.onScore(this.score);
    }

    this.shake = isBlocking ? 5 : 12;
    this.flash = isBlocking ? 0 : 0.25;
    if (this.sound) isBlocking ? this.sound.bounce() : this.sound.click();

    // Dynamic sparks & impact burst
    const hitX = defender.x + defender.w / 2;
    const hitY = defender.y + 35;
    for (let i = 0; i < 20; i++) {
      const a = (Math.random() - 0.5) * Math.PI + (attacker.facing === 1 ? 0 : Math.PI);
      const spd = Math.random() * 9 + 3;
      this.sparks.push({
        x: hitX,
        y: hitY,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color: isBlocking ? '#38bdf8' : '#fbbf24',
        life: 0.8
      });
    }

    if (attacker.isPlayer && attacker.combo > 1) {
      this.combos.push({
        text: `${attacker.combo}x STRIKE!`,
        x: hitX,
        y: hitY - 30,
        life: 1
      });
    }

    if (defender.hp <= 0) {
      if (defender.isPlayer) {
        this.running = false;
        if (this.sound) this.sound.gameOver();
        setTimeout(() => {
          if (this.onGameOver) this.onGameOver(this.score);
        }, 600);
      } else {
        this.roundWin();
      }
    }
  }

  roundWin() {
    this.shake = 18;
    if (this.sound) this.sound.score();
    this.score += 2500;
    if (this.onScore) this.onScore(this.score);

    this.combos.push({
      text: 'K.O.! ROUND COMPLETE',
      x: this.canvas.width / 2 - 80,
      y: 220,
      life: 2
    });

    setTimeout(() => {
      this.round++;
      this.enemy.maxHp += 30;
      this.enemy.hp = this.enemy.maxHp;
      this.enemy.x = 700;
      this.player.x = 260;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 45);
    }, 1400);
  }

  start() {
    if (this.animId) cancelAnimationFrame(this.animId);
    this.attachListeners();

    this.running = true;
    this.score = 0;
    this.round = 1;
    this.animTime = 0;

    this.player = this.createFighter(260, true, '#00f2fe', '#38bdf8');
    this.enemy = this.createFighter(700, false, '#f43f5e', '#fb7185');

    this.projectiles = [];
    this.particles = [];
    this.sparks = [];
    this.combos = [];
    this.keys = {};

    if (this.onScore) this.onScore(0);
    this.loop();
  }

  updateAI() {
    if (this.enemy.state === 'hit') return;

    this.enemy.aiTimer--;
    const dist = Math.abs(this.enemy.x - this.player.x);
    this.enemy.facing = this.enemy.x > this.player.x ? -1 : 1;

    if (this.enemy.aiTimer <= 0) {
      this.enemy.aiTimer = Math.max(16, 38 - this.round * 3);

      if (dist < 95) {
        const roll = Math.random();
        if (roll < 0.45) {
          this.enemy.state = 'punch';
          this.enemy.animTimer = 16;
          if (dist < 80) this.hitFighter(this.enemy, this.player, 'punch');
        } else if (roll < 0.75) {
          this.enemy.state = 'kick';
          this.enemy.animTimer = 20;
          if (dist < 92) this.hitFighter(this.enemy, this.player, 'kick');
        } else {
          this.enemy.state = 'block';
          this.enemy.animTimer = 24;
        }
      } else {
        this.enemy.state = 'walk';
        this.enemy.vx = this.enemy.facing * (3.5 + this.round * 0.4);
      }
    }
  }

  update() {
    if (!this.running) return;

    this.animTime += 0.08;

    // Player Direction
    this.player.facing = this.player.x < this.enemy.x ? 1 : -1;

    // Player State Timer
    if (this.player.animTimer > 0) {
      this.player.animTimer--;
      if (this.player.animTimer <= 0) {
        this.player.state = 'idle';
      }
    }

    if (this.enemy.animTimer > 0) {
      this.enemy.animTimer--;
      if (this.enemy.animTimer <= 0) {
        this.enemy.state = 'idle';
      }
    }

    // Player Controls
    if (this.player.state === 'idle' || this.player.state === 'walk') {
      if (this.keys['KeyS'] || this.keys['ArrowDown']) {
        this.player.state = 'block';
        this.player.vx = 0;
      } else {
        let moving = false;
        if (this.keys['KeyA'] || this.keys['ArrowLeft']) {
          this.player.vx = -5.2;
          moving = true;
        } else if (this.keys['KeyD'] || this.keys['ArrowRight']) {
          this.player.vx = 5.2;
          moving = true;
        } else {
          this.player.vx *= 0.65;
        }
        this.player.state = moving ? 'walk' : 'idle';
        if (moving) this.player.walkCycle += 0.22;

        if ((this.keys['KeyW'] || this.keys['ArrowUp']) && this.player.isGrounded) {
          this.player.vy = -14.5;
          this.player.isGrounded = false;
          if (this.sound) this.sound.jump();
        }
      }
    }

    // Physics
    [this.player, this.enemy].forEach(f => {
      f.vy += 0.82;
      f.x += f.vx;
      f.y += f.vy;

      if (f.y >= this.groundY - f.h) {
        f.y = this.groundY - f.h;
        f.vy = 0;
        f.isGrounded = true;
      }

      f.vx *= 0.85;
      f.x = Math.max(50, Math.min(this.canvas.width - 100, f.x));
    });

    this.updateAI();

    // Update Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx;
      p.tail.unshift({ x: p.x, y: p.y });
      if (p.tail.length > 8) p.tail.pop();

      const target = p.owner === this.player ? this.enemy : this.player;
      if (Math.abs(p.x - target.x) < 35 && p.y > target.y && p.y < target.y + target.h) {
        this.hitFighter(p.owner, target, 'special');
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.x < -60 || p.x > this.canvas.width + 60) {
        this.projectiles.splice(i, 1);
      }
    }

    // Update Sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.life -= 0.04;
      if (sp.life <= 0) this.sparks.splice(i, 1);
    }

    // Update Combos
    for (let i = this.combos.length - 1; i >= 0; i--) {
      const c = this.combos[i];
      c.y -= 1.2;
      c.life -= 0.03;
      if (c.life <= 0) this.combos.splice(i, 1);
    }

    if (this.shake > 0) this.shake *= 0.85;
    if (this.flash > 0) this.flash -= 0.04;
  }

  // Realistic Articulated Skeletal Fighter Renderer
  drawSkeletalFighter(f) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(f.x + f.w / 2, f.y + f.h / 2);
    ctx.scale(f.facing, 1);

    const isPunch = f.state === 'punch';
    const isKick = f.state === 'kick';
    const isBlock = f.state === 'block';
    const isWalk = f.state === 'walk';
    const isHit = f.state === 'hit';

    // Idle breathing offset
    const breath = Math.sin(this.animTime * 3) * 2;
    const walkSwing = isWalk ? Math.sin(f.walkCycle) * 0.45 : 0;

    // Floor Reflection (Realistic Arena Polish)
    ctx.save();
    ctx.translate(0, f.h / 2);
    ctx.scale(1, -0.25);
    ctx.globalAlpha = 0.15;
    ctx.fillStyle = f.primaryColor;
    ctx.beginPath();
    ctx.roundRect(-f.w / 2, 0, f.w, f.h, 12);
    ctx.fill();
    ctx.restore();

    // Shadow under feet
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, f.h / 2 - 2, 28, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 1. Back Arm
    ctx.save();
    ctx.translate(-8, -20 + breath);
    ctx.rotate(isPunch ? 0.4 : -0.2 - walkSwing);
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(-4, 0, 8, 26, 4);
    ctx.fill();
    ctx.restore();

    // 2. Back Leg & Boot
    ctx.save();
    ctx.translate(-8, 15);
    ctx.rotate(-walkSwing);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-6, 0, 10, 36, 4);
    ctx.fill();
    // Boot
    ctx.fillStyle = f.primaryColor;
    ctx.beginPath();
    ctx.roundRect(-6, 26, 14, 10, 3);
    ctx.fill();
    ctx.restore();

    // 3. Torso & Armored Cyber Chestplate
    ctx.save();
    ctx.translate(0, -10 + breath);
    if (isHit) ctx.rotate(-0.2);

    // Dark under-suit
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.roundRect(-16, -18, 32, 42, 6);
    ctx.fill();

    // Glowing Cyber Chestplate
    ctx.shadowColor = f.primaryColor;
    ctx.shadowBlur = 14;
    ctx.fillStyle = f.primaryColor;
    ctx.beginPath();
    ctx.roundRect(-12, -14, 24, 26, 4);
    ctx.fill();

    // Core Reactor Badge
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 4. Head & Cyber Visor Helmet
    ctx.save();
    ctx.translate(isHit ? -4 : 0, -38 + breath);
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();

    // Glowing Cybernetic Visor Lens
    ctx.shadowColor = f.accentColor;
    ctx.shadowBlur = 16;
    ctx.fillStyle = f.accentColor;
    ctx.beginPath();
    ctx.roundRect(2, -4, 13, 7, 3);
    ctx.fill();

    // Helmet Crest
    ctx.fillStyle = f.primaryColor;
    ctx.beginPath();
    ctx.roundRect(-4, -18, 8, 8, 2);
    ctx.fill();
    ctx.restore();

    // 5. Front Leg & Armored Knee/Boot
    ctx.save();
    ctx.translate(6, 15);
    if (isKick) {
      ctx.rotate(-1.25); // High roundhouse kick extension!
    } else {
      ctx.rotate(walkSwing);
    }
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(-5, 0, 12, 38, 4);
    ctx.fill();

    // Knee Armor
    ctx.shadowColor = f.primaryColor;
    ctx.shadowBlur = 10;
    ctx.fillStyle = f.primaryColor;
    ctx.beginPath();
    ctx.roundRect(-4, 14, 10, 10, 3);
    ctx.fill();

    // Combat Boot
    ctx.fillStyle = f.accentColor;
    ctx.beginPath();
    ctx.roundRect(-5, 28, 16, 10, 3);
    ctx.fill();
    ctx.restore();

    // 6. Front Arm & Punching Fist / Energy Shield
    ctx.save();
    ctx.translate(8, -20 + breath);
    if (isPunch) {
      // Extended punch with speed trail
      ctx.rotate(-0.1);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, -6, 44, 12);

      // Cyber Gauntlet Fist
      ctx.shadowColor = f.primaryColor;
      ctx.shadowBlur = 18;
      ctx.fillStyle = f.primaryColor;
      ctx.beginPath();
      ctx.roundRect(40, -8, 16, 16, 4);
      ctx.fill();

      // Punch Kinetic Streaks
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(20, -10);
      ctx.lineTo(55, -10);
      ctx.moveTo(10, 8);
      ctx.lineTo(50, 8);
      ctx.stroke();
    } else if (isBlock) {
      // Guard stance with Holographic Shield
      ctx.rotate(-0.8);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, 12, 28);

      // Holographic Hex-Shield
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 24;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(22, 14, 38, -Math.PI / 2.5, Math.PI / 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Natural sway
      ctx.rotate(0.3 + walkSwing);
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(-4, 0, 10, 28, 4);
      ctx.fill();

      ctx.shadowColor = f.primaryColor;
      ctx.shadowBlur = 8;
      ctx.fillStyle = f.primaryColor;
      ctx.beginPath();
      ctx.roundRect(-4, 22, 12, 12, 3);
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
  }

  draw() {
    const { ctx, canvas } = this;
    ctx.save();

    if (this.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    // 1. Arena Skyline & Industrial Truss Girders
    const bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    bgGrad.addColorStop(0, '#04050a');
    bgGrad.addColorStop(0.65, '#0b0c16');
    bgGrad.addColorStop(1, '#151328');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Industrial Steel Truss Girders
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 2;
    for (let x = 0; x < canvas.width; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 60, 140);
      ctx.lineTo(x + 120, 0);
      ctx.stroke();
    }

    // Overhead Volumetric Stadium Floodlights
    const lightGlow1 = ctx.createRadialGradient(220, 20, 10, 220, 120, 280);
    lightGlow1.addColorStop(0, 'rgba(0, 242, 254, 0.22)');
    lightGlow1.addColorStop(1, 'transparent');
    ctx.fillStyle = lightGlow1;
    ctx.fillRect(0, 0, canvas.width / 2, canvas.height);

    const lightGlow2 = ctx.createRadialGradient(740, 20, 10, 740, 120, 280);
    lightGlow2.addColorStop(0, 'rgba(244, 63, 94, 0.22)');
    lightGlow2.addColorStop(1, 'transparent');
    ctx.fillStyle = lightGlow2;
    ctx.fillRect(canvas.width / 2, 0, canvas.width / 2, canvas.height);

    // Arena Floor (High-Gloss Steel Grid with Reflection)
    const floorGrad = ctx.createLinearGradient(0, this.groundY, 0, canvas.height);
    floorGrad.addColorStop(0, '#0c101d');
    floorGrad.addColorStop(1, '#05070c');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, this.groundY, canvas.width, canvas.height - this.groundY);

    // Neon Floor Laser Strip
    ctx.shadowColor = '#00f2fe';
    ctx.shadowBlur = 18;
    ctx.strokeStyle = '#00f2fe';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, this.groundY);
    ctx.lineTo(canvas.width, this.groundY);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Floor Perspective Lines
    ctx.strokeStyle = 'rgba(0, 242, 254, 0.08)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < canvas.width; i += 80) {
      ctx.beginPath();
      ctx.moveTo(i, this.groundY);
      ctx.lineTo(i + (i - canvas.width / 2) * 0.4, canvas.height);
      ctx.stroke();
    }

    // 2. Draw Realistic Human Fighters (No neon glow!)
    CharacterRenderer.drawHumanBrawler(ctx, this.player.x + this.player.w / 2, this.player.y + this.player.h / 2, this.player.facing, this.player.state, this.animTime, this.player.walkCycle, false);
    CharacterRenderer.drawHumanBrawler(ctx, this.enemy.x + this.enemy.w / 2, this.enemy.y + this.enemy.h / 2, this.enemy.facing, this.enemy.state, this.animTime, this.enemy.walkCycle, true);

    // 3. Draw Projectiles with Plasma Motion Trails
    this.projectiles.forEach(p => {
      ctx.save();
      // Trail
      p.tail.forEach((t, idx) => {
        ctx.fillStyle = `rgba(0, 242, 254, ${(1 - idx / p.tail.length) * 0.4})`;
        ctx.beginPath();
        ctx.arc(t.x, t.y, p.radius * (1 - idx * 0.08), 0, Math.PI * 2);
        ctx.fill();
      });

      // Core Orb
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 25;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 4. Draw Impact Sparks & Hit Debris
    this.sparks.forEach(s => {
      ctx.save();
      ctx.globalAlpha = s.life;
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 8;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 2, s.y - s.vy * 2);
      ctx.stroke();
      ctx.restore();
    });

    // 5. Draw Combo Streaks
    this.combos.forEach(c => {
      ctx.save();
      ctx.globalAlpha = c.life;
      ctx.fillStyle = '#fbbf24';
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 16;
      ctx.font = "900 24px 'Space Grotesk', sans-serif";
      ctx.fillText(c.text, c.x, c.y);
      ctx.restore();
    });

    // 6. Pro Combat HUD (Top Layer)
    // Player 1 Card
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.fillRect(50, 26, 360, 42);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.strokeRect(50, 26, 360, 42);

    ctx.fillStyle = '#00f2fe';
    ctx.shadowColor = '#00f2fe';
    ctx.shadowBlur = 12;
    ctx.fillRect(54, 30, (this.player.hp / this.player.maxHp) * 352, 20);

    ctx.fillStyle = '#fbbf24';
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 8;
    ctx.fillRect(54, 54, (this.player.energy / 100) * 260, 8);

    ctx.fillStyle = '#fff';
    ctx.font = "bold 13px 'Space Grotesk', sans-serif";
    ctx.fillText('CYBER VANGUARD [P1]', 54, 20);

    // Rival Boss Card
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.fillRect(canvas.width - 410, 26, 360, 42);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.strokeRect(canvas.width - 410, 26, 360, 42);

    ctx.fillStyle = '#f43f5e';
    ctx.shadowColor = '#f43f5e';
    ctx.shadowBlur = 12;
    const enemyW = (this.enemy.hp / this.enemy.maxHp) * 352;
    ctx.fillRect(canvas.width - 54 - enemyW, 30, enemyW, 20);

    ctx.fillStyle = '#fff';
    ctx.textAlign = 'right';
    ctx.fillText(`NEO NEMESIS [ROUND ${this.round}]`, canvas.width - 54, 20);
    ctx.textAlign = 'left';

    // Screen Flash on Hit
    if (this.flash > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${this.flash})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.restore();
  }

  loop() {
    if (!this.running && this.sparks.length === 0) return;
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
