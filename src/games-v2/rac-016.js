import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

const TIERS = [
  {
    name: 'Rustbelt Warmup',
    sky: ['#1e1b4b', '#7c2d12', '#f59e0b'],
    sun: { x: 780, y: 118, r: 42, core: 'rgba(255,245,200,0.95)', glow: 'rgba(255,180,90,0.42)', disc: '#fef08a' },
    stars: 0,
    clouds: 4,
    hills: ['#292524', '#44403c'],
    earthTop: '#78350f',
    earthBot: '#292524',
    accent: '#f59e0b',
    hull: 4,
    bossName: 'Rusty Pete',
  },
  {
    name: 'Crushed-Bus Yard',
    sky: ['#3b0764', '#9a3412', '#fb923c'],
    sun: { x: 740, y: 126, r: 44, core: 'rgba(255,237,213,0.95)', glow: 'rgba(251,146,60,0.45)', disc: '#fed7aa' },
    stars: 6,
    clouds: 5,
    hills: ['#312e81', '#4c1d95'],
    earthTop: '#713f12',
    earthBot: '#1c1917',
    accent: '#fb923c',
    hull: 4,
    bossName: 'Schoolbus Sid',
  },
  {
    name: 'Flaming Hoop Circuit',
    sky: ['#450a0a', '#b91c1c', '#f59e0b'],
    sun: { x: 790, y: 112, r: 46, core: 'rgba(254,240,138,0.96)', glow: 'rgba(239,68,68,0.45)', disc: '#fde047' },
    stars: 10,
    clouds: 3,
    hills: ['#451a03', '#292524'],
    earthTop: '#57534e',
    earthBot: '#1c1917',
    accent: '#ef4444',
    hull: 3,
    bossName: 'Ringmaster Blaze',
  },
  {
    name: 'Twin-Spine Scrapyard',
    sky: ['#1e1b4b', '#581c87', '#e11d48'],
    sun: { x: 760, y: 132, r: 40, core: 'rgba(253,164,175,0.92)', glow: 'rgba(225,29,72,0.4)', disc: '#fda4af' },
    stars: 18,
    clouds: 4,
    hills: ['#1e1b4b', '#312e81'],
    earthTop: '#475569',
    earthBot: '#0f172a',
    accent: '#f43f5e',
    hull: 3,
    bossName: 'Viper Torque',
  },
  {
    name: 'Mega-Gap Foundry',
    sky: ['#18181b', '#7f1d1d', '#ea580c'],
    sun: { x: 720, y: 140, r: 48, core: 'rgba(254,215,170,0.95)', glow: 'rgba(234,88,12,0.5)', disc: '#fdba74' },
    stars: 12,
    clouds: 2,
    hills: ['#27272a', '#3f3f46'],
    earthTop: '#334155',
    earthBot: '#090d16',
    accent: '#f97316',
    hull: 3,
    bossName: 'Furnace Jack',
  },
  {
    name: 'Daredevil Night Finale',
    sky: ['#020617', '#0f172a', '#1e293b'],
    sun: { x: 800, y: 98, r: 34, core: 'rgba(224,242,254,0.95)', glow: 'rgba(56,189,248,0.32)', disc: '#e0f2fe' },
    stars: 48,
    clouds: 2,
    hills: ['#0f172a', '#1e293b'],
    earthTop: '#334155',
    earthBot: '#020617',
    accent: '#38bdf8',
    hull: 3,
    bossName: 'Apex Daredevil',
  },
];

function wrapAngle(a) {
  let r = (a + Math.PI) % (Math.PI * 2);
  if (r < 0) r += Math.PI * 2;
  return r - Math.PI;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export class StuntFlipGarage extends BaseCanvas2DGame {
  getControls() {
    return 'W/Up: Gas • S/Down: Brake • A/D: Air Flip • Space: Boost • Shift: Stabilize • C: Cam • P: Pause • R: Restart';
  }

  setupWorld() {
    const lvl = clamp(this.level || 1, 1, 30);
    const tierIdx = Math.min(TIERS.length - 1, Math.floor((lvl - 1) / 5));
    this.tier = TIERS[tierIdx];
    this.tierIdx = tierIdx;

    // Level-scaled physics & geometry
    const tNorm = (lvl - 1) / 29;
    this.baseGroundY = 400;
    this.rampWidth = 130;
    this.rampSlope = 0.75 + tNorm * 0.50; // 0.75 to 1.25
    this.rampHeight = this.rampWidth * this.rampSlope;
    this.gapWidth = lvl >= 4 ? Math.round(84 + (lvl - 4) * 5.2) : 0; // 0 on L1-3, 84..219px on L4-30
    this.landingWidth = 152;
    this.runwayEnd = 220 + (lvl >= 12 ? 40 : 0);
    this.rampPeakX = this.runwayEnd + this.rampWidth;
    this.landingStartX = this.rampPeakX + this.gapWidth;
    this.landingEndX = this.landingStartX + this.landingWidth;
    this.segLen = this.landingEndX + 180;
    this.hasBoostPads = lvl >= 12;

    this.gravity = 520 + (lvl - 1) * 3.8;
    this.maxSpeed = 435 + (lvl - 1) * 4.2;
    this.windX = lvl >= 16 ? Math.sin(lvl * 1.3) * (10 + (lvl - 16) * 0.9) : 0;

    // Objective & Boss Duel scaling
    this.isBossStage = lvl % 5 === 0;
    this.targetScore = 1500 + lvl * 300;
    this.timeLeft = 65 + Math.floor((lvl - 1) * 0.7);
    this.totalTime = this.timeLeft;

    if (this.isBossStage) {
      this.mode = 'BOSS DUEL';
      this.rivalScore = 0;
      this.rivalTarget = Math.round(this.targetScore * 0.96);
      this.rivalPace = this.rivalTarget / (this.totalTime * 0.86);
    } else {
      const m = lvl % 4;
      if (m === 2) {
        this.mode = 'HOOP RUSH';
        this.targetHoops = 2 + Math.floor(lvl / 6);
      } else if (m === 3) {
        this.mode = 'CLEAN STREAK';
        this.targetCombo = Math.min(5, 2 + Math.floor(lvl / 8));
      } else if (m === 0 && this.gapWidth > 0) {
        this.mode = 'MEGA-GAP LAUNCH';
        this.targetGaps = 2 + Math.floor(lvl / 7);
      } else {
        this.mode = 'SCORE TRIAL';
      }
    }

    // Vehicle state
    this.time = 0;
    this.x = 110;
    this.y = this.baseGroundY;
    this.vx = 0;
    this.vy = 0;
    this.ang = 0;
    this.angVel = 0;
    this.airRot = 0;
    this.grounded = true;
    this.wheelRot = 0;
    this.suspComp = 0; // -0.5 extend to +1.0 compress
    this.suspVel = 0;

    // Stunt & progression counters
    this.flips = 0;
    this.combo = 1;
    this.bestCombo = 1;
    this.hoopsCleared = 0;
    this.gapsCleared = 0;
    this.hullMax = this.tier.hull;
    this.hull = this.hullMax;
    this.fuel = 100;
    this.boosting = false;
    this.stabilizing = false;
    this.hitStop = 0;
    this.invulnTimer = 0;
    this.lastBoostSeg = -1;
    this.lastGapSeg = -1;
    this.takeoffSeg = -1;

    // Camera
    this.camMode = 'dynamic';
    this.camScale = 1;
    this.camX = this.x - 240;
    this.camY = 0;

    // Dynamic world entities & FX pools
    this.hoops = [];
    this.generatedSeg = -1;
    this.skidmarks = [];
    this.hoopX = 480;
    this.hoopY = 230;
    this._ensureSegmentsAhead(this.x + 2200);

    // Touch / pointer state
    this.touchMap = new Map();
    this._camBtnWasDown = false;
    this._bindTouchControls();
    this.touchButtons = this._buildTouchButtons();
  }

  _buildTouchButtons() {
    // All buttons >= 54px (well above 40px minimum tap target)
    return [
      { id: 'flipl', label: 'FLIP L', x: 18, y: 468, w: 68, h: 54, col: '#38bdf8' },
      { id: 'flipr', label: 'FLIP R', x: 94, y: 468, w: 68, h: 54, col: '#38bdf8' },
      { id: 'stab', label: 'STAB', x: 170, y: 468, w: 64, h: 54, col: '#a855f7' },
      { id: 'boost', label: 'BOOST', x: 726, y: 468, w: 70, h: 54, col: '#f97316' },
      { id: 'brake', label: 'BRK', x: 804, y: 468, w: 64, h: 54, col: '#ef4444' },
      { id: 'gas', label: 'GAS', x: 876, y: 468, w: 66, h: 54, col: '#4ade80' },
      { id: 'cam', label: 'CAM', x: 884, y: 66, w: 58, h: 42, col: '#94a3b8' },
    ];
  }

  _bindTouchControls() {
    this._removeTouchListeners();
    if (!this.canvas) return;

    const toVirtual = (clientX, clientY) => {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return { x: -1, y: -1 };
      return {
        x: ((clientX - rect.left) / rect.width) * this.W,
        y: ((clientY - rect.top) / rect.height) * this.H,
      };
    };

    const syncTouches = (e) => {
      this.touchMap.clear();
      for (let i = 0; i < e.touches.length; i++) {
        const t = e.touches[i];
        this.touchMap.set(t.identifier, toVirtual(t.clientX, t.clientY));
      }
    };

    this._onTouchStart = (e) => {
      syncTouches(e);
    };
    this._onTouchMove = (e) => {
      syncTouches(e);
    };
    this._onTouchEnd = (e) => {
      syncTouches(e);
    };

    this.canvas.addEventListener('touchstart', this._onTouchStart, { passive: true });
    this.canvas.addEventListener('touchmove', this._onTouchMove, { passive: true });
    this.canvas.addEventListener('touchend', this._onTouchEnd, { passive: true });
    this.canvas.addEventListener('touchcancel', this._onTouchEnd, { passive: true });
  }

  _removeTouchListeners() {
    if (!this.canvas) return;
    if (this._onTouchStart) this.canvas.removeEventListener('touchstart', this._onTouchStart);
    if (this._onTouchMove) this.canvas.removeEventListener('touchmove', this._onTouchMove);
    if (this._onTouchEnd) {
      this.canvas.removeEventListener('touchend', this._onTouchEnd);
      this.canvas.removeEventListener('touchcancel', this._onTouchEnd);
    }
    this._onTouchStart = null;
    this._onTouchMove = null;
    this._onTouchEnd = null;
  }

  teardown() {
    this._removeTouchListeners();
    super.teardown();
  }

  _getActiveTouchState() {
    const active = { gas: false, brake: false, flipl: false, flipr: false, boost: false, stab: false, cam: false };
    const points = [];
    if (this.touchMap && this.touchMap.size > 0) {
      for (const pt of this.touchMap.values()) points.push(pt);
    } else if (this.input?.pointer?.down) {
      points.push({ x: this.input.pointer.x, y: this.input.pointer.y });
    }
    for (const pt of points) {
      for (const btn of this.touchButtons) {
        if (pt.x >= btn.x && pt.x <= btn.x + btn.w && pt.y >= btn.y && pt.y <= btn.y + btn.h) {
          active[btn.id] = true;
        }
      }
    }
    return active;
  }

  _segRx(x) {
    return ((x % this.segLen) + this.segLen) % this.segLen;
  }

  isPit(x) {
    if (this.gapWidth <= 0) return false;
    const rx = this._segRx(x);
    return rx > this.rampPeakX + 4 && rx < this.landingStartX - 4;
  }

  isBoostPad(x) {
    if (!this.hasBoostPads) return false;
    const rx = this._segRx(x);
    return rx >= this.runwayEnd - 105 && rx <= this.runwayEnd - 22;
  }

  groundY(x) {
    const rx = this._segRx(x);
    if (rx <= this.runwayEnd) return this.baseGroundY;
    if (rx <= this.rampPeakX) {
      return this.baseGroundY - (rx - this.runwayEnd) * this.rampSlope;
    }
    if (rx < this.landingStartX) {
      // Pit floor (levels >= 4) or smooth bridge (levels 1-3)
      if (this.gapWidth > 0) return 510;
      return this.baseGroundY;
    }
    if (rx <= this.landingEndX) {
      const deckTop = this.baseGroundY - this.rampHeight * 0.52;
      const t = (rx - this.landingStartX) / this.landingWidth;
      return deckTop + t * (this.baseGroundY - deckTop);
    }
    return this.baseGroundY;
  }

  groundSlope(x) {
    const rx = this._segRx(x);
    if (rx > this.runwayEnd && rx <= this.rampPeakX) {
      return Math.atan(-this.rampSlope);
    }
    if (rx >= this.landingStartX && rx <= this.landingEndX) {
      const drop = this.rampHeight * 0.52;
      return Math.atan(drop / this.landingWidth);
    }
    return 0;
  }

  _ensureSegmentsAhead(targetX) {
    const neededSeg = Math.floor(targetX / this.segLen) + 1;
    const lvl = clamp(this.level || 1, 1, 30);
    while (this.generatedSeg < neededSeg) {
      this.generatedSeg++;
      const segIdx = this.generatedSeg;
      if (segIdx < 0) continue;
      const segStart = segIdx * this.segLen;
      const baseHoopX = segStart + this.rampPeakX + Math.max(110, this.gapWidth * 0.5 + 75);
      const radius = Math.max(34, 46 - lvl * 0.35);
      const oscAmp = lvl >= 11 ? Math.min(42, 16 + (lvl - 11) * 1.4) : 0;
      const oscSpeed = 1.8 + lvl * 0.07;
      const baseY = clamp(this.baseGroundY - this.rampHeight - 88 - ((segIdx * 37) % 55), 115, 255);

      this.hoops.push({
        segIdx,
        x: baseHoopX,
        baseY,
        y: baseY,
        r: radius,
        oscAmp,
        oscSpeed,
        phase: segIdx * 1.4,
        passed: false,
        flashTimer: 0,
      });

      // Twin-ring hoops on higher stages
      if (lvl >= 8 && (segIdx % 2 === 1 || lvl >= 16)) {
        const secondX = baseHoopX + 125;
        const secondY = clamp(baseY - 36, 105, 235);
        this.hoops.push({
          segIdx,
          x: secondX,
          baseY: secondY,
          y: secondY,
          r: Math.max(32, radius - 3),
          oscAmp: oscAmp * 0.8,
          oscSpeed: oscSpeed * 1.15,
          phase: segIdx * 1.4 + 1.8,
          passed: false,
          flashTimer: 0,
        });
      }

      if (segIdx === 0) {
        this.hoopX = baseHoopX;
        this.hoopY = baseY;
      }
    }

    // Prune far-behind hoops & skidmarks for 60 FPS memory stability
    const pruneX = this.x - 900;
    while (this.hoops.length > 0 && this.hoops[0].x < pruneX) {
      this.hoops.shift();
    }
    while (this.skidmarks.length > 90) {
      this.skidmarks.shift();
    }
  }

  _addSkid(x, y, col = 'rgba(15, 23, 42, 0.55)', w = 10) {
    this.skidmarks.push({ x, y, col, w });
  }

  _applyCrashDamage(reasonText, recoverToLanding = false) {
    if (this.invulnTimer > 0) return;
    this.hull = Math.max(0, this.hull - 1);
    this.combo = 1;
    this.invulnTimer = 0.85;
    this.hitStop = 0.09;
    this.vx *= 0.28;
    const screenX = (this.x - this.camX) * this.camScale;
    const screenY = (this.y - this.camY) * this.camScale;
    this.fx.burst(screenX, screenY - 10, { count: 22, colors: ['#ef4444', '#f97316', '#facc15'], speed: 220, shape: 'spark' });
    this.fx.floatText(screenX, screenY - 54, `${reasonText} -1 HULL`, '#ef4444', 18);
    this.fx.shake(10, 0.26);
    this.sound?.hit?.();

    if (recoverToLanding) {
      const segIdx = Math.floor(this.x / this.segLen);
      this.x = segIdx * this.segLen + this.landingStartX + 26;
      this.y = this.groundY(this.x);
      this.vy = 0;
      this.vx = Math.max(120, this.vx);
      this.ang = this.groundSlope(this.x);
      this.grounded = true;
    }

    if (this.hull <= 0) {
      this.failGame();
    }
  }

  update(dt) {
    if (this.hitStop > 0) {
      this.hitStop = Math.max(0, this.hitStop - dt);
      return;
    }

    this.time += dt;
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);

    const touch = this._getActiveTouchState();
    this.activeTouch = touch;

    // Camera toggle (KeyC or CAM touch button)
    const camTouchEdge = touch.cam && !this._camBtnWasDown;
    this._camBtnWasDown = touch.cam;
    if (this.input.consumePress('KeyC') || camTouchEdge) {
      this.camMode = this.camMode === 'dynamic' ? 'chase' : 'dynamic';
      this.fx.floatText(this.W * 0.5, 92, `CAM: ${this.camMode.toUpperCase()}`, '#38bdf8', 15);
    }

    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']) || touch.gas;
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']) || touch.brake;
    const left = this.input.anyDown(['KeyA', 'ArrowLeft']) || touch.flipl;
    const right = this.input.anyDown(['KeyD', 'ArrowRight']) || touch.flipr;
    const rot = (right ? 1 : 0) - (left ? 1 : 0);
    const boostPressed = this.input.anyDown(['Space']) || touch.boost;
    const stabPressed = this.input.anyDown(['ShiftLeft', 'ShiftRight']) || touch.stab;

    this.boosting = boostPressed && this.fuel > 1;
    this.stabilizing = !this.grounded && stabPressed;

    // Suspension spring-damper recovery
    const suspAccel = -this.suspComp * 95 - this.suspVel * 12;
    this.suspVel += suspAccel * dt;
    this.suspComp = clamp(this.suspComp + this.suspVel * dt, -0.45, 1.0);

    // Fuel recharge
    if (!this.boosting) {
      this.fuel = Math.min(100, this.fuel + (this.grounded ? 14 : 5.5) * dt);
    }

    if (this.grounded) {
      const accel = 310 + (this.level - 1) * 3;
      if (throttle) this.vx = Math.min(this.maxSpeed, this.vx + accel * dt);
      else if (brake) this.vx = Math.max(-95, this.vx - 380 * dt);
      else this.vx = this.vx > 0 ? Math.max(0, this.vx - 85 * dt) : Math.min(0, this.vx + 140 * dt);

      // Ground wheelie trim
      const slope = this.groundSlope(this.x);
      const wheelieOffset = rot * 0.14;
      this.ang += (slope + wheelieOffset - this.ang) * Math.min(1, 14 * dt);
      this.angVel = 0;

      // Boost pad check
      const segIdx = Math.floor(this.x / this.segLen);
      if (this.isBoostPad(this.x) && this.lastBoostSeg !== segIdx) {
        this.lastBoostSeg = segIdx;
        this.vx = Math.min(this.maxSpeed + 95, Math.max(this.vx + 115, 340));
        this.fuel = Math.min(100, this.fuel + 15);
        const sx = (this.x - this.camX) * this.camScale;
        const sy = (this.y - this.camY) * this.camScale;
        this.fx.burst(sx, sy, { count: 14, colors: ['#38bdf8', '#facc15', '#fff'], speed: 190, shape: 'spark' });
        this.fx.floatText(sx, sy - 40, 'NITRO PAD!', '#38bdf8', 16);
        this.sound?.score?.();
      }
    } else {
      // Mid-air torque & Gyro Landing Stabilizer
      if (this.stabilizing) {
        const targetSlope = this.groundSlope(this.x);
        const diff = wrapAngle(targetSlope - this.ang);
        this.angVel *= Math.max(0, 1 - 10 * dt);
        const stabDelta = clamp(diff, -4.5 * dt, 4.5 * dt);
        this.ang += stabDelta;
        this.airRot += stabDelta;
      } else {
        const dAng = rot * 5.8 * dt;
        this.ang += dAng;
        this.airRot += dAng; // Signed net rotation: wiggling A/D cancels out!
      }

      // Subtle wind on higher levels
      if (this.windX !== 0) {
        this.vx = Math.max(40, this.vx + this.windX * dt);
      }

      // Rocket Thruster
      if (this.boosting) {
        this.fuel = Math.max(0, this.fuel - 36 * dt);
        this.vx = Math.min(this.maxSpeed + 125, this.vx + Math.cos(this.ang) * 320 * dt + 140 * dt);
        this.vy += Math.sin(this.ang) * 180 * dt - 150 * dt;
        const sx = (this.x - Math.cos(this.ang) * 26 - this.camX) * this.camScale;
        const sy = (this.y - 14 - Math.sin(this.ang) * 26 - this.camY) * this.camScale;
        this.fx.trail(sx, sy, { color: '#f97316', size: 6, life: 0.22, vx: -120, vy: 20 });
      } else {
        const sx = (this.x - this.camX) * this.camScale;
        const sy = (this.y - 14 - this.camY) * this.camScale;
        this.fx.trail(sx, sy, { color: '#f97316', size: 3.5, life: 0.2 });
      }
    }

    // Grounded Rocket Thruster boost
    if (this.grounded && this.boosting) {
      this.fuel = Math.max(0, this.fuel - 32 * dt);
      this.vx = Math.min(this.maxSpeed + 115, this.vx + 360 * dt);
      const sx = (this.x - 26 - this.camX) * this.camScale;
      const sy = (this.y - 12 - this.camY) * this.camScale;
      this.fx.trail(sx, sy, { color: '#fb923c', size: 5.5, life: 0.2, vx: -140 });
    }

    // Integrate position
    const prevX = this.x;
    this.x += this.vx * dt;
    this.wheelRot += (this.vx * dt) / 10;

    if (this.grounded) {
      this.vy = 0; // Never accumulate gravity while grounded
    } else {
      this.vy += this.gravity * dt;
      this.y += this.vy * dt;
    }

    const prevRx = this._segRx(prevX);
    const currRx = this._segRx(this.x);
    const gy = this.groundY(this.x);

    // Ramp lip launch (always launches cleanly at any positive speed)
    if (this.grounded && prevRx <= this.rampPeakX && currRx > this.rampPeakX && this.vx > 0) {
      this.grounded = false;
      this.vy = -Math.max(115, this.vx * this.rampSlope * 0.92);
      this.airRot = 0;
      this.suspComp = -0.38;
      this.takeoffSeg = Math.floor(prevX / this.segLen);
      const sx = (this.x - this.camX) * this.camScale;
      const sy = (gy - this.camY) * this.camScale;
      this.fx.burst(sx, sy, { count: 14, colors: ['#f97316', '#facc15', '#fff'], speed: 165, shape: 'spark' });
      this._addSkid(this.x - 10, this.groundY(this.x - 10), 'rgba(245, 158, 11, 0.55)', 14);
      this.sound?.jump?.();
    } else if (this.grounded && this.isPit(this.x)) {
      this.grounded = false;
      this.vy = 30;
      this.airRot = 0;
    }

    // Landing & Pit Collision
    if (!this.grounded) {
      if (this.isPit(this.x)) {
        if (this.y >= 442) {
          this._applyCrashDamage('SCRAP PIT!', true);
        }
      } else if (this.y >= gy) {
        this.y = gy;
        this.vy = 0;
        this.grounded = true;
        this.suspComp = 0.88;

        const segIdx = Math.floor(this.x / this.segLen);
        if (this.gapWidth > 0 && this.takeoffSeg === segIdx && this.lastGapSeg !== segIdx && currRx >= this.landingStartX) {
          this.lastGapSeg = segIdx;
          this.gapsCleared++;
        }

        const slope = this.groundSlope(this.x);
        const delta = Math.abs(wrapAngle(this.ang - slope));
        const doneFlips = Math.floor((Math.abs(this.airRot) + 0.001) / 5.24); // >= 300 deg per flip

        const sx = (this.x - this.camX) * this.camScale;
        const sy = (gy - this.camY) * this.camScale;
        this._addSkid(this.x, gy, 'rgba(15, 23, 42, 0.65)', 18);

        if (delta <= 0.42) {
          // Clean or Perfect landing
          const isPerfect = delta <= 0.20;
          const mult = isPerfect ? 1.5 : 1.0;
          if (doneFlips >= 1) {
            this.flips += doneFlips;
            this.combo = Math.min(8, this.combo + 1);
            this.bestCombo = Math.max(this.bestCombo, this.combo);
            const pts = Math.round(doneFlips * 450 * mult * this.combo);
            this.reportScore(this.score + pts);
            const label = isPerfect
              ? `PERFECT ${doneFlips}x FLIP! +${pts} (${this.combo}x)`
              : `${doneFlips}x FLIP! +${pts} (${this.combo}x)`;
            this.fx.burst(sx, sy, { count: isPerfect ? 26 : 18, colors: ['#4ade80', '#facc15', '#fff'], speed: 220 });
            this.fx.floatText(sx, sy - 48, label, isPerfect ? '#facc15' : '#4ade80', 18);
            this.fx.shake(isPerfect ? 7 : 5, 0.16);
            this.sound?.score?.();
          } else if (isPerfect) {
            this.fx.floatText(sx, sy - 36, 'SMOOTH LANDING!', '#4ade80', 14);
          }
          if (isPerfect) {
            this.vx = Math.min(this.maxSpeed + 70, this.vx + 72);
            this.fuel = Math.min(100, this.fuel + 15);
          }
        } else if (delta <= 0.78) {
          // Sloppy bottom-out
          this.vx *= 0.55;
          this._applyCrashDamage('SLOPPY!', false);
        } else {
          // Roof/nose crash
          this._applyCrashDamage('CRASH!', false);
        }
        this.ang = slope;
        this.airRot = 0;
      }
    } else {
      this.y = gy;
    }

    // Generate & update flaming hoops
    this._ensureSegmentsAhead(this.x + 1900);
    for (let i = 0; i < this.hoops.length; i++) {
      const h = this.hoops[i];
      h.y = h.baseY + Math.sin(this.time * h.oscSpeed + h.phase) * h.oscAmp;
      if (h.flashTimer > 0) h.flashTimer = Math.max(0, h.flashTimer - dt);

      if (!h.passed) {
        const dx = this.x - h.x;
        const dy = (this.y - 14) - h.y;
        if (dx * dx + dy * dy <= (h.r + 18) * (h.r + 18)) {
          h.passed = true;
          h.flashTimer = 0.7;
          this.hoopsCleared++;
          this.combo = Math.min(8, this.combo + 1);
          this.bestCombo = Math.max(this.bestCombo, this.combo);
          const pts = 350 * this.combo;
          this.reportScore(this.score + pts);
          this.fuel = Math.min(100, this.fuel + 25);
          const sx = (h.x - this.camX) * this.camScale;
          const sy = (h.y - this.camY) * this.camScale;
          this.fx.burst(sx, sy, { count: 20, colors: ['#4ade80', '#facc15', '#fb923c'], speed: 210 });
          this.fx.ring(sx, sy, { color: '#4ade80', maxRadius: h.r + 22, life: 0.42 });
          this.fx.floatText(sx, sy - 34, `HOOP! +${pts} (${this.combo}x)`, '#facc15', 17);
          this.sound?.score?.();
        }
      }
    }

    // Dynamic Altitude Camera
    const alt = Math.max(0, this.baseGroundY - this.y);
    const targetScale = this.camMode === 'dynamic'
      ? clamp(1.0 - alt * 0.0012 - Math.abs(this.vy) * 0.00018, 0.68, 1.0)
      : 1.04;
    this.camScale += (targetScale - this.camScale) * Math.min(1, 5.5 * dt);

    const viewW = this.W / this.camScale;
    const viewH = this.H / this.camScale;
    const targetCamX = this.x - viewW * 0.27;
    const targetCamY = clamp(this.y - viewH * 0.68, -280, 40);
    this.camX += (targetCamX - this.camX) * Math.min(1, 9 * dt);
    this.camY += (targetCamY - this.camY) * Math.min(1, 6.5 * dt);

    // Boss rival pace & Stage Win / Fail rules
    if (this.isBossStage) {
      this.rivalScore = Math.min(this.rivalTarget, this.rivalScore + this.rivalPace * dt);
    }

    this.timeLeft -= dt;
    const objMet = this._isObjectiveMet();
    if (objMet) {
      const stars = (this.timeLeft > 20 && this.hull === this.hullMax) ? 3 : (this.timeLeft > 8 ? 2 : 1);
      this.finishStage(stars);
    } else if (this.timeLeft <= 0) {
      this.failGame();
    }
  }

  _isObjectiveMet() {
    if (this.score < this.targetScore) return false;
    if (this.isBossStage) return this.score >= this.rivalScore;
    if (this.mode === 'HOOP RUSH') return this.hoopsCleared >= this.targetHoops;
    if (this.mode === 'CLEAN STREAK') return this.bestCombo >= this.targetCombo;
    if (this.mode === 'MEGA-GAP LAUNCH') return this.gapsCleared >= this.targetGaps;
    return true;
  }

  draw(ctx) {
    const w = this.W;
    const h = this.H;
    const tier = this.tier;

    drawSky(ctx, w, h, tier.sky[0], tier.sky[1], tier.sky[2], {
      time: this.time,
      stars: tier.stars,
      sun: tier.sun,
      clouds: tier.clouds,
    });

    drawParallaxHills(ctx, w, h, this.x * 0.14, [
      { color: tier.hills[0], speed: 0.35, baseY: 356, amp: 26, freq: 0.008 },
      { color: tier.hills[1], speed: 0.65, baseY: 404, amp: 15, freq: 0.015 },
    ]);

    this._drawScrapyardBackdrop(ctx, w, h);

    // World Space Transform (with Dynamic Altitude Camera)
    ctx.save();
    ctx.scale(this.camScale, this.camScale);
    ctx.translate(-this.camX, -this.camY);

    const viewLeft = this.camX - 80;
    const viewRight = this.camX + w / this.camScale + 120;

    this._drawTerrain(ctx, viewLeft, viewRight, h + 180);
    this._drawSkidmarks(ctx, viewLeft, viewRight);
    this._drawHoops(ctx, viewLeft, viewRight);
    this._drawTruggy(ctx);

    ctx.restore();

    // Radial speed-lines during Rocket Thruster boost
    if (this.boosting) {
      this._drawSpeedLines(ctx, w, h);
    }

    // Airborne Landing-Angle Pitch Arc
    if (!this.grounded) {
      this._drawPitchArc(ctx);
    }

    this._drawHud(ctx, w, h);
    this._drawTouchOverlay(ctx);
  }

  _drawScrapyardBackdrop(ctx, w, h) {
    ctx.save();
    const scroll = this.x * 0.22;
    const span = 320;
    const first = Math.floor(scroll / span) - 1;
    const count = Math.ceil(w / span) + 3;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.42)';
    for (let i = 0; i < count; i++) {
      const idx = first + i;
      const sx = idx * span - scroll;
      if (idx % 2 === 0) {
        // Overhead scrapyard crane silhouette
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(sx + 40, 390);
        ctx.lineTo(sx + 55, 210);
        ctx.lineTo(sx + 165, 210);
        ctx.stroke();
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx + 150, 210);
        ctx.lineTo(sx + 150, 270);
        ctx.stroke();
      } else {
        // Stacked wreck silhouettes
        ctx.fillRect(sx + 30, 355, 64, 24);
        ctx.fillRect(sx + 42, 335, 48, 20);
      }
    }
    ctx.restore();
  }

  _drawTerrain(ctx, viewLeft, viewRight, bottomY) {
    const firstSeg = Math.floor(viewLeft / this.segLen) - 1;
    const lastSeg = Math.floor(viewRight / this.segLen) + 1;

    // Ground & Ramp Polygon
    const gGrad = ctx.createLinearGradient(0, 280, 0, bottomY);
    gGrad.addColorStop(0, this.tier.earthTop);
    gGrad.addColorStop(1, this.tier.earthBot);
    ctx.fillStyle = gGrad;

    ctx.beginPath();
    ctx.moveTo(viewLeft, bottomY);
    for (let wx = Math.floor(viewLeft / 12) * 12; wx <= viewRight; wx += 12) {
      ctx.lineTo(wx, this.groundY(wx));
    }
    ctx.lineTo(viewRight, bottomY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = this.tier.accent;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Per-segment details: Nitro pads, ramp chevrons, crushed-bus pits, landing-zone stripes
    for (let s = firstSeg; s <= lastSeg; s++) {
      const s0 = s * this.segLen;

      // Nitro Boost Pad (levels >= 12)
      if (this.hasBoostPads) {
        const px = s0 + this.runwayEnd - 105;
        ctx.save();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(px, this.baseGroundY - 6, 83, 6);
        const pulse = 0.55 + 0.45 * Math.sin(this.time * 8);
        ctx.strokeStyle = `rgba(56, 189, 248, ${pulse.toFixed(2)})`;
        ctx.lineWidth = 3;
        for (let c = 0; c < 4; c++) {
          const cx = px + 12 + c * 18;
          ctx.beginPath();
          ctx.moveTo(cx, this.baseGroundY - 5);
          ctx.lineTo(cx + 8, this.baseGroundY - 2.5);
          ctx.lineTo(cx, this.baseGroundY);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Steel Launch Ramp Plating & Warning Chevrons
      const rx0 = s0 + this.runwayEnd;
      const rx1 = s0 + this.rampPeakX;
      const ry0 = this.baseGroundY;
      const ry1 = this.baseGroundY - this.rampHeight;
      ctx.save();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(rx0, ry0);
      ctx.lineTo(rx1, ry1);
      ctx.stroke();
      // Warning tip
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(rx1 - 24, ry1 + 24 * this.rampSlope);
      ctx.lineTo(rx1, ry1);
      ctx.stroke();
      ctx.restore();

      // Crushed-Bus Scrap Pit (levels >= 4)
      if (this.gapWidth > 0) {
        const gx0 = rx1 + 6;
        const gw = this.gapWidth - 12;
        ctx.save();
        // Pit glow
        const pGrad = ctx.createLinearGradient(0, 430, 0, 510);
        pGrad.addColorStop(0, 'rgba(239, 68, 68, 0)');
        pGrad.addColorStop(1, 'rgba(249, 115, 22, 0.55)');
        ctx.fillStyle = pGrad;
        ctx.fillRect(gx0, 420, gw, 90);

        // Crushed school-bus prop in the pit
        const busW = Math.min(gw - 10, 76);
        if (busW > 24) {
          const bx = gx0 + (gw - busW) * 0.5;
          drawBevelBlock(ctx, bx, 456, busW, 30, '#eab308', '#a16207', 5, '#fef08a');
          ctx.fillStyle = '#0f172a';
          for (let wIdx = 0; wIdx < 3; wIdx++) {
            const wx = bx + 8 + wIdx * (busW * 0.28);
            if (wx + 10 < bx + busW) ctx.fillRect(wx, 463, 10, 9);
          }
        }
        ctx.restore();
      }

      // Landing-Zone Stripes (Green/Amber/Red) on downslope deck
      const lx0 = s0 + this.landingStartX;
      const lx1 = s0 + this.landingEndX;
      const ly0 = this.baseGroundY - this.rampHeight * 0.52;
      const ly1 = this.baseGroundY;
      ctx.save();
      ctx.lineWidth = 6;
      const midX = lx0 + (lx1 - lx0) * 0.65;
      const midY = ly0 + (ly1 - ly0) * 0.65;
      ctx.strokeStyle = '#4ade80';
      ctx.beginPath(); ctx.moveTo(lx0, ly0); ctx.lineTo(midX, midY); ctx.stroke();
      ctx.strokeStyle = '#facc15';
      ctx.beginPath(); ctx.moveTo(midX, midY); ctx.lineTo(lx1, ly1); ctx.stroke();
      ctx.restore();
    }
  }

  _drawSkidmarks(ctx, viewLeft, viewRight) {
    ctx.save();
    for (let i = 0; i < this.skidmarks.length; i++) {
      const s = this.skidmarks[i];
      if (s.x < viewLeft || s.x > viewRight) continue;
      ctx.fillStyle = s.col;
      ctx.fillRect(s.x - s.w * 0.5, s.y - 2, s.w, 3);
    }
    ctx.restore();
  }

  _drawHoops(ctx, viewLeft, viewRight) {
    for (let i = 0; i < this.hoops.length; i++) {
      const h = this.hoops[i];
      if (h.x + h.r < viewLeft || h.x - h.r > viewRight) continue;
      ctx.save();
      const cleared = h.passed;
      const ringCol = cleared ? '#4ade80' : '#f97316';
      const glowCol = cleared ? '#bbf7d0' : '#fde047';

      // Steel hoop frame
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(h.x, h.y, h.r * 0.36, h.r, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Additive fire aura
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = ringCol;
      ctx.lineWidth = cleared ? 5 : 4;
      ctx.beginPath();
      ctx.ellipse(h.x, h.y, h.r * 0.36, h.r, 0, 0, Math.PI * 2);
      ctx.stroke();

      if (!cleared) {
        const flames = this.quality === 'LOW' ? 6 : 10;
        for (let f = 0; f < flames; f++) {
          const a = (f / flames) * Math.PI * 2 + this.time * 4.2;
          const fx = h.x + Math.cos(a) * (h.r * 0.36);
          const fy = h.y + Math.sin(a) * h.r;
          const fr = 4 + Math.sin(this.time * 12 + f) * 2.2;
          ctx.fillStyle = f % 2 === 0 ? ringCol : glowCol;
          ctx.beginPath();
          ctx.arc(fx, fy, fr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  _drawTruggy(ctx) {
    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 18) % 2 === 0) {
      // Subtle flash during crash recovery invulnerability
      ctx.save();
      ctx.globalAlpha = 0.55;
      this._drawTruggyGeometry(ctx);
      ctx.restore();
      return;
    }
    this._drawTruggyGeometry(ctx);
  }

  _drawTruggyGeometry(ctx) {
    const suspOffset = this.suspComp * 6;
    ctx.save();
    ctx.translate(this.x, this.y - 16 + suspOffset);
    ctx.rotate(this.ang);

    // Headlight cone (brighter in Night Finale)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const hlGrad = ctx.createLinearGradient(22, -4, 150, 12);
    hlGrad.addColorStop(0, this.tierIdx === 5 ? 'rgba(224,242,254,0.48)' : 'rgba(254,240,138,0.22)');
    hlGrad.addColorStop(1, 'rgba(254,240,138,0)');
    ctx.fillStyle = hlGrad;
    ctx.beginPath();
    ctx.moveTo(22, -6);
    ctx.lineTo(155, -24);
    ctx.lineTo(155, 22);
    ctx.lineTo(22, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Dual Rocket Thruster Exhaust Flames
    if (this.boosting) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const flameLen = 24 + Math.sin(this.time * 45) * 8;
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(-25, -7);
      ctx.lineTo(-25 - flameLen, -3);
      ctx.lineTo(-25, 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(-25, -5);
      ctx.lineTo(-25 - flameLen * 0.6, -3);
      ctx.lineTo(-25, -1);
      ctx.fill();
      ctx.restore();
    }

    // Suspension trailing arms & coilover shocks
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    for (const wx of [-17, 17]) {
      ctx.beginPath();
      ctx.moveTo(wx * 0.45, 0);
      ctx.lineTo(wx, 11 - suspOffset * 0.7);
      ctx.stroke();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wx * 0.8, -6);
      ctx.lineTo(wx, 9 - suspOffset * 0.7);
      ctx.stroke();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
    }

    // Chassis Bevel Body
    drawBevelBlock(ctx, -26, -11, 52, 18, '#f97316', '#9a3412', 6, '#fed7aa');

    // Tubular Roll-Cage & Driver Helmet (Jax Riley)
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-14, -10);
    ctx.lineTo(-6, -23);
    ctx.lineTo(10, -23);
    ctx.lineTo(17, -10);
    ctx.stroke();

    // Driver Helmet
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(1, -16, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(2, -18, 5, 4);

    // Taillight & Headlight
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-26, -7, 4, 6);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(22, -7, 4, 6);

    // Spinning Spoked Alloy Wheels
    for (const wx of [-17, 17]) {
      ctx.save();
      ctx.translate(wx, 11 - suspOffset * 0.7);
      ctx.rotate(this.wheelRot);
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.6;
      for (let sp = 0; sp < 3; sp++) {
        const a = (sp * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * -5, Math.sin(a) * -5);
        ctx.lineTo(Math.cos(a) * 5, Math.sin(a) * 5);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  _drawSpeedLines(ctx, w, h) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 237, 213, 0.25)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const y = ((i * 47 + Math.floor(this.time * 400)) % h);
      const x = ((i * 193 - this.time * 950) % w + w) % w;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 65, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawPitchArc(ctx) {
    const cx = 480;
    const cy = 96;
    const r = 34;
    const slope = this.groundSlope(this.x);
    const delta = wrapAngle(this.ang - slope);

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 8, 0, Math.PI * 2);
    ctx.fill();

    // Safe landing window (+/- 0.42 rad)
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2 - 0.42, -Math.PI / 2 + 0.42);
    ctx.stroke();

    // Needle for current relative pitch
    const needleAng = -Math.PI / 2 + clamp(delta, -Math.PI * 0.9, Math.PI * 0.9);
    const ok = Math.abs(delta) <= 0.42;
    ctx.strokeStyle = ok ? '#4ade80' : (Math.abs(delta) <= 0.78 ? '#facc15' : '#ef4444');
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(needleAng) * r, cy + Math.sin(needleAng) * r);
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 10px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LAND', cx, cy + 16);
    ctx.restore();
  }

  _drawHud(ctx, w) {
    const objStr = this.isBossStage
      ? `BOSS: ${Math.round(this.rivalScore)} (${this.tier.bossName})`
      : (this.mode === 'HOOP RUSH'
        ? `Hoops: ${this.hoopsCleared}/${this.targetHoops}`
        : (this.mode === 'CLEAN STREAK'
          ? `Best: ${this.bestCombo}x/${this.targetCombo}x`
          : (this.mode === 'MEGA-GAP LAUNCH'
            ? `Gaps: ${this.gapsCleared}/${this.targetGaps}`
            : this.mode)));

    drawGlassHud(ctx, w, `L${this.level} • ${this.tier.name}`, [
      { text: `${this.score} / ${this.targetScore}`, color: '#4ade80' },
      { text: `Flips: ${this.flips} (${this.combo}x)`, color: '#facc15' },
      { text: `${Math.max(0, this.timeLeft).toFixed(1)}s`, color: this.timeLeft < 12 ? '#ef4444' : '#38bdf8' },
    ], objStr);

    // Secondary tactical strip: Speed (MPH), Boost bar, Hull pips
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.beginPath();
    ctx.roundRect(16, 60, 290, 32, 10);
    ctx.fill();

    const mph = Math.round(Math.abs(this.vx) * 0.22);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 12px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${mph} MPH`, 28, 76);

    // Boost fuel bar
    ctx.fillStyle = '#334155';
    ctx.fillRect(96, 70, 90, 12);
    ctx.fillStyle = this.boosting ? '#facc15' : '#f97316';
    ctx.fillRect(96, 70, Math.round(90 * (this.fuel / 100)), 12);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.strokeRect(96, 70, 90, 12);

    // Hull integrity pips
    for (let i = 0; i < this.hullMax; i++) {
      ctx.fillStyle = i < this.hull ? '#4ade80' : '#334155';
      ctx.beginPath();
      ctx.roundRect(200 + i * 24, 70, 18, 12, 3);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawTouchOverlay(ctx) {
    const active = this.activeTouch || {};
    ctx.save();
    ctx.font = '800 12px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const btn of this.touchButtons) {
      const pressed = !!active[btn.id];
      ctx.fillStyle = pressed ? btn.col + 'aa' : 'rgba(15, 23, 42, 0.62)';
      ctx.beginPath();
      ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 12);
      ctx.fill();
      ctx.strokeStyle = pressed ? '#ffffff' : btn.col + 'cc';
      ctx.lineWidth = pressed ? 2.2 : 1.4;
      ctx.stroke();
      ctx.fillStyle = pressed ? '#ffffff' : '#f8fafc';
      ctx.fillText(btn.label, btn.x + btn.w * 0.5, btn.y + btn.h * 0.5);
    }
    ctx.restore();
  }
}

export default StuntFlipGarage;
