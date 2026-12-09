import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawNeonGrid, drawGlassHud } from '../shared/v2/visual-fx.js';

const DISTRICTS = [
  {
    name: 'Cyber Core',
    skyTop: '#040613',
    skyBot: '#0f172a',
    wallDark: '#0b1124',
    wallNeon: '#22d3ee',
    asphalt: '#0d1322',
    asphaltAlt: '#11182b',
    lane: 'rgba(56, 189, 248, 0.34)',
    gantry: '#a855f7',
    accent: '#22d3ee',
  },
  {
    name: 'Neon Shibuya',
    skyTop: '#120518',
    skyBot: '#210b2c',
    wallDark: '#1a0a24',
    wallNeon: '#f43f5e',
    asphalt: '#140c1e',
    asphaltAlt: '#1a1026',
    lane: 'rgba(251, 146, 60, 0.34)',
    gantry: '#f59e0b',
    accent: '#fb7185',
  },
  {
    name: 'Bio-Reactor',
    skyTop: '#03120e',
    skyBot: '#07221b',
    wallDark: '#061a15',
    wallNeon: '#10b981',
    asphalt: '#091714',
    asphaltAlt: '#0c201b',
    lane: 'rgba(52, 211, 153, 0.34)',
    gantry: '#2dd4bf',
    accent: '#34d399',
  },
  {
    name: 'Syndicate Vault',
    skyTop: '#160508',
    skyBot: '#280a10',
    wallDark: '#1d080d',
    wallNeon: '#ef4444',
    asphalt: '#160b0e',
    asphaltAlt: '#1e1014',
    lane: 'rgba(250, 204, 21, 0.34)',
    gantry: '#facc15',
    accent: '#f87171',
  },
  {
    name: 'Orbital Hyperway',
    skyTop: '#050b18',
    skyBot: '#0f1e3a',
    wallDark: '#0b162c',
    wallNeon: '#60a5fa',
    asphalt: '#0c1322',
    asphaltAlt: '#121c30',
    lane: 'rgba(226, 232, 240, 0.38)',
    gantry: '#e2e8f0',
    accent: '#93c5fd',
  },
];

const OBJECTIVES = [
  { id: 'sprint', label: 'SPRINT', desc: 'Reach Finish Arch before time expires' },
  { id: 'speedtrap', label: 'SPEED-TRAP TRIAL', desc: 'Hit Speed-Trap Gates at target km/h' },
  { id: 'nearmiss', label: 'NEAR-MISS RUSH', desc: 'Chain Perfect Overtakes for bonus' },
  { id: 'timeattack', label: 'TIME ATTACK', desc: 'Beat the tight countdown clock' },
  { id: 'heatsurvival', label: 'HEAT SURVIVAL', desc: 'Manage Nitro Sweet Spot & Cryo strips' },
];

export class NitroDashMidnight extends BaseCanvas2DGame {
  getControls() {
    return 'A/D or ←/→: Steer • W/↑: Gas • S/↓: Brake • Shift: Drift • Space: Nitro • C: Cam • P: Pause • R: Restart';
  }

  setupWorld() {
    this.time = 0;
    this.roadLeft = 240;
    this.roadRight = 720;
    this.roadCenter = 480;
    this.lanes = [300, 420, 540, 660];
    this.laneDividers = [360, 480, 600];

    // Player state
    this.px = 420;
    this.py = 425;
    this.vx = 0;
    this.steerTilt = 0;
    this.driftAngle = 0;
    this.isDrifting = false;
    this.hull = 3;
    this.maxHull = 3;
    this.invulnTimer = 0;

    // Level-scaled parameters (1-30)
    const lvl = this.level;
    this.district = DISTRICTS[Math.floor((lvl - 1) / 6) % DISTRICTS.length];
    this.isBossStage = lvl % 5 === 0;
    this.objective = OBJECTIVES[(lvl - 1 + Math.floor((lvl - 1) / 5)) % OBJECTIVES.length];

    this.targetDist = 2800 + lvl * 320;
    this.dist = 0;

    this.minSpeed = 140 + Math.min(80, lvl * 2.5);
    this.cruiseSpeed = 270 + lvl * 3.5;
    this.baseTopSpeed = 350 + lvl * 4.2;
    this.nitroMaxSpeed = 525 + lvl * 5.2;
    this.speed = this.cruiseSpeed;

    // Thermal / Nitro system
    this.heat = 0;
    this.overheated = false;
    this.overheatTimer = 0;
    this.sweetSpotActive = false;

    // Tunnel curvature (active level 4+)
    this.curveAmp = lvl >= 4 ? Math.min(44, 10 + (lvl - 3) * 1.3) : 0;
    this.curveOffset = 0;
    this.camMode = 'pursuit'; // 'pursuit' | 'tactical'

    // Stage timer
    const avgExpectSpeed = (this.baseTopSpeed + this.nitroMaxSpeed) * 0.45 * 0.34;
    const baseTime = this.targetDist / Math.max(85, avgExpectSpeed);
    const timeMult = this.objective.id === 'timeattack' ? 1.18 : (this.objective.id === 'sprint' ? 1.32 : 1.48);
    this.maxTime = Math.round(baseTime * timeMult + 10);
    this.timeLeft = this.maxTime;

    // Speed-Traps, Cryo Strips, Traffic & Hazards
    this.speedTrapTargetKmh = Math.round(185 + lvl * 4.5);
    this.speedTraps = [];
    const trapCount = lvl >= 16 ? 4 : (lvl >= 6 ? 3 : 2);
    for (let i = 1; i <= trapCount; i++) {
      this.speedTraps.push({
        dist: Math.round((this.targetDist / (trapCount + 1)) * i),
        targetKmh: this.speedTrapTargetKmh + (i - 1) * 4,
        passed: false,
        cleared: false,
        flashTimer: 0,
      });
    }
    this.trapsCleared = 0;
    this.totalTraps = trapCount;

    this.traffic = [];
    this.hazards = [];
    this.cryoStrips = [];
    this.skidmarks = [];
    this.speedLines = [];

    this.spawnTimer = 0.6;
    this.cryoTimer = 2.8;
    this.hazardTimer = 1.6;

    // Scoring & Combos
    this.bonusScore = 0;
    this.overtakeCombo = 0;
    this.maxOvertakeCombo = 0;
    this.overtakesCount = 0;
    this.comboTimer = 0;

    // Boss Duel (every 5th stage)
    this.boss = null;
    if (this.isBossStage) {
      this.boss = {
        name: `SYNDICATE BOSS MK-${Math.floor(lvl / 5)}`,
        x: 540,
        targetX: 540,
        dist: 120,
        speed: this.baseTopSpeed * 1.03,
        laneTimer: 1.4,
        color: '#f43f5e',
      };
    }

    // Touch / Pointer controls
    this.touchControls = {
      steerLeft: false,
      steerRight: false,
      gas: false,
      brake: false,
      drift: false,
      nitro: false,
    };
    this._pointerCamDown = false;
  }

  getTouchButtons() {
    return [
      { id: 'steerLeft', label: '◀', x: 16, y: 470, w: 66, h: 52, color: '#38bdf8' },
      { id: 'steerRight', label: '▶', x: 90, y: 470, w: 66, h: 52, color: '#38bdf8' },
      { id: 'drift', label: 'DRIFT', x: 16, y: 412, w: 140, h: 46, color: '#f59e0b' },
      { id: 'brake', label: 'BRK', x: 798, y: 470, w: 64, h: 52, color: '#ef4444' },
      { id: 'gas', label: 'GAS', x: 870, y: 470, w: 74, h: 52, color: '#10b981' },
      { id: 'nitro', label: 'NITRO', x: 798, y: 412, w: 146, h: 46, color: '#a855f7' },
    ];
  }

  readControls() {
    const ptr = this.input.pointer;
    const pActive = {
      steerLeft: false,
      steerRight: false,
      gas: false,
      brake: false,
      drift: false,
      nitro: false,
    };

    let camTapped = false;
    if (ptr && ptr.down) {
      for (const b of this.getTouchButtons()) {
        if (ptr.x >= b.x && ptr.x <= b.x + b.w && ptr.y >= b.y && ptr.y <= b.y + b.h) {
          pActive[b.id] = true;
        }
      }
      // Camera toggle button in top-right HUD area
      if (ptr.x >= 870 && ptr.x <= 944 && ptr.y >= 62 && ptr.y <= 104) {
        if (!this._pointerCamDown) {
          camTapped = true;
          this._pointerCamDown = true;
        }
      } else {
        this._pointerCamDown = false;
      }
    } else {
      this._pointerCamDown = false;
    }

    if (this.input.consumePress('KeyC') || camTapped) {
      this.camMode = this.camMode === 'pursuit' ? 'tactical' : 'pursuit';
      this.sound?.click?.();
    }

    const tc = this.touchControls;
    return {
      left: this.input.anyDown(['KeyA', 'ArrowLeft']) || tc.steerLeft || pActive.steerLeft,
      right: this.input.anyDown(['KeyD', 'ArrowRight']) || tc.steerRight || pActive.steerRight,
      gas: this.input.anyDown(['KeyW', 'ArrowUp']) || tc.gas || pActive.gas,
      brake: this.input.anyDown(['KeyS', 'ArrowDown']) || tc.brake || pActive.brake,
      drift: this.input.anyDown(['ShiftLeft', 'ShiftRight']) || tc.drift || pActive.drift,
      nitro: this.input.isDown('Space') || tc.nitro || pActive.nitro,
    };
  }

  curveAtY(y) {
    if (this.curveAmp <= 0) return 0;
    const norm = (this.H - y) / this.H; // 0 at bottom, 1 at top
    return this.curveOffset * (0.25 + norm * norm * 0.95);
  }

  speedToKmh(spd) {
    return Math.round(spd * 0.56);
  }

  update(dt) {
    this.time += dt;
    const ctrl = this.readControls();
    const steerInput = (ctrl.right ? 1 : 0) - (ctrl.left ? 1 : 0);

    // Stage countdown
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft <= 0) {
      this.fx.floatText(this.px, this.py - 40, 'TIME UP!', '#ef4444', 22);
      this.failGame();
      return;
    }

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.overtakeCombo = 0;
    }

    // Tunnel curvature sway
    if (this.curveAmp > 0) {
      this.curveOffset = Math.sin(this.dist * 0.0042 + this.time * 0.35) * this.curveAmp;
    }

    // Thermal / Nitro / Drift / Throttle physics
    if (this.overheated) {
      this.overheatTimer -= dt;
      this.heat = Math.max(0, this.heat - 32 * dt);
      if (this.overheatTimer <= 0) {
        this.overheated = false;
        this.overheatTimer = 0;
      }
    }

    const usingNitro = ctrl.nitro && !this.overheated && !ctrl.brake;
    this.sweetSpotActive = !this.overheated && this.heat >= 65 && this.heat <= 90;
    const sweetMult = this.sweetSpotActive && usingNitro ? 1.25 : 1.0;

    // Heat accumulation & cooling
    const heatGainRate = this.objective.id === 'heatsurvival' ? 38 : 30;
    if (usingNitro) {
      this.heat = Math.min(100, this.heat + heatGainRate * dt);
      if (this.heat >= 100) {
        this.overheated = true;
        this.overheatTimer = 2.2;
        this.fx.floatText(this.px, this.py - 36, 'OVERHEAT LOCKOUT!', '#f97316', 18);
        this.fx.shake(5, 0.2);
        this.sound?.explosion?.();
      }
    } else if (!this.overheated) {
      const coolRate = ctrl.drift ? 42 : 18;
      this.heat = Math.max(0, this.heat - coolRate * dt);
    }

    // Longitudinal speed
    const targetTop = usingNitro ? this.nitroMaxSpeed * sweetMult : (ctrl.gas ? this.baseTopSpeed : this.cruiseSpeed);
    if (ctrl.brake) {
      this.speed = Math.max(this.minSpeed, this.speed - 360 * dt);
    } else if (usingNitro) {
      this.speed = Math.min(targetTop, this.speed + 320 * dt);
    } else if (ctrl.gas) {
      if (this.speed < targetTop) {
        this.speed = Math.min(targetTop, this.speed + 210 * dt);
      } else {
        this.speed = Math.max(targetTop, this.speed - 110 * dt);
      }
    } else {
      // Gentle coasting toward cruiseSpeed
      if (this.speed > this.cruiseSpeed) {
        this.speed = Math.max(this.cruiseSpeed, this.speed - 120 * dt);
      } else {
        this.speed = Math.min(this.cruiseSpeed, this.speed + 90 * dt);
      }
    }

    // Lateral steering & Drift slip-angle
    this.isDrifting = ctrl.drift && Math.abs(steerInput) > 0 && this.speed > 170;
    const lateralSpeed = this.isDrifting ? 465 : 345;
    const targetVx = steerInput * lateralSpeed;
    this.vx += (targetVx - this.vx) * Math.min(1, dt * (this.isDrifting ? 14 : 11));
    this.px = Math.max(this.roadLeft + 26, Math.min(this.roadRight - 26, this.px + this.vx * dt));

    const targetTilt = steerInput * (this.isDrifting ? 0.24 : 0.11);
    this.steerTilt += (targetTilt - this.steerTilt) * Math.min(1, dt * 12);
    const targetDrift = this.isDrifting ? steerInput * 0.18 : 0;
    this.driftAngle += (targetDrift - this.driftAngle) * Math.min(1, dt * 10);

    // Skidmarks & exhaust FX
    if (this.isDrifting) {
      if (this.skidmarks.length >= 90) this.skidmarks.shift();
      this.skidmarks.push({
        x1: this.px - 13,
        x2: this.px + 13,
        y: this.py + 22,
        life: 0.9,
      });
      if (Math.random() < 0.6) {
        this.fx.trail(this.px - 14, this.py + 24, { color: 'rgba(203,213,225,0.55)', size: 4, life: 0.22, vy: 90 });
        this.fx.trail(this.px + 14, this.py + 24, { color: 'rgba(203,213,225,0.55)', size: 4, life: 0.22, vy: 90 });
      }
    }

    if (usingNitro) {
      const flameCol = this.sweetSpotActive ? '#facc15' : '#22d3ee';
      this.fx.trail(this.px - 9, this.py + 30, { color: flameCol, size: 5.5, life: 0.2, vy: 190 });
      this.fx.trail(this.px + 9, this.py + 30, { color: flameCol, size: 5.5, life: 0.2, vy: 190 });
    } else if (!ctrl.brake) {
      const idleCol = this.overheated ? '#f97316' : this.district.gantry;
      this.fx.trail(this.px - 9, this.py + 28, { color: idleCol, size: 3, life: 0.14, vy: 120 });
      this.fx.trail(this.px + 9, this.py + 28, { color: idleCol, size: 3, life: 0.14, vy: 120 });
    }

    // Update skidmarks
    for (let i = this.skidmarks.length - 1; i >= 0; i--) {
      const s = this.skidmarks[i];
      s.y += this.speed * dt * 0.9;
      s.life -= dt;
      if (s.life <= 0 || s.y > this.H + 30) this.skidmarks.splice(i, 1);
    }

    // Speed lines above 75% top speed
    const speedRatio = this.speed / this.nitroMaxSpeed;
    if (speedRatio > 0.72 && Math.random() < (speedRatio - 0.65) * 1.8) {
      if (this.speedLines.length >= 28) this.speedLines.shift();
      const side = Math.random() < 0.5 ? (40 + Math.random() * 170) : (750 + Math.random() * 170);
      this.speedLines.push({ x: side, y: -30, len: 36 + Math.random() * 64, life: 0.35 });
    }
    for (let i = this.speedLines.length - 1; i >= 0; i--) {
      const sl = this.speedLines[i];
      sl.y += this.speed * 2.1 * dt;
      sl.life -= dt;
      if (sl.life <= 0 || sl.y > this.H + 80) this.speedLines.splice(i, 1);
    }

    // Advance distance
    const distDelta = this.speed * dt * 0.34;
    this.dist += distDelta;

    // Check Speed-Trap Gates
    const curKmh = this.speedToKmh(this.speed);
    for (const trap of this.speedTraps) {
      if (trap.flashTimer > 0) trap.flashTimer = Math.max(0, trap.flashTimer - dt);
      if (!trap.passed && this.dist >= trap.dist) {
        trap.passed = true;
        trap.flashTimer = 0.65;
        if (curKmh >= trap.targetKmh) {
          trap.cleared = true;
          this.trapsCleared++;
          this.bonusScore += 500;
          this.fx.ring(this.px, this.py, { color: '#10b981', maxRadius: 72, life: 0.4 });
          this.fx.floatText(this.px, this.py - 46, `SPEED TRAP ${curKmh} km/h! +500`, '#34d399', 18);
          this.sound?.levelUp?.();
        } else {
          this.fx.floatText(this.px, this.py - 46, `TRAP MISSED (${curKmh}/${trap.targetKmh})`, '#f59e0b', 16);
          this.sound?.hit?.();
        }
      }
    }

    // Spawn Cryo Recharge Strips
    this.cryoTimer -= dt;
    if (this.cryoTimer <= 0) {
      this.cryoTimer = Math.max(2.6, 4.4 - this.level * 0.04);
      const laneX = this.lanes[Math.floor(Math.random() * 4)];
      this.cryoStrips.push({ x: laneX, y: -60, used: false });
    }

    // Spawn AI Traffic (scales 1-30)
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.dist < this.targetDist - 220) {
      this.spawnTimer = Math.max(0.28, 0.92 - this.level * 0.021);
      this.spawnTrafficWave();
    }

    // Spawn Roadblock Hazards (barriers, cones, sweeping laser drones)
    this.hazardTimer -= dt;
    if (this.hazardTimer <= 0 && this.dist < this.targetDist - 250) {
      this.hazardTimer = Math.max(0.75, 2.1 - this.level * 0.042);
      this.spawnHazard();
    }

    // Update Cryo Strips
    for (const c of this.cryoStrips) {
      c.y += this.speed * dt;
      if (!c.used && Math.abs(c.x - this.px) < 34 && Math.abs(c.y - this.py) < 42) {
        c.used = true;
        this.heat = Math.max(0, this.heat - 35);
        this.overheated = false;
        this.overheatTimer = 0;
        this.bonusScore += 150;
        this.fx.burst(this.px, this.py, { count: 14, colors: ['#22d3ee', '#a5f3fc', '#fff'], speed: 150 });
        this.fx.floatText(this.px, this.py - 32, 'CRYO -35% HEAT', '#22d3ee', 16);
        this.sound?.coin?.();
      }
    }
    this.cryoStrips = this.cryoStrips.filter((c) => c.y < this.H + 80);

    // Update Traffic & Perfect Overtakes
    for (const t of this.traffic) {
      const relSpeed = this.speed - t.spd;
      t.y += relSpeed * dt;

      // Lane-weaving coupe AI with telegraphing turn signal
      if (t.cls === 'coupe') {
        t.weaveTimer -= dt;
        if (t.weaveTimer <= 0.45 && t.weaveDir === 0) {
          const curIdx = this.lanes.indexOf(t.targetX);
          const nextIdx = Math.max(0, Math.min(3, curIdx + (Math.random() < 0.5 ? -1 : 1)));
          if (nextIdx !== curIdx) {
            t.weaveDir = nextIdx > curIdx ? 1 : -1;
            t.nextX = this.lanes[nextIdx];
          }
        }
        if (t.weaveTimer <= 0 && t.nextX != null) {
          t.targetX = t.nextX;
          t.nextX = null;
          t.weaveDir = 0;
          t.weaveTimer = 1.8 + Math.random() * 1.2;
        }
        t.x += (t.targetX - t.x) * Math.min(1, dt * 6);
      }

      // Collision check
      const dx = Math.abs(t.x - this.px);
      const dy = Math.abs(t.y - this.py);
      if (dx < t.hw + 14 && dy < t.hh + 22) {
        if (!this.handleCollision(t.x, t.cls === 'truck' && dx < 16)) return;
        t.y = this.H + 120; // clear collided vehicle
        continue;
      }

      // Perfect-Lane Overtake check (passed within near-miss zone)
      if (!t.overtaken && t.y > this.py + 30 && t.y < this.py + 90) {
        if (dx < 58) {
          t.overtaken = true;
          this.overtakesCount++;
          this.overtakeCombo++;
          this.maxOvertakeCombo = Math.max(this.maxOvertakeCombo, this.overtakeCombo);
          this.comboTimer = 3.2;
          const pts = 100 * Math.min(8, this.overtakeCombo);
          this.bonusScore += pts;
          this.heat = Math.max(0, this.heat - 12);
          this.speed = Math.min(this.nitroMaxSpeed * 1.05, this.speed + 32);
          this.fx.ring(this.px, this.py, { color: '#facc15', maxRadius: 52, life: 0.28 });
          this.fx.floatText(this.px, this.py - 34, `OVERTAKE x${this.overtakeCombo} +${pts}`, '#facc15', 16);
          this.sound?.score?.();
        }
      }
    }
    this.traffic = this.traffic.filter((t) => t.y > -160 && t.y < this.H + 140);

    // Update Hazards (barriers, cones, sweeping laser drones)
    for (const h of this.hazards) {
      h.y += this.speed * dt;
      if (h.kind === 'drone') {
        h.phase += dt * (2.2 + this.level * 0.06);
        h.x = this.roadCenter + Math.sin(h.phase) * 180;
      }
      const dx = Math.abs(h.x - this.px);
      const dy = Math.abs(h.y - this.py);
      if (dx < h.hw + 13 && dy < h.hh + 20) {
        const heavyHeadOn = h.kind === 'barrier' && dx < 18 && this.speed > 360;
        if (!this.handleCollision(h.x, heavyHeadOn)) return;
        h.y = this.H + 120;
      }
    }
    this.hazards = this.hazards.filter((h) => h.y < this.H + 90);

    // Update Boss Duel AI (every 5th stage)
    if (this.boss) {
      const gap = this.dist - this.boss.dist;
      // Rubber-banding so duel stays exciting
      const rubber = gap > 90 ? 52 : (gap < -90 ? -42 : 0);
      const bossTargetSpd = this.baseTopSpeed * (0.98 + this.level * 0.004) + rubber;
      this.boss.speed += (bossTargetSpd - this.boss.speed) * Math.min(1, dt * 3);
      this.boss.dist += this.boss.speed * dt * 0.34;

      this.boss.laneTimer -= dt;
      if (this.boss.laneTimer <= 0) {
        this.boss.laneTimer = 1.0 + Math.random() * 1.1;
        this.boss.targetX = this.lanes[Math.floor(Math.random() * 4)];
      }
      this.boss.x += (this.boss.targetX - this.boss.x) * Math.min(1, dt * 5);

      if (this.boss.dist >= this.targetDist && this.dist < this.targetDist) {
        this.fx.floatText(this.px, this.py - 46, 'BOSS CROSSED FINISH FIRST!', '#ef4444', 20);
        this.failGame();
        return;
      }
    }

    // Score reporting
    const mult = this.sweetSpotActive && usingNitro ? 1.25 : 1.0;
    this.reportScore(this.dist * mult + this.bonusScore);

    // Finish Arch check
    if (this.dist >= this.targetDist) {
      const stars = this.computeStars();
      this.finishStage(stars);
    }
  }

  spawnTrafficWave() {
    const laneIdx = Math.floor(Math.random() * 4);
    const clsRoll = Math.random();
    let cls = 'sedan';
    let spd = 135 + Math.random() * 30;
    let hw = 18;
    let hh = 28;
    let color = '#38bdf8';

    if (clsRoll > 0.72) {
      cls = 'truck';
      spd = 85 + Math.random() * 25;
      hw = 22;
      hh = 40;
      color = '#64748b';
    } else if (clsRoll > 0.44 && this.level >= 2) {
      cls = 'coupe';
      spd = 175 + Math.random() * 35;
      hw = 17;
      hh = 26;
      color = '#ec4899';
    }

    const x = this.lanes[laneIdx];
    this.traffic.push({
      cls,
      x,
      targetX: x,
      nextX: null,
      weaveDir: 0,
      weaveTimer: 1.0 + Math.random() * 1.0,
      y: -70,
      spd,
      hw,
      hh,
      color,
      overtaken: false,
    });

    // Higher levels occasionally add a second vehicle in another non-adjacent or staggered lane (always leaving >= 1 clear lane)
    if (this.level >= 5 && Math.random() < Math.min(0.65, 0.15 + this.level * 0.018)) {
      const otherIdx = (laneIdx + 2) % 4;
      this.traffic.push({
        cls: 'sedan',
        x: this.lanes[otherIdx],
        targetX: this.lanes[otherIdx],
        nextX: null,
        weaveDir: 0,
        weaveTimer: 2,
        y: -135,
        spd: 140 + Math.random() * 25,
        hw: 18,
        hh: 28,
        color: '#818cf8',
        overtaken: false,
      });
    }
  }

  spawnHazard() {
    const laneIdx = Math.floor(Math.random() * 4);
    const roll = Math.random();
    let kind = 'barrier';
    let hw = 24;
    let hh = 12;
    if (roll > 0.65 && this.level >= 3) {
      kind = 'drone';
      hw = 22;
      hh = 14;
    } else if (roll > 0.38) {
      kind = 'cones';
      hw = 20;
      hh = 12;
    }
    this.hazards.push({
      kind,
      x: this.lanes[laneIdx],
      y: -50,
      hw,
      hh,
      phase: Math.random() * Math.PI * 2,
    });
  }

  handleCollision(hitX, isHeavy) {
    if (this.invulnTimer > 0) return true;

    const dmg = isHeavy ? 2 : 1;
    this.hull = Math.max(0, this.hull - dmg);
    this.invulnTimer = 1.1;
    this.overtakeCombo = 0;
    this.speed = Math.max(this.minSpeed, this.speed * 0.62);

    // Bounce laterally away from obstacle
    const pushDir = this.px >= hitX ? 1 : -1;
    this.px = Math.max(this.roadLeft + 26, Math.min(this.roadRight - 26, this.px + pushDir * 28));

    this.fx.burst(this.px, this.py, { count: 22, colors: ['#ef4444', '#facc15', '#ffffff'], speed: 220 });
    this.fx.shake(isHeavy ? 10 : 6, 0.25);

    if (this.hull <= 0) {
      this.sound?.explosion?.();
      this.failGame();
      return false;
    }

    this.sound?.impact?.();
    this.fx.floatText(this.px, this.py - 36, `HULL -${dmg}!`, '#ef4444', 18);
    return true;
  }

  computeStars() {
    let score = 0;
    if (this.hull >= 3) score += 2;
    else if (this.hull === 2) score += 1;

    if (this.trapsCleared >= this.totalTraps) score += 2;
    else if (this.trapsCleared >= 1) score += 1;

    if (this.maxOvertakeCombo >= 3 || this.overtakesCount >= 4) score += 1;
    if (this.timeLeft > this.maxTime * 0.25) score += 1;

    if (score >= 5) return 3;
    if (score >= 3) return 2;
    return 1;
  }

  draw(ctx) {
    const w = this.W;
    const h = this.H;
    const d = this.district;

    // Camera perspective framing
    ctx.save();
    if (this.camMode === 'pursuit') {
      const zoom = 1 + Math.min(0.055, (this.speed / this.nitroMaxSpeed) * 0.055);
      ctx.translate(w * 0.5, h * 0.58);
      ctx.scale(zoom, zoom);
      ctx.translate(-w * 0.5, -h * 0.58);
    }

    // 1. Cyber sky & distant neon grid
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, d.skyTop);
    skyGrad.addColorStop(1, d.skyBot);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);
    drawNeonGrid(ctx, w, h, 70, d.lane, this.dist * 0.06);

    // 2. 3D-angled Neon Tunnel Side Walls & Ceiling Gantries
    this.drawTunnelWalls(ctx, w, h, d);

    // 3. Asphalt Roadbed with non-repetitive grain & curved lane dashes
    this.drawRoadSurface(ctx, h, d);

    // 4. Skidmarks
    for (const s of this.skidmarks) {
      ctx.fillStyle = `rgba(10, 12, 20, ${Math.min(0.65, s.life * 0.7)})`;
      ctx.fillRect(s.x1 + this.curveAtY(s.y) - 3, s.y, 5, 14);
      ctx.fillRect(s.x2 + this.curveAtY(s.y) - 2, s.y, 5, 14);
    }

    // 5. Cryo Recharge Strips
    for (const c of this.cryoStrips) {
      if (!c.used) this.drawCryoStrip(ctx, c.x + this.curveAtY(c.y), c.y);
    }

    // 6. Speed-Trap Gates & Finish Arch
    for (const trap of this.speedTraps) {
      const dy = (trap.dist - this.dist) / 0.34;
      const trapY = this.py - dy;
      if (trapY > -80 && trapY < h + 60) {
        this.drawSpeedTrapGate(ctx, trap, trapY);
      }
    }

    const finishDy = (this.targetDist - this.dist) / 0.34;
    const finishY = this.py - finishDy;
    if (finishY > -90 && finishY < h + 60) {
      this.drawFinishArch(ctx, finishY);
    }

    // 7. Hazards & AI Traffic
    for (const hz of this.hazards) {
      this.drawHazard(ctx, hz, hz.x + this.curveAtY(hz.y), hz.y);
    }
    for (const t of this.traffic) {
      this.drawTrafficCar(ctx, t, t.x + this.curveAtY(t.y), t.y);
    }

    // 8. Boss Rival (if on screen)
    if (this.boss) {
      const bossDy = (this.boss.dist - this.dist) / 0.34;
      const bossY = this.py - bossDy;
      if (bossY > -80 && bossY < h + 80) {
        this.drawHypercar(ctx, this.boss.x + this.curveAtY(bossY), bossY, {
          bodyTop: '#f43f5e',
          bodyBot: '#881337',
          rim: '#fda4af',
          tilt: 0,
          nitro: true,
          sweetSpot: false,
          overheated: false,
          braking: false,
          label: 'BOSS',
        });
      }
    }

    // 9. Player Hypercar
    const blinkHide = this.invulnTimer > 0 && Math.floor(this.invulnTimer * 18) % 2 === 0;
    if (!blinkHide) {
      const ctrl = this.readControlsNoSideEffect();
      this.drawHypercar(ctx, this.px + this.curveAtY(this.py), this.py, {
        bodyTop: this.overheated ? '#f97316' : '#a855f7',
        bodyBot: this.overheated ? '#7c2d12' : '#3b0764',
        rim: this.sweetSpotActive ? '#facc15' : d.accent,
        tilt: this.steerTilt + this.driftAngle,
        nitro: ctrl.nitro && !this.overheated,
        sweetSpot: this.sweetSpotActive,
        overheated: this.overheated,
        braking: ctrl.brake,
      });
    }

    // 10. Overhead Tunnel Ceiling Gantries (drawn over road for 3D depth)
    this.drawOverheadGantries(ctx, d);

    // 11. Peripheral Speed Lines
    for (const sl of this.speedLines) {
      ctx.strokeStyle = `rgba(224, 242, 254, ${Math.min(0.45, sl.life)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sl.x, sl.y);
      ctx.lineTo(sl.x, sl.y + sl.len);
      ctx.stroke();
    }

    ctx.restore();

    // 12. Glassmorphic Racing HUD & Touch Controls
    this.drawRacingHud(ctx, w, h, d);
    this.drawTouchControls(ctx);
  }

  readControlsNoSideEffect() {
    const tc = this.touchControls;
    return {
      nitro: this.input.isDown('Space') || tc.nitro,
      brake: this.input.anyDown(['KeyS', 'ArrowDown']) || tc.brake,
    };
  }

  drawTunnelWalls(ctx, w, h, d) {
    const ribScroll = (this.dist * 10) % 90;
    for (let y = -90 + ribScroll; y < h + 90; y += 90) {
      const cx = this.curveAtY(y);
      const lx = this.roadLeft + cx;
      const rx = this.roadRight + cx;

      // Left angled wall panel
      ctx.fillStyle = d.wallDark;
      ctx.beginPath();
      ctx.moveTo(0, y - 45);
      ctx.lineTo(lx - 14, y);
      ctx.lineTo(lx - 14, y + 60);
      ctx.lineTo(0, y + 35);
      ctx.closePath();
      ctx.fill();

      // Right angled wall panel
      ctx.beginPath();
      ctx.moveTo(w, y - 45);
      ctx.lineTo(rx + 14, y);
      ctx.lineTo(rx + 14, y + 60);
      ctx.lineTo(w, y + 35);
      ctx.closePath();
      ctx.fill();

      // Neon wall strips
      ctx.strokeStyle = d.wallNeon;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(lx - 14, y + 18);
      ctx.moveTo(w, y);
      ctx.lineTo(rx + 14, y + 18);
      ctx.stroke();
    }
  }

  drawRoadSurface(ctx, h, d) {
    // Segmented road strips following curveAtY(y)
    const step = 30;
    for (let y = 0; y < h; y += step) {
      const c1 = this.curveAtY(y);
      const c2 = this.curveAtY(y + step);
      ctx.fillStyle = Math.floor((y + this.dist * 8) / 60) % 2 === 0 ? d.asphalt : d.asphaltAlt;
      ctx.beginPath();
      ctx.moveTo(this.roadLeft + c1, y);
      ctx.lineTo(this.roadRight + c1, y);
      ctx.lineTo(this.roadRight + c2, y + step + 1);
      ctx.lineTo(this.roadLeft + c2, y + step + 1);
      ctx.closePath();
      ctx.fill();

      // Glowing neon curbs
      ctx.fillStyle = d.wallNeon;
      ctx.fillRect(this.roadLeft + c1 - 5, y, 5, step + 1);
      ctx.fillRect(this.roadRight + c1, y, 5, step + 1);
    }

    // Subtle tyre wear tracks & scrolling lane dividers
    const dashScroll = (this.dist * 12) % 48;
    ctx.strokeStyle = d.lane;
    ctx.lineWidth = 2.5;
    for (const lx of this.laneDividers) {
      for (let y = -48 + dashScroll; y < h; y += 48) {
        const c1 = this.curveAtY(y);
        const c2 = this.curveAtY(y + 22);
        ctx.beginPath();
        ctx.moveTo(lx + c1, y);
        ctx.lineTo(lx + c2, y + 22);
        ctx.stroke();
      }
    }
  }

  drawOverheadGantries(ctx, d) {
    const scroll = (this.dist * 9) % 220;
    for (let y = -40 + scroll; y < this.H + 40; y += 220) {
      const cx = this.curveAtY(y);
      const lx = this.roadLeft + cx - 10;
      const rx = this.roadRight + cx + 10;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.fillRect(lx, y - 6, rx - lx, 10);
      ctx.fillStyle = d.gantry;
      ctx.fillRect(lx + 18, y - 3, rx - lx - 36, 3);
    }
  }

  drawCryoStrip(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(6, 182, 212, 0.25)';
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-24, -36, 48, 72, 8);
    ctx.fill();
    ctx.stroke();

    // Animated chevrons
    const pulse = (this.time * 4) % 1;
    ctx.strokeStyle = '#a5f3fc';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      const cy = i * 18 + pulse * 10 - 5;
      ctx.beginPath();
      ctx.moveTo(-12, cy + 7);
      ctx.lineTo(0, cy - 5);
      ctx.lineTo(12, cy + 7);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawSpeedTrapGate(ctx, trap, y) {
    const cx = this.curveAtY(y);
    const lx = this.roadLeft + cx;
    const rx = this.roadRight + cx;
    const mid = (lx + rx) * 0.5;
    const col = trap.cleared ? '#10b981' : (trap.passed ? '#f59e0b' : '#ec4899');

    ctx.save();
    // Laser beam across road
    ctx.strokeStyle = trap.flashTimer > 0 ? '#ffffff' : col;
    ctx.lineWidth = trap.flashTimer > 0 ? 5 : 2.5;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(lx, y);
    ctx.lineTo(rx, y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Overhead gantry sign
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(mid - 92, y - 34, 184, 24, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 12px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`SPEED TRAP • ${trap.targetKmh} KM/H`, mid, y - 18);
    ctx.restore();
  }

  drawFinishArch(ctx, y) {
    const cx = this.curveAtY(y);
    const lx = this.roadLeft + cx;
    const rx = this.roadRight + cx;
    const sq = 16;
    ctx.save();
    for (let x = lx; x < rx; x += sq) {
      const idx = Math.floor((x - lx) / sq);
      ctx.fillStyle = idx % 2 === 0 ? '#ffffff' : '#0f172a';
      ctx.fillRect(x, y - 8, sq, 8);
      ctx.fillStyle = idx % 2 === 0 ? '#0f172a' : '#ffffff';
      ctx.fillRect(x, y, sq, 8);
    }
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.strokeRect(lx - 4, y - 10, rx - lx + 8, 20);
    ctx.fillStyle = '#facc15';
    ctx.font = '900 14px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FINISH ARCH', (lx + rx) * 0.5, y - 16);
    ctx.restore();
  }

  drawHazard(ctx, hz, x, y) {
    ctx.save();
    ctx.translate(x, y);
    if (hz.kind === 'barrier') {
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-24, -12, 48, 24, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      for (let sx = -18; sx <= 10; sx += 14) {
        ctx.fillRect(sx, -8, 8, 16);
      }
    } else if (hz.kind === 'cones') {
      for (const ox of [-13, 0, 13]) {
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(ox, -11);
        ctx.lineTo(ox + 8, 9);
        ctx.lineTo(ox - 8, 9);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ox - 4, -1, 8, 3);
      }
    } else {
      // Sweeping laser drone
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawTrafficCar(ctx, t, x, y) {
    ctx.save();
    ctx.translate(x, y);
    const w = t.hw * 2;
    const h = t.hh * 2;

    // Tyres
    ctx.fillStyle = '#020617';
    ctx.fillRect(-t.hw - 3, -t.hh + 6, 4, 12);
    ctx.fillRect(t.hw - 1, -t.hh + 6, 4, 12);
    ctx.fillRect(-t.hw - 3, t.hh - 18, 4, 12);
    ctx.fillRect(t.hw - 1, t.hh - 18, 4, 12);

    // Body
    const g = ctx.createLinearGradient(0, -t.hh, 0, t.hh);
    g.addColorStop(0, t.color);
    g.addColorStop(1, '#0f172a');
    ctx.fillStyle = g;
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-t.hw, -t.hh, w, h, t.cls === 'truck' ? 4 : 8);
    ctx.fill();
    ctx.stroke();

    // Windshield & taillights
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.roundRect(-t.hw + 4, -t.hh + 10, w - 8, t.cls === 'truck' ? 14 : 20, 4);
    ctx.fill();

    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-t.hw + 3, t.hh - 4, 8, 3);
    ctx.fillRect(t.hw - 11, t.hh - 4, 8, 3);

    // Telegraphing turn blinker for lane-weaving coupes
    if (t.cls === 'coupe' && t.weaveDir !== 0 && Math.floor(this.time * 12) % 2 === 0) {
      ctx.fillStyle = '#facc15';
      const bx = t.weaveDir > 0 ? t.hw - 5 : -t.hw;
      ctx.fillRect(bx, -t.hh + 4, 5, 8);
    }
    ctx.restore();
  }

  drawHypercar(ctx, x, y, opts) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(opts.tilt);

    // Dual piercing headlight cones
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const cone = ctx.createLinearGradient(0, -28, 0, -140);
    cone.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
    cone.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(-14, -26);
    ctx.lineTo(-34, -140);
    ctx.lineTo(34, -140);
    ctx.lineTo(14, -26);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 4 Protruding Tyres (front wheels pivot with tilt)
    ctx.fillStyle = '#020617';
    for (const [wx, wy, front] of [[-19, -16, true], [15, -16, true], [-19, 11, false], [15, 11, false]]) {
      ctx.save();
      ctx.translate(wx + 2, wy + 6);
      if (front) ctx.rotate(opts.tilt * 0.8);
      ctx.fillRect(-2.5, -6, 5, 12);
      ctx.restore();
    }

    // Sculpted Hypercar Chassis
    const bodyGrad = ctx.createLinearGradient(0, -28, 0, 28);
    bodyGrad.addColorStop(0, opts.bodyTop);
    bodyGrad.addColorStop(1, opts.bodyBot);
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = opts.rim;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-17, -28, 34, 56, 9);
    ctx.fill();
    ctx.stroke();

    // Tinted Cockpit Canopy
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.roundRect(-11, -12, 22, 24, 5);
    ctx.fill();

    // Headlights & Brake/Taillights
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(-13, -28, 7, 4);
    ctx.fillRect(6, -28, 7, 4);
    ctx.fillStyle = opts.braking ? '#ff1e42' : '#991b1b';
    ctx.fillRect(-13, 25, 9, 4);
    ctx.fillRect(4, 25, 9, 4);

    // Exhaust Plasma Flames
    if (opts.nitro) {
      const flameLen = 14 + Math.random() * 10;
      ctx.fillStyle = opts.sweetSpot ? '#facc15' : '#22d3ee';
      ctx.beginPath();
      ctx.moveTo(-11, 28);
      ctx.lineTo(-8, 28 + flameLen);
      ctx.lineTo(-5, 28);
      ctx.moveTo(5, 28);
      ctx.lineTo(8, 28 + flameLen);
      ctx.lineTo(11, 28);
      ctx.fill();
    }

    if (opts.label) {
      ctx.fillStyle = '#f43f5e';
      ctx.font = '800 11px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(opts.label, 0, -35);
    }

    ctx.restore();
  }

  drawRacingHud(ctx, w, h, d) {
    const kmh = this.speedToKmh(this.speed);
    const pct = Math.min(100, Math.round((this.dist / this.targetDist) * 100));

    drawGlassHud(ctx, w, `STG ${this.level} • ${d.name.toUpperCase()}`, [
      { text: `${this.objective.label}`, color: d.accent },
      { text: `${kmh} KM/H`, color: this.sweetSpotActive ? '#facc15' : '#38bdf8' },
      { text: `TIME ${Math.ceil(this.timeLeft)}s`, color: this.timeLeft < 10 ? '#ef4444' : '#e2e8f0' },
      { text: `TRAPS ${this.trapsCleared}/${this.totalTraps}`, color: '#34d399' },
    ], `CAM: ${this.camMode.toUpperCase()} [C]`);

    // Left panel: Hull Pips + Boost-Heat Gauge (with Sweet Spot 65-90%)
    ctx.save();
    ctx.fillStyle = 'rgba(10, 15, 30, 0.78)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(16, 62, 194, 96, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 11px Inter, system-ui, sans-serif';
    ctx.fillText('HULL INTEGRITY', 26, 80);
    for (let i = 0; i < this.maxHull; i++) {
      ctx.fillStyle = i < this.hull ? '#10b981' : 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.roundRect(26 + i * 56, 86, 48, 10, 4);
      ctx.fill();
    }

    ctx.fillStyle = this.overheated ? '#ef4444' : (this.sweetSpotActive ? '#facc15' : '#a855f7');
    ctx.fillText(
      this.overheated ? `OVERHEAT ${this.overheatTimer.toFixed(1)}s` : (this.sweetSpotActive ? 'NITRO SWEET SPOT +25%' : `BOOST HEAT ${Math.round(this.heat)}%`),
      26,
      116
    );
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(26, 124, 174, 12);
    // Sweet spot zone highlight (65%-90%)
    ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
    ctx.fillRect(26 + 174 * 0.65, 122, 174 * 0.25, 16);
    ctx.fillStyle = this.overheated ? '#ef4444' : (this.sweetSpotActive ? '#facc15' : '#22d3ee');
    ctx.fillRect(26, 124, 174 * (this.heat / 100), 12);

    if (this.overtakeCombo > 0) {
      ctx.fillStyle = '#facc15';
      ctx.font = '800 12px Inter, system-ui, sans-serif';
      ctx.fillText(`OVERTAKE COMBO x${this.overtakeCombo}`, 26, 150);
    }

    // Right panel: Stage Progress & Boss Gap + CAM toggle button
    ctx.fillStyle = 'rgba(10, 15, 30, 0.78)';
    ctx.beginPath();
    ctx.roundRect(750, 62, 194, 88, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 11px Inter, system-ui, sans-serif';
    ctx.fillText(`STAGE PROGRESS ${pct}%`, 762, 80);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(762, 88, 100, 10);
    ctx.fillStyle = d.accent;
    ctx.fillRect(762, 88, pct, 10);

    // Clickable CAM button
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.strokeStyle = '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(872, 68, 66, 36, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.textAlign = 'center';
    ctx.font = '800 11px Inter, system-ui, sans-serif';
    ctx.fillText('CAM [C]', 905, 90);
    ctx.textAlign = 'left';

    if (this.boss) {
      const gap = Math.round(this.dist - this.boss.dist);
      ctx.fillStyle = gap >= 0 ? '#34d399' : '#f43f5e';
      ctx.font = '800 12px Inter, system-ui, sans-serif';
      ctx.fillText(`BOSS GAP: ${gap >= 0 ? '+' : ''}${gap}m`, 762, 122);
    } else {
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '700 11px Inter, system-ui, sans-serif';
      ctx.fillText(`DIST: ${Math.round(this.dist)}/${this.targetDist}m`, 762, 122);
    }

    // 6-gear RPM bar
    const gear = Math.min(6, Math.max(1, Math.ceil((kmh / 360) * 6)));
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`GEAR ${gear}`, 762, 140);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(816, 132, 118, 8);
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(816, 132, 118 * Math.min(1, (kmh % 65) / 65 + 0.25), 8);

    ctx.restore();
  }

  drawTouchControls(ctx) {
    ctx.save();
    for (const b of this.getTouchButtons()) {
      ctx.fillStyle = 'rgba(10, 15, 30, 0.52)';
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 13px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.label, b.x + b.w * 0.5, b.y + b.h * 0.5);
    }
    ctx.restore();
  }
}

export default NitroDashMidnight;
