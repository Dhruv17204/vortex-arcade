import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

const BRACKETS = [
  {
    name: 'Street Stock',
    sky: ['#090d24', '#311042', '#7c2d12'],
    sun: '#fb7185',
    hillColors: ['#1e1b4b', '#311042'],
    stripTop: '#1e293b',
    stripBot: '#0f172a',
    accent: '#f59e0b',
    lightCol: 'rgba(254, 240, 138, 0.24)',
    carStyle: 0,
    carColors: ['#38bdf8', '#0284c7'],
    rivalColors: ['#f43f5e', '#9f1239'],
  },
  {
    name: 'Sport Coupe',
    sky: ['#070b1e', '#1e1b4b', '#581c87'],
    sun: '#e879f9',
    hillColors: ['#0f172a', '#1e1b4b'],
    stripTop: '#1e293b',
    stripBot: '#090d16',
    accent: '#22d3ee',
    lightCol: 'rgba(34, 211, 238, 0.22)',
    carStyle: 1,
    carColors: ['#22d3ee', '#0369a1'],
    rivalColors: ['#fb7185', '#be123c'],
  },
  {
    name: 'Twin-Turbo',
    sky: ['#020617', '#0f172a', '#334155'],
    sun: '#fbbf24',
    hillColors: ['#090d16', '#1e293b'],
    stripTop: '#18181b',
    stripBot: '#09090b',
    accent: '#fb923c',
    lightCol: 'rgba(251, 146, 60, 0.25)',
    carStyle: 2,
    carColors: ['#facc15', '#ca8a04'],
    rivalColors: ['#a855f7', '#6b21a8'],
  },
  {
    name: 'Pro Mod',
    sky: ['#1e1b4b', '#7c2d12', '#c2410c'],
    sun: '#fde047',
    hillColors: ['#451a03', '#7c2d12'],
    stripTop: '#27272a',
    stripBot: '#18181b',
    accent: '#f97316',
    lightCol: 'rgba(253, 224, 71, 0.22)',
    carStyle: 3,
    carColors: ['#4ade80', '#15803d'],
    rivalColors: ['#ef4444', '#991b1b'],
  },
  {
    name: 'Funny Car',
    sky: ['#020617', '#172554', '#1e3a8a'],
    sun: '#60a5fa',
    hillColors: ['#0f172a', '#1e3a8a'],
    stripTop: '#1e293b',
    stripBot: '#020617',
    accent: '#38bdf8',
    lightCol: 'rgba(186, 230, 253, 0.28)',
    carStyle: 4,
    carColors: ['#f472b6', '#be185d'],
    rivalColors: ['#facc15', '#b45309'],
  },
  {
    name: 'Top Fuel Finals',
    sky: ['#09040a', '#450a0a', '#991b1b'],
    sun: '#facc15',
    hillColors: ['#1c1917', '#450a0a'],
    stripTop: '#18181b',
    stripBot: '#09090b',
    accent: '#facc15',
    lightCol: 'rgba(254, 240, 138, 0.32)',
    carStyle: 5,
    carColors: ['#38bdf8', '#1d4ed8'],
    rivalColors: ['#facc15', '#dc2626'],
  },
];

const BOSS_NAMES = [
  'Viper Vance',
  'Neon Kaito',
  'Torque Titan',
  'Mirage Mara',
  'Nitrous Nova',
  'Apex Kronos',
];

const STAGE_MODES = ['HEADS_UP', 'TIME_ATTACK', 'SHIFT_TRIAL', 'NITRO_RUSH', 'BOSS_DUEL'];
const MODE_LABELS = {
  HEADS_UP: 'Heads-Up Sprint',
  TIME_ATTACK: 'Time Attack Dial-In',
  SHIFT_TRIAL: 'Perfect-Shift Trial',
  NITRO_RUSH: 'Nitrous Rush',
  BOSS_DUEL: 'Boss Duel',
};

const GEAR_RATIOS = [0, 3.1, 2.28, 1.72, 1.34, 1.08, 0.88];
const GEAR_MAX_BASE = [0, 24, 40, 58, 76, 94, 114];
const DISTANCE_MARKERS_M = [
  { m: 18.3, label: '60ft' },
  { m: 100.6, label: '330ft' },
  { m: 201.2, label: '660ft' },
  { m: 304.8, label: '1000ft' },
  { m: 402.3, label: '1320ft' },
  { m: 600, label: '600m' },
  { m: 804, label: '1/2 MI' },
];

export class TurboSprintDragStrip extends BaseCanvas2DGame {
  getControls() {
    return 'W/Up: Throttle • S/Down: Stage/Brake • Space: Shift • Shift: Nitrous • C: Camera • P: Pause • R: Restart';
  }

  _buildStageConfig(level) {
    const lv = Math.max(1, Math.min(30, level));
    const bracketIdx = Math.min(5, Math.floor((lv - 1) / 5));
    const bracket = BRACKETS[bracketIdx];
    const isBoss = lv % 5 === 0;
    const modeIdx = isBoss ? 4 : (lv - 1) % 4;
    const mode = STAGE_MODES[modeIdx];

    // Strip length: 402m standard, 600m on mid Nitro Rush, 804m on high Nitro Rush
    let finishDist = 402;
    if (mode === 'NITRO_RUSH') {
      finishDist = lv >= 24 ? 804 : (lv >= 9 ? 600 : 402);
    }

    // Target ET for 402m scales from ~13.8s (lv 1) down to ~6.8s (lv 30)
    const tNorm = (lv - 1) / 29;
    const base402ET = 13.8 - tNorm * 7.0;
    const distScale = finishDist / 402;
    const targetET = +(base402ET * Math.pow(distScale, 0.88)).toFixed(2);

    // Green shift window narrows from 1600 RPM (lv 1) to 750 RPM (lv 30)
    const greenMax = 8400;
    const greenWidth = Math.round(1600 - tNorm * 850);
    const greenMin = greenMax - greenWidth;

    // Power multiplier scales smoothly so player matches bracket speeds
    const powerScale = 1 + tNorm * 1.38;
    const minPerfectShifts = mode === 'SHIFT_TRIAL' ? Math.min(4, 2 + Math.floor(lv / 10)) : 0;

    // Mid-strip boost pad on Nitrous Rush & select higher stages
    const hasBoostZone = mode === 'NITRO_RUSH' || (lv >= 11 && lv % 3 === 0);
    const boostZoneStart = finishDist * 0.44;
    const boostZoneEnd = finishDist * 0.62;

    return {
      lv,
      bracketIdx,
      bracket,
      isBoss,
      bossName: isBoss ? BOSS_NAMES[bracketIdx] : null,
      mode,
      modeLabel: MODE_LABELS[mode],
      finishDist,
      targetET,
      greenMin,
      greenMax,
      greenWidth,
      powerScale,
      minPerfectShifts,
      hasBoostZone,
      boostZoneStart,
      boostZoneEnd,
      aiSkill: 0.72 + tNorm * 0.26 + (isBoss ? 0.04 : 0),
    };
  }

  _setupTouchInput() {
    this.touchControls = { gas: false, brake: false, drift: false, steerLeft: false, steerRight: false };
    this._activeTouches = new Map();
    this._canvasButtons = [];
    this._btnPressed = { gas: false, brake: false, shift: false, nitro: false, cam: false };
    this._shiftLatch = false;
    this._camLatch = false;

    if (!this.canvas || this._touchBound) return;
    this._touchBound = true;

    const toLogical = (clientX, clientY) => {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return { x: -1, y: -1 };
      return {
        x: ((clientX - rect.left) / rect.width) * this.W,
        y: ((clientY - rect.top) / rect.height) * this.H,
      };
    };

    this._onTouchStart = (e) => {
      for (const t of e.changedTouches) {
        this._activeTouches.set(t.identifier, toLogical(t.clientX, t.clientY));
      }
      e.preventDefault();
    };
    this._onTouchMove = (e) => {
      for (const t of e.changedTouches) {
        this._activeTouches.set(t.identifier, toLogical(t.clientX, t.clientY));
      }
      e.preventDefault();
    };
    this._onTouchEnd = (e) => {
      for (const t of e.changedTouches) {
        this._activeTouches.delete(t.identifier);
      }
    };

    this.canvas.addEventListener('touchstart', this._onTouchStart, { passive: false });
    this.canvas.addEventListener('touchmove', this._onTouchMove, { passive: false });
    this.canvas.addEventListener('touchend', this._onTouchEnd);
    this.canvas.addEventListener('touchcancel', this._onTouchEnd);
  }

  teardown() {
    if (this.canvas && this._touchBound) {
      this.canvas.removeEventListener('touchstart', this._onTouchStart);
      this.canvas.removeEventListener('touchmove', this._onTouchMove);
      this.canvas.removeEventListener('touchend', this._onTouchEnd);
      this.canvas.removeEventListener('touchcancel', this._onTouchEnd);
      this._touchBound = false;
    }
    super.teardown();
  }

  setupWorld() {
    this.cfg = this._buildStageConfig(this.level);
    this._setupTouchInput();

    this.time = 0;
    this.raceTime = 0;
    this.elapsed = 0;

    // Staging & Christmas tree state: PRE_STAGE -> TREE_COUNTDOWN -> GREEN -> RACING -> FOUL
    this.racePhase = 'PRE_STAGE';
    this.treeTimer = 0;
    this.treeStep = 0; // 0: off, 1..3: ambers, 4: green, -1: red foul
    this.greenAt = 0;
    this.reactionMs = null;
    this.holeshotBonus = false;
    this.foulReason = '';

    // Player physics
    this.dist = -2.4;
    this.speed = 0;
    this.rpm = 1200;
    this.gear = 1;
    this.nitro = 100;
    this.engineTemp = 28; // 28..100 C
    this.perfectShifts = 0;
    this.wheelAngle = 0;
    this.pitchAngle = 0;
    this.chuteOpen = 0;
    this.shiftFlash = 0;
    this.boostActive = false;
    this.wheelspin = false;

    // AI rival physics (6-gear simulated dragster)
    this.aiDist = -2.4;
    this.aiSpeed = 0;
    this.aiRpm = 1400;
    this.aiGear = 1;
    this.aiNitro = 100;
    this.aiWheelAngle = 0;
    this.aiReactionTimer = Math.max(0.09, 0.36 - (this.cfg.lv - 1) * 0.008 - (this.cfg.isBoss ? 0.04 : 0));
    this.aiLaunched = false;

    // Camera & Visuals
    this.camMode = 'BROADCAST'; // 'BROADCAST' | 'CHASE'
    this.camX = -45;
    this.camZoom = 1;
    this.finishTrapSpeed = 0;
    this.aiFinishTime = null;
    this.playerFinishTime = null;
    this._stageHoldTimer = 0;
  }

  _pollInputs() {
    // Update on-canvas touch/pointer button hits
    const points = [];
    if (this.input?.pointer?.down) {
      points.push({ x: this.input.pointer.x, y: this.input.pointer.y });
    }
    if (this._activeTouches) {
      for (const pt of this._activeTouches.values()) points.push(pt);
    }

    const hits = { gas: false, brake: false, shift: false, nitro: false, cam: false };
    for (const b of this._canvasButtons) {
      for (const p of points) {
        if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
          hits[b.id] = true;
        }
      }
    }
    this._btnPressed = hits;

    const gas = this.input.anyDown(['KeyW', 'ArrowUp']) || !!this.touchControls?.gas || hits.gas;
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']) || !!this.touchControls?.brake || hits.brake;
    const nitro = this.input.anyDown(['ShiftLeft', 'ShiftRight']) || hits.nitro;

    // Edge-triggered Shift & Camera
    let shiftPressed = this.input.consumePress('Space');
    const virtualShift = !!this.touchControls?.drift || hits.shift;
    if (virtualShift && !this._shiftLatch) shiftPressed = true;
    this._shiftLatch = virtualShift;

    let camPressed = this.input.consumePress('KeyC');
    if (hits.cam && !this._camLatch) camPressed = true;
    this._camLatch = hits.cam;

    return { gas, brake, nitro, shiftPressed, camPressed };
  }

  _triggerFoul(reason) {
    if (this.racePhase === 'FOUL') return;
    this.racePhase = 'FOUL';
    this.treeStep = -1;
    this.foulReason = reason;
    const px = this._worldToScreenX(this.dist);
    this.fx.floatText(px, 185, 'RED LIGHT FOUL!', '#ef4444', 20);
    this.fx.burst(px, 224, { count: 20, colors: ['#ef4444', '#f97316'], speed: 160 });
    this.fx.shake(7, 0.25);
    if (this.sound?.hit) this.sound.hit();
    this.failGame();
  }

  _updateStagingAndTree(dt, gas, brake) {
    if (this.racePhase === 'PRE_STAGE') {
      // Roll into stage beam when holding Gas or Stage/Brake, or auto-stage gently after 1.1s
      if (gas || brake) {
        this.dist = Math.min(0, this.dist + 4.8 * dt);
        this.aiDist = Math.min(0, this.aiDist + 4.8 * dt);
        this.wheelAngle += 14 * dt;
        if (Math.random() < 0.45) {
          const sx = this._worldToScreenX(this.dist) - 26;
          this.fx.trail(sx, 232, { color: 'rgba(226,232,240,0.45)', size: 7, life: 0.35, vx: -40, vy: -12 });
        }
      } else {
        this._stageHoldTimer += dt;
        if (this._stageHoldTimer > 1.2) {
          this.dist = Math.min(0, this.dist + 3.2 * dt);
          this.aiDist = Math.min(0, this.aiDist + 3.2 * dt);
        }
      }
      if (this.dist >= -0.05) {
        this.dist = 0;
        this.aiDist = 0;
        this.racePhase = 'TREE_COUNTDOWN';
        this.treeTimer = 0;
        this.treeStep = 1;
        if (this.sound?.click) this.sound.click();
      }
      return false;
    }

    if (this.racePhase === 'TREE_COUNTDOWN') {
      this.treeTimer += dt;
      const step = Math.min(4, 1 + Math.floor(this.treeTimer / 0.5));
      if (step !== this.treeStep) {
        this.treeStep = step;
        if (step < 4 && this.sound?.click) this.sound.click();
        if (step === 4) {
          this.racePhase = 'GREEN';
          this.greenAt = this.time;
          if (this.sound?.launch) this.sound.launch();
        }
      }

      // Line-lock / launch RPM staging
      if (gas) {
        this.rpm = Math.min(7200, this.rpm + 4200 * dt);
        if (brake) {
          // Transbrake holds at 0m while revving & heating slicks
          if (Math.random() < 0.5) {
            const sx = this._worldToScreenX(this.dist) - 24;
            this.fx.trail(sx, 232, { color: 'rgba(203,213,225,0.4)', size: 6, life: 0.3, vx: -50, vy: -14 });
          }
        } else {
          // Creeping without brake during countdown -> red-light foul!
          this.dist += 1.6 * dt;
          if (this.dist > 0.32) {
            this._triggerFoul('FALSE START');
          }
        }
      } else {
        this.rpm = Math.max(1200, this.rpm - 2600 * dt);
      }
      return false;
    }

    if (this.racePhase === 'GREEN') {
      // Wait for player launch (gas without holding brake)
      if (gas && !brake) {
        this.racePhase = 'RACING';
        this.reactionMs = Math.max(0, Math.round((this.time - this.greenAt) * 1000));
        if (this.rpm >= 4800 && this.rpm <= 6200) {
          this.holeshotBonus = true;
          this.speed += 6 * this.cfg.powerScale;
          const px = this._worldToScreenX(this.dist);
          this.fx.floatText(px, 186, `HOLESHOT! ${this.reactionMs}ms`, '#4ade80', 16);
          this.fx.burst(px - 22, 230, { count: 16, colors: ['#4ade80', '#facc15'], speed: 150 });
          if (this.sound?.score) this.sound.score();
        } else {
          const px = this._worldToScreenX(this.dist);
          this.fx.floatText(px, 186, `GO! ${this.reactionMs}ms`, '#38bdf8', 15);
        }
        this.pitchAngle = -0.09;
        return true;
      }
      // Allow revving while holding brake
      if (gas) this.rpm = Math.min(7200, this.rpm + 3800 * dt);
      else this.rpm = Math.max(1200, this.rpm - 2400 * dt);
      return false;
    }

    return this.racePhase === 'RACING';
  }

  _updateRival(dt) {
    if (this.racePhase !== 'GREEN' && this.racePhase !== 'RACING') return;
    if (!this.aiLaunched) {
      this.aiReactionTimer -= dt;
      if (this.aiReactionTimer <= 0) this.aiLaunched = true;
      else return;
    }

    const cfg = this.cfg;
    const aiMaxG = GEAR_MAX_BASE[this.aiGear] * cfg.powerScale * (0.94 + cfg.aiSkill * 0.14);
    const aiAccel = (34 + (6 - this.aiGear) * 4) * cfg.powerScale * cfg.aiSkill;

    // Gentle competitive rubber-banding (never teleports, just modulates throttle/nitro)
    const gap = this.dist - this.aiDist;
    const rubber = cfg.mode === 'TIME_ATTACK' ? 1.0 : Math.max(0.92, Math.min(1.08, 1 + gap * 0.0025));

    this.aiRpm += (2500 - this.aiGear * 180) * dt;
    const aiShiftPoint = 7900 + cfg.aiSkill * 350;
    if (this.aiRpm >= aiShiftPoint && this.aiGear < 6) {
      this.aiGear++;
      this.aiRpm = Math.max(3600, this.aiRpm * 0.58);
      this.aiSpeed += 4.5 * cfg.powerScale;
    }
    this.aiRpm = Math.min(8450, this.aiRpm);

    let aiNitroBoost = 1;
    if (this.aiGear >= 3 && this.aiNitro > 8 && this.aiDist > cfg.finishDist * 0.35) {
      this.aiNitro = Math.max(0, this.aiNitro - 32 * dt);
      aiNitroBoost = 1.24;
      if (Math.random() < 0.45) {
        const ax = this._worldToScreenX(this.aiDist);
        this.fx.trail(ax - 30, 336, { color: '#fb7185', size: 5, life: 0.2, vx: -120 });
      }
    }

    this.aiSpeed = Math.min(aiMaxG * (aiNitroBoost > 1 ? 1.12 : 1), this.aiSpeed + aiAccel * rubber * aiNitroBoost * dt);
    this.aiDist += this.aiSpeed * dt;
    this.aiWheelAngle += this.aiSpeed * 0.35 * dt;

    if (this.aiDist >= cfg.finishDist && this.aiFinishTime === null) {
      this.aiFinishTime = this.raceTime;
    }
  }

  update(dt) {
    this.time += dt;
    this.elapsed += dt;
    this.shiftFlash = Math.max(0, this.shiftFlash - dt * 3);

    const { gas, brake, nitro, shiftPressed, camPressed } = this._pollInputs();
    if (camPressed) {
      this.camMode = this.camMode === 'BROADCAST' ? 'CHASE' : 'BROADCAST';
      if (this.sound?.click) this.sound.click();
    }

    const canRace = this._updateStagingAndTree(dt, gas, brake);

    if (this.racePhase === 'GREEN' || this.racePhase === 'RACING') {
      this.raceTime += dt;
      this._updateRival(dt);
    }

    if (canRace) {
      const cfg = this.cfg;
      const px = this._worldToScreenX(this.dist);

      // Upshift handling
      if (shiftPressed && this.gear < 6) {
        if (this.rpm >= cfg.greenMin && this.rpm <= cfg.greenMax) {
          this.perfectShifts++;
          this.shiftFlash = 1;
          this.speed += 12 * cfg.powerScale;
          this.nitro = Math.min(100, this.nitro + 18);
          this.fx.burst(px, 224, { count: this.quality === 'LOW' ? 10 : 18, colors: ['#4ade80', '#facc15', '#ffffff'], speed: 190 });
          this.fx.floatText(px, 186, 'PERFECT SHIFT! +18% N2O', '#4ade80', 15);
          this.fx.shake(4.5, 0.14);
          if (this.sound?.score) this.sound.score();
        } else if (this.rpm < cfg.greenMin) {
          // Short-shift bog penalty
          this.fx.floatText(px, 192, 'SHORT SHIFT - BOG!', '#fb923c', 13);
          this.fx.burst(px - 22, 226, { count: 7, colors: ['#94a3b8', '#f97316'], speed: 80 });
          if (this.sound?.bounce) this.sound.bounce();
        } else {
          // Over-rev late shift
          this.fx.floatText(px, 192, 'OVER-REV!', '#ef4444', 14);
          this.fx.burst(px - 22, 226, { count: 10, colors: ['#ef4444', '#facc15'], speed: 120 });
          if (this.sound?.hit) this.sound.hit();
        }
        const dropFactor = this.rpm >= cfg.greenMin ? 0.58 : 0.46;
        this.gear++;
        this.rpm = Math.max(1800, this.rpm * dropFactor);
      }

      // Torque curve + gear cap
      const inBoostPad = cfg.hasBoostZone && this.dist >= cfg.boostZoneStart && this.dist <= cfg.boostZoneEnd;
      this.boostActive = nitro && this.nitro > 3;
      this.wheelspin = this.boostActive && this.gear === 1;

      if (gas && !brake) {
        const rpmRise = (2750 - this.gear * 210) * (this.boostActive ? 1.18 : 1);
        this.rpm = Math.min(8600, this.rpm + rpmRise * dt);

        // Rev limiter bounce & overheat above 8450 RPM
        if (this.rpm > 8450) {
          this.rpm = 8360 + Math.sin(this.time * 55) * 160;
          this.engineTemp = Math.min(100, this.engineTemp + 36 * dt);
        } else {
          this.engineTemp = Math.max(28, this.engineTemp - 14 * dt);
        }

        // Torque curve: bog below 2800, peak 4500-8300, drop above 8450
        let torqueMult = 1.0;
        if (this.rpm < 2800) torqueMult = 0.55;
        else if (this.rpm > 8450) torqueMult = 0.25;
        else if (this.rpm >= 5200) torqueMult = 1.15;

        const gearAccel = (18 + GEAR_RATIOS[this.gear] * 9.5) * cfg.powerScale * torqueMult;
        let maxGearSpeed = GEAR_MAX_BASE[this.gear] * cfg.powerScale;
        if (this.boostActive && !this.wheelspin) maxGearSpeed *= 1.18;
        if (inBoostPad) maxGearSpeed *= 1.1;

        this.speed = Math.min(maxGearSpeed, this.speed + gearAccel * dt);
        this.pitchAngle += (-Math.min(0.1, gearAccel * 0.0014) - this.pitchAngle) * Math.min(1, 8 * dt);

        if (Math.random() < (this.quality === 'LOW' ? 0.2 : 0.45)) {
          this.fx.trail(px - 30, 230, { color: '#38bdf8', size: 4, life: 0.18, vx: -90 });
        }
      } else {
        this.rpm = Math.max(1100, this.rpm - 2600 * dt);
        this.engineTemp = Math.max(28, this.engineTemp - 18 * dt);
        this.speed = Math.max(0, this.speed - (brake ? 55 : 22) * dt);
        this.pitchAngle += (0.03 * (brake ? 1 : 0) - this.pitchAngle) * Math.min(1, 8 * dt);
      }

      // Nitrous thrust
      if (this.boostActive) {
        this.nitro = Math.max(0, this.nitro - 38 * dt);
        if (this.wheelspin) {
          this.speed += 12 * cfg.powerScale * dt;
          if (Math.random() < 0.65) {
            this.fx.trail(px - 20, 232, { color: '#e2e8f0', size: 7, life: 0.28, vx: -70, vy: -12 });
          }
        } else {
          this.speed += (34 + (inBoostPad ? 16 : 0)) * cfg.powerScale * dt;
          this.fx.trail(px - 32, 227, { color: '#f97316', size: 6, life: 0.22, vx: -160 });
        }
      } else if (inBoostPad && gas) {
        this.speed += 18 * cfg.powerScale * dt;
      }

      // Overheat blowout check
      if (this.engineTemp >= 100) {
        this.fx.burst(px, 220, { count: 32, colors: ['#ef4444', '#f97316', '#facc15'], speed: 240 });
        this.fx.floatText(px, 180, 'ENGINE BLOWOUT!', '#ef4444', 20);
        this.fx.shake(9, 0.35);
        if (this.sound?.explosion) this.sound.explosion();
        this.failGame();
        return;
      }

      this.dist += this.speed * dt;
      this.wheelAngle += this.speed * 0.35 * dt;

      // Score & Win/Fail checks
      const liveScore = this.dist * 2.2 + this.perfectShifts * 250 + (this.holeshotBonus ? 300 : 0);
      this.reportScore(liveScore);

      if (this.dist >= cfg.finishDist) {
        this.playerFinishTime = this.raceTime;
        this.finishTrapSpeed = Math.round(this.speed * 3.1);
        this.chuteOpen = 1;
        this.fx.burst(px, 224, { count: 36, colors: ['#facc15', '#4ade80', '#38bdf8'], speed: 250 });

        const beatRival = this.dist >= this.aiDist;
        const beatET = this.raceTime <= cfg.targetET;
        const metShifts = this.perfectShifts >= cfg.minPerfectShifts;

        if (cfg.mode === 'TIME_ATTACK' && !beatET) {
          this.fx.floatText(px, 180, `MISSED DIAL-IN (${this.raceTime.toFixed(2)}s)`, '#ef4444', 18);
          this.failGame();
          return;
        }
        if ((cfg.mode === 'HEADS_UP' || cfg.mode === 'BOSS_DUEL' || cfg.mode === 'NITRO_RUSH') && !beatRival) {
          this.failGame();
          return;
        }
        if (cfg.mode === 'SHIFT_TRIAL' && (!beatRival || !metShifts)) {
          this.failGame();
          return;
        }

        let stars = 1;
        if (beatRival && (beatET || this.perfectShifts >= 2)) stars = 3;
        else if (beatRival || beatET) stars = 2;
        this.finishStage(stars);
        return;
      }

      // Check fail conditions mid-race
      if (cfg.mode === 'TIME_ATTACK' && this.raceTime > cfg.targetET) {
        this.fx.floatText(px, 180, 'TIME EXPIRED!', '#ef4444', 18);
        this.failGame();
        return;
      }
      if ((cfg.mode === 'HEADS_UP' || cfg.mode === 'BOSS_DUEL' || cfg.mode === 'NITRO_RUSH' || cfg.mode === 'SHIFT_TRIAL') && this.aiDist >= cfg.finishDist) {
        this.fx.floatText(px, 180, cfg.isBoss ? `${cfg.bossName} WINS!` : 'RIVAL FINISHED FIRST!', '#ef4444', 18);
        this.failGame();
        return;
      }
    }

    // Smooth camera tracking with speed-lead & nitrous zoom kick
    const leadOffset = this.camMode === 'CHASE' ? 210 : 170;
    const speedLead = Math.min(110, this.speed * 0.55);
    const targetCamX = this.dist * 12 - leadOffset + speedLead;
    this.camX += (targetCamX - this.camX) * Math.min(1, 9 * dt);
    const targetZoom = (this.camMode === 'CHASE' ? 1.18 : 1.0) - (this.boostActive ? 0.04 : 0);
    this.camZoom += (targetZoom - this.camZoom) * Math.min(1, 7 * dt);
  }

  _worldToScreenX(meters) {
    return 120 + (meters * 12 - this.camX);
  }

  _drawDragster(ctx, x, y, colors, style, wheelAng, pitch, isNitro, isChute) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(pitch);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 34 + style * 3, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Deceleration parachute
    if (isChute > 0) {
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-30, -2);
      ctx.lineTo(-68, -14);
      ctx.moveTo(-30, 2);
      ctx.lineTo(-68, 14);
      ctx.stroke();
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(-68, 0, 14, Math.PI * 0.5, Math.PI * 1.5);
      ctx.fill();
    }

    // Nitrous twin flames
    if (isNitro) {
      const fl = 18 + Math.random() * 14;
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(-32, -6); ctx.lineTo(-32 - fl, -3); ctx.lineTo(-32, 0);
      ctx.moveTo(-32, 0); ctx.lineTo(-32 - fl * 1.1, 3); ctx.lineTo(-32, 6);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(-32, -3); ctx.lineTo(-32 - fl * 0.55, 0); ctx.lineTo(-32, 3);
      ctx.fill();
    }

    // Wheelie bar on Pro Mod / Funny Car / Top Fuel
    if (style >= 3) {
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-28, 6);
      ctx.lineTo(-42, 11);
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(-43, 11, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Body silhouette evolving with bracket (0..5)
    const len = 30 + style * 4;
    const g = ctx.createLinearGradient(-30, 0, len, 0);
    g.addColorStop(0, colors[1]);
    g.addColorStop(1, colors[0]);
    ctx.fillStyle = g;
    ctx.beginPath();
    if (style >= 4) {
      // Funny Car / Top Fuel wedge dragster
      ctx.moveTo(-30, 8);
      ctx.lineTo(-30, -10);
      ctx.lineTo(-6, -13);
      ctx.lineTo(len + 6, -3);
      ctx.lineTo(len + 6, 6);
      ctx.closePath();
    } else {
      ctx.roundRect(-28, -11, 58 + style * 3, 20, 6);
    }
    ctx.fill();

    // Rear wing on higher brackets
    if (style >= 2) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-33, -18, 10, 4);
      ctx.fillRect(-29, -14, 3, 6);
    }

    // Tinted cockpit canopy
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-6, -10, 18, 11, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
    ctx.fillRect(-2, -9, 10, 3);

    // Headlight glow
    ctx.fillStyle = '#fde047';
    ctx.fillRect(len - 2, -4, 4, 4);

    // Spinning alloy wheels (rear slick + front runner)
    const drawWheel = (wx, wy, r) => {
      ctx.save();
      ctx.translate(wx, wy);
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(wheelAng);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, 0); ctx.lineTo(r * 0.55, 0);
      ctx.moveTo(0, -r * 0.55); ctx.lineTo(0, r * 0.55);
      ctx.stroke();
      ctx.restore();
    };
    drawWheel(-18, 9, style >= 3 ? 10.5 : 8.5);
    drawWheel(len - 9, 9, style >= 4 ? 5.5 : 7);

    ctx.restore();
  }

  _drawChristmasTree(ctx, x) {
    ctx.save();
    // Gantry pole
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x - 4, 104, 8, 178);
    // Light box
    drawBevelBlock(ctx, x - 16, 98, 32, 86, '#1e293b', '#090d16', 5, '#475569');

    const drawBulb = (by, on, col) => {
      ctx.fillStyle = on ? col : 'rgba(15, 23, 42, 0.9)';
      ctx.beginPath();
      ctx.arc(x, by, 5.5, 0, Math.PI * 2);
      ctx.fill();
      if (on) {
        ctx.fillStyle = col + '55';
        ctx.beginPath();
        ctx.arc(x, by, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const preStageOn = this.dist >= -2.5;
    const stageOn = this.dist >= -0.05;
    drawBulb(108, preStageOn, '#facc15');
    drawBulb(120, stageOn, '#facc15');
    drawBulb(133, this.treeStep >= 1 && this.treeStep < 4, '#f59e0b');
    drawBulb(146, this.treeStep >= 2 && this.treeStep < 4, '#f59e0b');
    drawBulb(159, this.treeStep >= 3 && this.treeStep < 4, '#f59e0b');
    drawBulb(172, this.treeStep === 4, '#22c55e');
    if (this.treeStep === -1) {
      drawBulb(172, true, '#ef4444');
    }
    ctx.restore();
  }

  _drawFinishGantry(ctx, x) {
    ctx.save();
    ctx.fillStyle = '#334155';
    ctx.fillRect(x - 4, 92, 8, 294);
    drawBevelBlock(ctx, x - 68, 86, 136, 36, '#1e293b', '#090d16', 6, this.cfg.bracket.accent);
    ctx.fillStyle = '#facc15';
    ctx.font = '800 11px Inter, sans-serif';
    ctx.textAlign = 'center';
    const trap = this.finishTrapSpeed || Math.round(this.speed * 3.1);
    ctx.fillText(`ET ${this.raceTime.toFixed(2)}s • ${trap} KM/H`, x, 108);
    ctx.restore();
  }

  _drawTelemetryAndControls(ctx, w, h) {
    const consoleY = 382;
    drawBevelBlock(ctx, 0, consoleY, w, h - consoleY, '#111827', '#020617', 0, '#334155');

    // 1. Arc Tachometer
    const cx = 104, cy = 468, r = 64;
    ctx.save();
    const startAng = Math.PI * 0.85;
    const endAng = Math.PI * 2.15;
    const span = endAng - startAng;

    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(cx, cy, r, startAng, endAng);
    ctx.stroke();

    // Level-scaled Green Shift Zone arc
    const gStart = startAng + (this.cfg.greenMin / 8600) * span;
    const gEnd = startAng + (this.cfg.greenMax / 8600) * span;
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.55)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, gStart, gEnd);
    ctx.stroke();

    // Redline zone
    const rStart = startAng + (8400 / 8600) * span;
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.7)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, rStart, endAng);
    ctx.stroke();

    // Active RPM arc
    const rpmFrac = Math.min(1, this.rpm / 8600);
    const curAng = startAng + rpmFrac * span;
    const inGreen = this.rpm >= this.cfg.greenMin && this.rpm <= this.cfg.greenMax;
    ctx.strokeStyle = inGreen ? '#22c55e' : (this.rpm > 8400 ? '#ef4444' : '#38bdf8');
    ctx.beginPath();
    ctx.arc(cx, cy, r, startAng, curAng);
    ctx.stroke();

    // Needle
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(curAng) * (r - 10), cy + Math.sin(curAng) * (r - 10));
    ctx.stroke();

    ctx.fillStyle = '#FFF0DC';
    ctx.font = '800 24px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`G${this.gear}`, cx, cy - 6);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 10px Inter, sans-serif';
    ctx.fillText(`${Math.round(this.rpm)} RPM`, cx, cy + 16);
    ctx.restore();

    // 2. Speed, Nitrous & Engine Temp Bars
    const mx = 196;
    ctx.fillStyle = '#FFF0DC';
    ctx.font = '800 22px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${Math.round(this.speed * 3.1)} KM/H`, mx, 412);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 12px Inter, sans-serif';
    const objText = this.cfg.mode === 'TIME_ATTACK'
      ? `Target ET: ${this.cfg.targetET}s`
      : (this.cfg.mode === 'SHIFT_TRIAL'
        ? `Perfect Shifts: ${this.perfectShifts}/${this.cfg.minPerfectShifts}`
        : `Perfect: ${this.perfectShifts} • ${this.cfg.modeLabel}`);
    ctx.fillText(objText, mx, 432);

    // Nitro bar
    ctx.fillStyle = '#f97316';
    ctx.font = '700 11px Inter, sans-serif';
    ctx.fillText(`NITRO ${Math.round(this.nitro)}%`, mx, 456);
    drawBevelBlock(ctx, mx, 463, 210, 14, '#1e293b', '#0f172a', 7, '#475569');
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.roundRect(mx + 2, 465, Math.max(4, 206 * (this.nitro / 100)), 10, 5);
    ctx.fill();

    // Engine Temp bar
    const tempRatio = (this.engineTemp - 28) / 72;
    const tempCol = this.engineTemp > 82 ? '#ef4444' : (this.engineTemp > 60 ? '#facc15' : '#38bdf8');
    ctx.fillStyle = tempCol;
    ctx.fillText(`TEMP ${Math.round(this.engineTemp)}°C`, mx, 496);
    drawBevelBlock(ctx, mx, 503, 210, 14, '#1e293b', '#0f172a', 7, '#475569');
    ctx.fillStyle = tempCol;
    ctx.beginPath();
    ctx.roundRect(mx + 2, 505, Math.max(4, 206 * Math.min(1, tempRatio)), 10, 5);
    ctx.fill();

    // 3. Responsive On-Canvas Touch Buttons (all >= 44px tap targets)
    const btns = [
      { id: 'brake', label: 'STAGE', sub: 'S/↓', x: 540, y: 404, w: 86, h: 112, col: '#94a3b8' },
      { id: 'shift', label: 'SHIFT', sub: 'SPACE', x: 636, y: 404, w: 94, h: 112, col: '#22c55e' },
      { id: 'nitro', label: 'NITRO', sub: 'SHIFT', x: 740, y: 404, w: 94, h: 112, col: '#f97316' },
      { id: 'gas', label: 'GAS', sub: 'W/↑', x: 844, y: 404, w: 98, h: 112, col: '#38bdf8' },
      { id: 'cam', label: this.camMode === 'CHASE' ? 'CAM:CLS' : 'CAM:BRD', sub: 'C', x: w - 92, y: 54, w: 78, h: 40, col: '#e2e8f0' },
    ];
    this._canvasButtons = btns;

    for (const b of btns) {
      const active = this._btnPressed[b.id];
      ctx.save();
      drawBevelBlock(
        ctx,
        b.x,
        b.y + (active ? 2 : 0),
        b.w,
        b.h,
        active ? b.col : '#1e293b',
        '#090d16',
        10,
        b.col
      );
      ctx.fillStyle = active ? '#090d16' : b.col;
      ctx.font = '800 14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 - (b.id === 'cam' ? 0 : 8));
      if (b.id !== 'cam') {
        ctx.fillStyle = active ? '#0f172a' : '#94a3b8';
        ctx.font = '700 10px Inter, sans-serif';
        ctx.fillText(b.sub, b.x + b.w / 2, b.y + b.h / 2 + 12);
      }
      ctx.restore();
    }
  }

  draw(ctx) {
    const w = this.W, h = this.H;
    const br = this.cfg.bracket;

    // Sky + Parallax Skyline
    drawSky(ctx, w, 178, br.sky[0], br.sky[1], br.sky[2], {
      time: this.time,
      stars: this.quality === 'LOW' ? 14 : 32,
      sun: { x: 810 - this.camX * 0.02, y: 118, r: 34, disc: br.sun },
    });
    drawParallaxHills(ctx, w, 178, this.camX * 0.15, [
      { color: br.hillColors[0], baseY: 132, amp: 24, freq: 0.008 },
      { color: br.hillColors[1], baseY: 156, amp: 16, freq: 0.015 },
    ]);

    // World-space camera transform for track & cars
    ctx.save();
    if (this.camZoom !== 1) {
      ctx.translate(w * 0.3, 280);
      ctx.scale(this.camZoom, this.camZoom);
      ctx.translate(-w * 0.3, -280);
    }

    // Floodlit stadium stanchions (scrolling)
    const stanchionSpacing = 240;
    const firstStanchion = Math.floor((this.camX - 120) / stanchionSpacing) * stanchionSpacing;
    for (let sxWorld = firstStanchion; sxWorld < this.camX + w + 240; sxWorld += stanchionSpacing) {
      const sx = sxWorld - this.camX;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(sx, 86, 6, 92);
      if (this.quality !== 'LOW') {
        ctx.fillStyle = br.lightCol;
        ctx.beginPath();
        ctx.moveTo(sx + 3, 92);
        ctx.lineTo(sx - 48, 178);
        ctx.lineTo(sx + 54, 178);
        ctx.fill();
      }
    }

    // Dual-lane asphalt strip
    drawBevelBlock(ctx, 0, 176, w, 208, br.stripTop, br.stripBot, 0, br.accent);

    // Rubber launch grooves
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.fillRect(0, 212, w, 28);
    ctx.fillRect(0, 320, w, 28);

    // Scrolling dashed center divider
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.setLineDash([24, 20]);
    ctx.lineDashOffset = this.camX % 44;
    ctx.beginPath();
    ctx.moveTo(0, 280);
    ctx.lineTo(w, 280);
    ctx.stroke();
    ctx.setLineDash([]);

    // Mid-strip boost pad
    if (this.cfg.hasBoostZone) {
      const bx1 = this._worldToScreenX(this.cfg.boostZoneStart);
      const bx2 = this._worldToScreenX(this.cfg.boostZoneEnd);
      if (bx2 > -20 && bx1 < w + 20) {
        ctx.fillStyle = 'rgba(249, 115, 22, 0.22)';
        ctx.fillRect(bx1, 180, bx2 - bx1, 200);
        ctx.fillStyle = '#fb923c';
        ctx.font = '800 12px Inter, sans-serif';
        ctx.fillText('>> SLIPSTREAM NITRO ZONE >>', bx1 + 14, 274);
      }
    }

    // Trackside distance boards
    for (const dm of DISTANCE_MARKERS_M) {
      if (dm.m > this.cfg.finishDist + 10) continue;
      const mx = this._worldToScreenX(dm.m);
      if (mx > -60 && mx < w + 60) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(mx - 22, 160, 44, 16);
        ctx.strokeStyle = br.accent;
        ctx.lineWidth = 1;
        ctx.strokeRect(mx - 22, 160, 44, 16);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(dm.label, mx, 171);
      }
    }

    // Start line & Christmas tree at 0m
    const startX = this._worldToScreenX(0);
    if (startX > -100 && startX < w + 100) {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(startX - 2, 178, 4, 204);
      this._drawChristmasTree(ctx, startX);
    }

    // Checkered finish line & overhead timing gantry
    const finishX = this._worldToScreenX(this.cfg.finishDist);
    if (finishX > -120 && finishX < w + 120) {
      for (let fy = 178; fy < 382; fy += 17) {
        const idx = Math.floor(fy / 17);
        ctx.fillStyle = idx % 2 === 0 ? '#f8fafc' : '#0f172a';
        ctx.fillRect(finishX, fy, 11, 17);
        ctx.fillStyle = idx % 2 === 1 ? '#f8fafc' : '#0f172a';
        ctx.fillRect(finishX + 11, fy, 11, 17);
      }
      this._drawFinishGantry(ctx, finishX + 11);
    }

    // Draw player & AI dragsters
    const px = this._worldToScreenX(this.dist);
    const ax = this._worldToScreenX(this.aiDist);
    this._drawDragster(ctx, ax, 334, br.rivalColors, br.carStyle, this.aiWheelAngle, 0, this.aiNitro > 8 && this.aiGear >= 3, 0);
    this._drawDragster(ctx, px, 226, br.carColors, br.carStyle, this.wheelAngle, this.pitchAngle, this.boostActive, this.chuteOpen);

    ctx.restore();

    // Staging prompt banner
    if (this.racePhase === 'PRE_STAGE' || this.racePhase === 'TREE_COUNTDOWN') {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.beginPath();
      ctx.roundRect(w / 2 - 210, 62, 420, 34, 10);
      ctx.fill();
      ctx.strokeStyle = br.accent;
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.font = '800 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      const msg = this.racePhase === 'PRE_STAGE'
        ? 'HOLD [W] or [S] TO STAGE AT START BEAM'
        : 'HOLD [S]+[W] FOR 4800-6200 RPM HOLESHOT • WAIT FOR GREEN!';
      ctx.fillText(msg, w / 2, 83);
      ctx.restore();
    }

    // Bottom cockpit telemetry & touch buttons
    this._drawTelemetryAndControls(ctx, w, h);

    // Top HUD (clean non-colliding pills)
    const splitDelta = (this.aiDist - this.dist) / Math.max(18, this.speed || 25);
    const deltaSign = splitDelta <= 0 ? '-' : '+';
    const deltaCol = splitDelta <= 0 ? '#4ade80' : '#f43f5e';
    const title = this.cfg.isBoss
      ? `LV ${this.cfg.lv}/30 • BOSS: ${this.cfg.bossName}`
      : `LV ${this.cfg.lv}/30 • ${this.cfg.bracket.name}`;

    const pills = [
      { text: `${Math.max(0, Math.round(this.dist))}/${this.cfg.finishDist}m`, color: '#38bdf8' },
      { text: `${this.raceTime.toFixed(2)}s`, color: '#facc15' },
      { text: `${deltaSign}${Math.abs(splitDelta).toFixed(2)}s`, color: deltaCol },
    ];
    if (this.reactionMs !== null) {
      pills.push({ text: `RT ${this.reactionMs}ms`, color: this.holeshotBonus ? '#4ade80' : '#cbd5e1' });
    }
    drawGlassHud(ctx, w, title, pills);
  }
}

export default TurboSprintDragStrip;
