import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawParallaxHills, drawBevelBlock } from '../shared/v2/visual-fx.js';

const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const wrapAngle = (a) => {
  let r = (a + Math.PI) % TAU;
  if (r < 0) r += TAU;
  return r - Math.PI;
};

const BIOMES = [
  {
    id: 'meadow',
    name: 'Meadow Slope',
    skyTop: '#0284c7',
    skyMid: '#7dd3fc',
    skyBot: '#e0f2fe',
    sunColor: '#fde047',
    hillColors: ['#1e3a8a33', '#16653455'],
    soilTop: '#78350f',
    soilMid: '#5c280b',
    soilDeep: '#3b1806',
    crustColor: '#22c55e',
    crustAccent: '#86efac',
    roostColor: '#a8a29e',
    baseGrip: 1.0,
    weather: 'pollen',
    propType: 'grass',
  },
  {
    id: 'bridges',
    name: 'Rope Bridges',
    skyTop: '#0369a1',
    skyMid: '#38bdf8',
    skyBot: '#fef3c7',
    sunColor: '#fbbf24',
    hillColors: ['#0f766e33', '#15803d55'],
    soilTop: '#7c2d12',
    soilMid: '#5b210e',
    soilDeep: '#361308',
    crustColor: '#65a30d',
    crustAccent: '#bef264',
    roostColor: '#d6d3d1',
    baseGrip: 0.94,
    weather: 'leaves',
    propType: 'bridge',
  },
  {
    id: 'gravel',
    name: 'Gravel Ridge',
    skyTop: '#b45309',
    skyMid: '#f59e0b',
    skyBot: '#fef08a',
    sunColor: '#fef9c3',
    hillColors: ['#78350f38', '#92400e55'],
    soilTop: '#57534e',
    soilMid: '#44403c',
    soilDeep: '#292524',
    crustColor: '#a8a29e',
    crustAccent: '#d6d3d1',
    roostColor: '#d6d3d1',
    baseGrip: 0.78,
    weather: 'dust',
    propType: 'rock',
  },
  {
    id: 'canyon',
    name: 'Canyon Ramp Gaps',
    skyTop: '#9a3412',
    skyMid: '#f97316',
    skyBot: '#fed7aa',
    sunColor: '#fde047',
    hillColors: ['#7c2d1244', '#9a341266'],
    soilTop: '#9a3412',
    soilMid: '#7c2d12',
    soilDeep: '#431407',
    crustColor: '#ea580c',
    crustAccent: '#fdba74',
    roostColor: '#fdba74',
    baseGrip: 0.88,
    weather: 'dust',
    propType: 'cactus',
  },
  {
    id: 'mud',
    name: 'Muddy Hollow',
    skyTop: '#334155',
    skyMid: '#64748b',
    skyBot: '#cbd5e1',
    sunColor: '#e2e8f0',
    hillColors: ['#1e293b44', '#33415566'],
    soilTop: '#451a03',
    soilMid: '#2e1204',
    soilDeep: '#1c0a02',
    crustColor: '#713f12',
    crustAccent: '#a16207',
    roostColor: '#78350f',
    baseGrip: 0.58,
    weather: 'rain',
    propType: 'reed',
  },
  {
    id: 'alpine',
    name: 'Alpine Crest',
    skyTop: '#1e3a8a',
    skyMid: '#60a5fa',
    skyBot: '#f1f5f9',
    sunColor: '#ffffff',
    hillColors: ['#1e40af33', '#47556955'],
    soilTop: '#475569',
    soilMid: '#334155',
    soilDeep: '#1e293b',
    crustColor: '#f8fafc',
    crustAccent: '#bae6fd',
    roostColor: '#f1f5f9',
    baseGrip: 0.52,
    weather: 'snow',
    propType: 'pine',
  },
];

const BOSS_NAMES = [
  'Baron Mudclaw',
  'Bridge Breaker',
  'Gravel King',
  'Canyon Viper',
  'Swamp Titan',
  'Apex Yeti',
];

const OBJECTIVES = [
  'Sprint',
  'Fuel-Scarce Survival',
  'Stunt Trial',
  'Time Attack',
  'Canyon Run',
];

export class HillClimbHeroes extends BaseCanvas2DGame {
  constructor() {
    super();
    this.touchControls = {
      gas: false,
      brake: false,
      steerLeft: false,
      steerRight: false,
      drift: false,
    };
    this._touches = new Map();
    this._touchVisible =
      typeof window !== 'undefined' &&
      (('ontouchstart' in window) || (navigator.maxTouchPoints > 0));
    this._touchButtons = [];
    this._prevTouchCam = false;
    this._prevTouchPause = false;
    this._prevTouchRestart = false;
    this.cameraMode = 'CHASE'; // CHASE | WIDE
  }

  getControls() {
    return 'W/D or Up/Right: Gas & Pitch Back • S/A or Down/Left: Brake & Pitch Fwd • Space/Shift: Nitro • C: Cam • P: Pause • R: Restart';
  }

  _getStageSpec(lvl) {
    const level = clamp(Math.round(lvl || 1), 1, 30);
    const biomeIdx = Math.floor((level - 1) / 5) % BIOMES.length;
    const baseBiome = BIOMES[biomeIdx];

    // Optional profile overrides from portal if supplied
    const prof = this.profile || {};
    const speedMul = prof.speedMultiplier || (1 + (level - 1) * 0.018);
    const densityMul = prof.obstacleDensity || (1 + (level - 1) * 0.025);

    const isBoss = level % 5 === 0;
    const bossIndex = Math.floor((level - 1) / 5);
    const objective = isBoss
      ? 'Boss Duel'
      : OBJECTIVES[(level - 1) % OBJECTIVES.length];

    const targetX = 3200 + level * 320;
    const hillAmp = 46 + level * 1.65;
    const hillFreq = 0.0068 + level * 0.00016;
    const fuelSpacing =
      objective === 'Fuel-Scarce Survival'
        ? 560 + level * 14
        : 470 + level * 12;
    const fuelBurnMul =
      (objective === 'Fuel-Scarce Survival' ? 1.18 : 1.0) *
      (1 + (level - 1) * 0.014);

    const hasRival = isBoss || level % 2 === 0;
    const parTime = Math.round((targetX / (215 * speedMul)) * 10) / 10;
    const cutoffTime = Math.round(parTime * 1.42);
    const stuntGoal = objective === 'Stunt Trial' ? 140 + level * 14 : 0;

    const biome = { ...baseBiome };
    if (prof.weather) biome.weather = prof.weather;

    return {
      level,
      biomeIdx,
      biome,
      isBoss,
      bossName: BOSS_NAMES[bossIndex % BOSS_NAMES.length],
      objective,
      targetX,
      hillAmp,
      hillFreq,
      fuelSpacing,
      fuelBurnMul,
      hasRival,
      speedMul,
      densityMul,
      parTime,
      cutoffTime,
      stuntGoal,
      rigTier: 1 + Math.floor((level - 1) / 5),
    };
  }

  setupWorld() {
    this.time = 0;
    this.spec = this._getStageSpec(this.level);
    this.targetX = this.spec.targetX;

    // Generate terrain features: rope bridges, canyon gaps, mud/ice patches, ramps, props
    this._buildCourseFeatures();

    // Player rig state
    const startY = this.terrainInfo(120).y - 26;
    this.player = {
      x: 120,
      y: startY,
      vx: 0,
      vy: 0,
      angle: 0,
      angVel: 0,
      wheelSpin: 0,
      rearComp: 0,
      frontComp: 0,
      rearContact: false,
      frontContact: false,
      airborne: false,
      airTime: 0,
      airRotAccum: 0,
      flips: 0,
      stuntScore: 0,
      fuel: 100,
      nitro: 55,
      boosting: false,
      gripBonus: 1 + (this.spec.rigTier - 1) * 0.06,
      stallTimer: 0,
      crashed: false,
      braking: false,
      throttle: 0,
      lastCrestSkimX: -999,
    };

    // Keep top-level mirrors for backwards compatibility / quick inspection
    this.x = this.player.x;
    this.fuel = this.player.fuel;

    // Rival / Boss AI racer
    this.rival = null;
    if (this.spec.hasRival) {
      const rx = this.spec.isBoss ? 175 : 150;
      const ry = this.terrainInfo(rx).y - 26;
      this.rival = {
        x: rx,
        y: ry,
        vx: 0,
        vy: 0,
        angle: 0,
        wheelSpin: 0,
        isBoss: this.spec.isBoss,
        name: this.spec.isBoss ? this.spec.bossName : `Racer #${this.level + 2}`,
        color1: this.spec.isBoss ? '#dc2626' : '#3b82f6',
        color2: this.spec.isBoss ? '#7f1d1d' : '#1d4ed8',
        baseSpeed:
          (this.spec.isBoss ? 248 : 222) *
          (1 + (this.level - 1) * 0.011),
        finished: false,
      };
    }

    // Pickups: Fuel cans, Nitro cells, Grip upgrade kits
    this.cans = [];
    const sp = this.spec.fuelSpacing;
    for (let wx = 460; wx < this.targetX - 180; wx += sp) {
      const info = this.terrainInfo(wx);
      const safeX = info.solid ? wx : wx + 130;
      this.cans.push({ x: safeX, type: 'fuel', collected: false });
      if (wx % (sp * 2) < sp && wx + sp * 0.5 < this.targetX - 220) {
        const nx = wx + sp * 0.5;
        if (this.terrainInfo(nx).solid) {
          this.cans.push({
            x: nx,
            type: (Math.floor(wx / sp) % 3 === 0) ? 'grip' : 'nitro',
            collected: false,
          });
        }
      }
    }

    // Camera state
    this.camX = this.player.x - 220;
    this.camY = 0;
    this.camZoom = this.cameraMode === 'WIDE' ? 0.84 : 1.0;

    // Weather particles (capped at 45)
    this.weatherDrops = [];
    for (let i = 0; i < 45; i++) {
      this.weatherDrops.push({
        x: Math.random() * this.W,
        y: Math.random() * this.H,
        speed: 45 + Math.random() * 140,
        size: 1.5 + Math.random() * 2.5,
        phase: Math.random() * TAU,
      });
    }

    // Banner callout
    this.bannerText = `STAGE ${this.spec.level}: ${this.spec.biome.name.toUpperCase()} — ${this.spec.objective.toUpperCase()}`;
    this.bannerTimer = 2.6;

    this._touchButtons = this._computeTouchButtons();
    this._bindTouchListeners();
  }

  _buildCourseFeatures() {
    this.bridges = [];
    this.gaps = [];
    this.patches = []; // mud or ice surface patches
    this.ramps = [];
    this.props = [];

    const bId = this.spec.biome.id;
    const len = this.targetX;

    // Rope bridges in Bridges biome (and occasional in Meadow/Canyon)
    if (bId === 'bridges' || (this.level >= 6 && this.level % 4 === 2)) {
      const count = bId === 'bridges' ? 3 + Math.floor(this.level / 4) : 2;
      const step = (len - 900) / count;
      for (let i = 0; i < count; i++) {
        const start = 580 + i * step;
        const width = 220 + (i % 2) * 50;
        const yLeft = this._baseHillY(start);
        const yRight = this._baseHillY(start + width);
        this.bridges.push({
          x0: start,
          x1: start + width,
          y0: yLeft,
          y1: yRight,
          sag: 0,
          sagVel: 0,
        });
      }
    }

    // Canyon gaps with wooden jump ramps in Canyon biome (and Alpine/Gravel higher levels)
    if (bId === 'canyon' || (this.level >= 16 && bId === 'alpine')) {
      const count = bId === 'canyon' ? 3 + Math.floor((this.level - 15) / 2) : 2;
      const step = (len - 1000) / count;
      for (let i = 0; i < count; i++) {
        const gapStart = 700 + i * step;
        const gapW = clamp(105 + this.level * 2.4 + (i % 2) * 20, 105, 175);
        // Ensure bridge doesn't overlap gap
        const overlapsBridge = this.bridges.some(
          (b) => gapStart < b.x1 + 40 && gapStart + gapW > b.x0 - 40
        );
        if (!overlapsBridge) {
          this.gaps.push({ x0: gapStart, x1: gapStart + gapW });
          this.ramps.push({ x0: gapStart - 85, x1: gapStart, height: 26 });
        }
      }
    }

    // Mud or Ice patches
    if (bId === 'mud' || bId === 'alpine' || bId === 'gravel') {
      const surface = bId === 'alpine' ? 'ice' : bId === 'mud' ? 'mud' : 'gravel';
      for (let wx = 520; wx < len - 350; wx += 410) {
        this.patches.push({ x0: wx, x1: wx + 150, surface });
      }
    }

    // Decorative surface props (grass, rocks, reeds, pines, cacti)
    for (let wx = 180; wx < len + 200; wx += 95) {
      const info = this.terrainInfo(wx);
      if (info.solid && info.surface !== 'bridge') {
        this.props.push({
          x: wx + ((wx * 37) % 35),
          scale: 0.75 + ((wx * 13) % 50) / 100,
          seed: (wx * 17) % 100,
        });
      }
    }
  }

  _baseHillY(x) {
    const amp = this.spec ? this.spec.hillAmp : 55;
    const freq = this.spec ? this.spec.hillFreq : 0.008;
    // Gentle flat start pad near x=0..220
    const startEase = clamp((x - 140) / 180, 0, 1);
    const wave =
      Math.sin(x * freq) * amp +
      Math.cos(x * freq * 2.35) * (amp * 0.45) +
      Math.sin(x * freq * 0.45) * (amp * 0.35);
    return 368 - wave * startEase;
  }

  terrainInfo(x) {
    // Check rope bridges first
    for (let i = 0; i < this.bridges.length; i++) {
      const b = this.bridges[i];
      if (x >= b.x0 && x <= b.x1) {
        const t = (x - b.x0) / (b.x1 - b.x0);
        const linearY = lerp(b.y0, b.y1, t);
        const catenary = Math.sin(t * Math.PI) * (16 + b.sag);
        const sway = Math.sin(this.time * 4.5 + t * Math.PI * 2) * 1.5;
        return {
          y: linearY + catenary + sway,
          solid: true,
          surface: 'bridge',
          bridgeIdx: i,
        };
      }
    }

    // Check canyon gaps
    for (let i = 0; i < this.gaps.length; i++) {
      const g = this.gaps[i];
      if (x > g.x0 && x < g.x1) {
        return { y: this.H + 220, solid: false, surface: 'gap', bridgeIdx: -1 };
      }
    }

    let y = this._baseHillY(x);
    let surface = 'turf';

    // Check jump ramps
    for (let i = 0; i < this.ramps.length; i++) {
      const r = this.ramps[i];
      if (x >= r.x0 && x <= r.x1) {
        const t = (x - r.x0) / (r.x1 - r.x0);
        y -= t * t * r.height;
        surface = 'ramp';
        break;
      }
    }

    // Check special surface patches
    if (surface === 'turf') {
      for (let i = 0; i < this.patches.length; i++) {
        const p = this.patches[i];
        if (x >= p.x0 && x <= p.x1) {
          surface = p.surface;
          break;
        }
      }
    }

    return { y, solid: true, surface, bridgeIdx: -1 };
  }

  _surfaceGrip(surface) {
    const base = this.spec.biome.baseGrip;
    switch (surface) {
      case 'ramp':
        return 1.05;
      case 'bridge':
        return 0.92;
      case 'gravel':
        return 0.76;
      case 'mud':
        return 0.52;
      case 'ice':
        return 0.44;
      default:
        return base;
    }
  }

  _bindTouchListeners() {
    this._unbindTouchListeners();
    if (!this.canvas) return;
    const toLogical = (clientX, clientY) => {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return { x: 0, y: 0 };
      return {
        x: ((clientX - rect.left) / rect.width) * this.W,
        y: ((clientY - rect.top) / rect.height) * this.H,
      };
    };
    this._onTouchStart = (e) => {
      this._touchVisible = true;
      for (const t of e.changedTouches) {
        this._touches.set(t.identifier, toLogical(t.clientX, t.clientY));
      }
      e.preventDefault();
    };
    this._onTouchMove = (e) => {
      for (const t of e.changedTouches) {
        this._touches.set(t.identifier, toLogical(t.clientX, t.clientY));
      }
      e.preventDefault();
    };
    this._onTouchEnd = (e) => {
      for (const t of e.changedTouches) {
        this._touches.delete(t.identifier);
      }
    };
    this.canvas.addEventListener('touchstart', this._onTouchStart, { passive: false });
    this.canvas.addEventListener('touchmove', this._onTouchMove, { passive: false });
    this.canvas.addEventListener('touchend', this._onTouchEnd);
    this.canvas.addEventListener('touchcancel', this._onTouchEnd);
  }

  _unbindTouchListeners() {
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
    this._unbindTouchListeners();
    super.teardown();
  }

  _computeTouchButtons() {
    const h = this.H;
    const w = this.W;
    return [
      { id: 'brk', label: 'BRK', sub: 'PITCH ↷', x: 18, y: h - 82, w: 86, h: 64, col: '#ef4444' },
      { id: 'nitro', label: 'NITRO', sub: 'BOOST', x: w - 208, y: h - 82, w: 86, h: 64, col: '#38bdf8' },
      { id: 'gas', label: 'GAS', sub: 'PITCH ↶', x: w - 108, y: h - 82, w: 90, h: 64, col: '#22c55e' },
      { id: 'cam', label: 'CAM', sub: '', x: w - 134, y: 14, w: 54, h: 42, col: '#94a3b8' },
      { id: 'pause', label: '❚❚', sub: '', x: w - 72, y: 14, w: 54, h: 42, col: '#facc15' },
    ];
  }

  _pollTouchButtons() {
    const active = { brk: false, nitro: false, gas: false, cam: false, pause: false };
    const pts = [];
    for (const p of this._touches.values()) pts.push(p);
    if (this.input?.pointer?.down) {
      this._touchVisible = true;
      pts.push({ x: this.input.pointer.x, y: this.input.pointer.y });
    }
    for (const b of this._touchButtons) {
      for (const p of pts) {
        if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
          active[b.id] = true;
          break;
        }
      }
    }
    return active;
  }

  update(dt) {
    this.time += dt;
    if (this.bannerTimer > 0) this.bannerTimer = Math.max(0, this.bannerTimer - dt);

    // Camera toggle (C key or touch CAM)
    const touchAct = this._pollTouchButtons();
    if (this.input.consumePress('KeyC') || (touchAct.cam && !this._prevTouchCam)) {
      this.cameraMode = this.cameraMode === 'CHASE' ? 'WIDE' : 'CHASE';
    }
    if (touchAct.pause && !this._prevTouchPause) {
      this.togglePause();
    }
    this._prevTouchCam = touchAct.cam;
    this._prevTouchPause = touchAct.pause;

    // Combine keyboard + portal touchControls + on-canvas touch buttons
    const tc = this.touchControls || {};
    const gas =
      this.input.anyDown(['KeyW', 'ArrowUp', 'KeyD', 'ArrowRight']) ||
      tc.gas ||
      tc.steerRight ||
      touchAct.gas;
    const brake =
      this.input.anyDown(['KeyS', 'ArrowDown', 'KeyA', 'ArrowLeft']) ||
      tc.brake ||
      tc.steerLeft ||
      touchAct.brk;
    const nitroPressed =
      this.input.anyDown(['Space', 'ShiftLeft', 'ShiftRight']) ||
      tc.drift ||
      touchAct.nitro;

    this._updatePlayer(dt, gas, brake, nitroPressed);
    this._updateBridges(dt);
    this._updateRival(dt);
    this._updatePickups();
    this._updateWeather(dt);

    // Smooth camera tracking
    const targetZoom = this.cameraMode === 'WIDE' ? 0.84 : 1.0;
    this.camZoom = lerp(this.camZoom, targetZoom, Math.min(1, dt * 6));
    const lookAhead = clamp(this.player.vx * 0.25, -40, 120);
    const targetCamX = this.player.x - 230 + lookAhead;
    const targetCamY = clamp((this.player.y - 310) * 0.35, -90, 80);
    this.camX = lerp(this.camX, targetCamX, Math.min(1, dt * 8));
    this.camY = lerp(this.camY, targetCamY, Math.min(1, dt * 5));

    // Sync backwards-compat fields
    this.x = this.player.x;
    this.fuel = this.player.fuel;

    // Score: distance + stunt bonus + fuel bonus
    const score = this.player.x * 0.45 + this.player.stuntScore;
    this.reportScore(score);

    // Check win / fail conditions
    this._checkEndConditions();
  }

  _updatePlayer(dt, gas, brake, nitroPressed) {
    const p = this.player;
    const subSteps = 2;
    const sdt = dt / subSteps;

    const halfWB = 19;
    const restLen = 14;
    const wheelR = 10;
    const gravity = 690;
    const kSpring = 360;
    const kDamp = 22;

    p.braking = !!brake;
    p.throttle = gas && p.fuel > 0 ? 1 : 0;
    p.boosting = !!(nitroPressed && p.nitro > 1 && p.fuel > 0);

    // Fuel & Nitro burn
    if (p.boosting) {
      p.nitro = Math.max(0, p.nitro - 34 * dt);
      p.fuel = Math.max(0, p.fuel - 11.5 * this.spec.fuelBurnMul * dt);
    } else if (gas && p.fuel > 0) {
      p.fuel = Math.max(0, p.fuel - 8.4 * this.spec.fuelBurnMul * dt);
    } else {
      p.fuel = Math.max(0, p.fuel - 1.55 * this.spec.fuelBurnMul * dt);
    }

    let anyRear = false;
    let anyFront = false;
    let avgSlopeAngle = 0;
    let avgSurface = 'turf';
    let onBridgeIdx = -1;

    for (let s = 0; s < subSteps; s++) {
      const cosA = Math.cos(p.angle);
      const sinA = Math.sin(p.angle);

      // Gravity
      p.vy += gravity * sdt;

      // Wheel hub positions along chassis local frame
      const rearX = p.x - cosA * halfWB - sinA * restLen;
      const rearY = p.y - sinA * halfWB + cosA * restLen;
      const frontX = p.x + cosA * halfWB - sinA * restLen;
      const frontY = p.y + sinA * halfWB + cosA * restLen;

      const rInfo = this.terrainInfo(rearX);
      const fInfo = this.terrainInfo(frontX);

      const rPen = rInfo.solid ? rearY + wheelR - rInfo.y : -1;
      const fPen = fInfo.solid ? frontY + wheelR - fInfo.y : -1;

      const rContact = rPen > 0;
      const fContact = fPen > 0;
      if (rContact) anyRear = true;
      if (fContact) anyFront = true;

      p.rearComp = rContact ? clamp(rPen, 0, 12) : lerp(p.rearComp, 0, 0.3);
      p.frontComp = fContact ? clamp(fPen, 0, 12) : lerp(p.frontComp, 0, 0.3);

      // Suspension spring-damper forces
      if (rContact) {
        const vRearY = p.vy - p.angVel * halfWB * cosA;
        const fn = Math.max(0, rPen * kSpring + vRearY * kDamp);
        p.vy -= fn * sdt;
        p.angVel += (fn * halfWB * 0.0115) * sdt;
        if (rPen > 11) {
          p.y -= (rPen - 11) * 0.65;
          if (p.vy > 0) p.vy *= 0.65;
        }
        if (rInfo.bridgeIdx >= 0) onBridgeIdx = rInfo.bridgeIdx;
        avgSurface = rInfo.surface;
      }

      if (fContact) {
        const vFrontY = p.vy + p.angVel * halfWB * cosA;
        const fn = Math.max(0, fPen * kSpring + vFrontY * kDamp);
        p.vy -= fn * sdt;
        p.angVel -= (fn * halfWB * 0.0115) * sdt;
        if (fPen > 11) {
          p.y -= (fPen - 11) * 0.65;
          if (p.vy > 0) p.vy *= 0.65;
        }
        if (fInfo.bridgeIdx >= 0) onBridgeIdx = fInfo.bridgeIdx;
        avgSurface = fInfo.surface;
      }

      const grounded = rContact || fContact;
      if (grounded) {
        const probeX = fContact ? frontX : rearX;
        const tL = this.terrainInfo(probeX - 6);
        const tR = this.terrainInfo(probeX + 6);
        const slopeA = tL.solid && tR.solid ? Math.atan2(tR.y - tL.y, 12) : 0;
        avgSlopeAngle = slopeA;

        const grip = this._surfaceGrip(avgSurface) * p.gripBonus;
        const maxSpd = (p.boosting ? 420 : 285) * this.spec.speedMul;

        if (p.boosting) {
          const boostAcc = 540 * grip;
          p.vx = Math.min(maxSpd, p.vx + Math.cos(slopeA) * boostAcc * sdt);
          p.vy += Math.sin(slopeA) * boostAcc * 0.45 * sdt;
        } else if (gas && p.fuel > 0) {
          const driveAcc = 330 * grip;
          p.vx = Math.min(maxSpd, p.vx + Math.cos(slopeA) * driveAcc * sdt);
          p.vy += Math.sin(slopeA) * driveAcc * 0.4 * sdt;
        } else if (brake) {
          const brkAcc = 340 * grip;
          p.vx = Math.max(-110, p.vx - brkAcc * sdt);
        } else {
          // Rolling drag
          p.vx *= Math.pow(0.55, sdt);
        }

        // Slope gravity component
        p.vx += Math.sin(slopeA) * 185 * sdt;

        // Wheelie / pitch torque even when single-wheel grounded
        if (gas && !fContact) p.angVel -= 3.2 * sdt;
        if (brake && !rContact) p.angVel += 3.2 * sdt;
        p.angVel *= Math.pow(0.18, sdt);
      } else {
        // Airborne mid-air pitch control
        const pitchTorque = 7.4;
        if (gas) p.angVel -= pitchTorque * sdt;
        if (brake) p.angVel += pitchTorque * sdt;
        if (p.boosting) {
          p.vx += Math.cos(p.angle) * 260 * sdt;
          p.vy += Math.sin(p.angle) * 180 * sdt;
        }
        p.angVel = clamp(p.angVel, -6.5, 6.5);
        p.angVel *= Math.pow(0.75, sdt);
      }

      p.x = Math.max(24, p.x + p.vx * sdt);
      p.y += p.vy * sdt;
      p.angle = wrapAngle(p.angle + p.angVel * sdt);
      p.wheelSpin += (p.vx * sdt) / wheelR;
    }

    // Bridge sag impulse
    if (onBridgeIdx >= 0) {
      this.bridges[onBridgeIdx].sagVel += 120 * dt;
    }

    p.rearContact = anyRear;
    p.frontContact = anyFront;
    const isGrounded = anyRear || anyFront;

    // Airborne flip & clean-landing tracking
    if (!isGrounded) {
      if (!p.airborne) {
        p.airborne = true;
        p.airTime = 0;
        p.airRotAccum = 0;
      }
      p.airTime += dt;
      p.airRotAccum += p.angVel * dt;

      if (Math.abs(p.airRotAccum) >= 5.35) {
        const dir = p.airRotAccum < 0 ? 'BACKFLIP!' : 'FRONTFLIP!';
        p.airRotAccum = 0;
        p.flips += 1;
        p.stuntScore += 120;
        p.nitro = Math.min(100, p.nitro + 35);
        this.fx.floatText(this._screenX(p.x), this._screenY(p.y) - 48, `${dir} +120`, '#facc15', 18);
        this.fx.burst(this._screenX(p.x), this._screenY(p.y), {
          count: 14,
          colors: ['#facc15', '#38bdf8', '#ffffff'],
          speed: 170,
        });
        if (this.sound?.score) this.sound.score();
      }
    } else if (p.airborne) {
      const landAir = p.airTime;
      p.airborne = false;
      p.airTime = 0;
      p.airRotAccum = 0;

      const angleDiff = Math.abs(wrapAngle(p.angle - avgSlopeAngle));
      if (landAir > 0.34 && angleDiff < 0.42 && anyRear && anyFront) {
        p.stuntScore += 55;
        p.nitro = Math.min(100, p.nitro + 18);
        this.fx.floatText(this._screenX(p.x), this._screenY(p.y) - 42, 'CLEAN LANDING! +55', '#38bdf8', 15);
        this.fx.ring(this._screenX(p.x), this._screenY(p.y) + 12, { color: '#38bdf8', maxRadius: 44 });
      } else if (landAir > 0.16 && landAir <= 0.34 && p.x - p.lastCrestSkimX > 180 && p.vx > 185) {
        p.lastCrestSkimX = p.x;
        p.stuntScore += 25;
        p.nitro = Math.min(100, p.nitro + 10);
        this.fx.floatText(this._screenX(p.x), this._screenY(p.y) - 38, 'CREST SKIM! +25', '#a7f3d0', 13);
      }
    }

    // Wheel-roost & exhaust particles
    if (isGrounded && (Math.abs(p.vx) > 45 || p.boosting)) {
      if (Math.random() < (p.boosting ? 0.85 : 0.45)) {
        const roostX = this._screenX(p.x - Math.cos(p.angle) * 20);
        const roostY = this._screenY(p.y + 16);
        this.fx.trail(roostX, roostY, {
          color: p.boosting ? '#38bdf8' : this.spec.biome.roostColor,
          size: p.boosting ? 5.5 : 4,
          life: 0.28,
          vx: -p.vx * 0.25,
          vy: -28 - Math.random() * 25,
        });
      }
    }

    // Roof-to-terrain inversion check
    const roofX = p.x + Math.sin(p.angle) * 22;
    const roofY = p.y - Math.cos(p.angle) * 22;
    const roofGround = this.terrainInfo(roofX);
    if (roofGround.solid && Math.cos(p.angle) < -0.22 && roofY >= roofGround.y - 3) {
      p.crashed = true;
      this.fx.shake(10, 0.35);
      this.fx.burst(this._screenX(roofX), this._screenY(roofY), {
        count: 26,
        colors: ['#ef4444', '#f97316', '#facc15'],
        speed: 240,
      });
      this.fx.floatText(this._screenX(p.x), this._screenY(p.y) - 45, 'ROLLOVER CRASH!', '#ef4444', 20);
    }

    // Stall timer when out of fuel
    if (p.fuel <= 0 && isGrounded && Math.abs(p.vx) < 12) {
      p.stallTimer += dt;
    } else {
      p.stallTimer = 0;
    }
  }

  _updateBridges(dt) {
    for (const b of this.bridges) {
      const springK = 28;
      const dampK = 5.5;
      b.sagVel += (-b.sag * springK - b.sagVel * dampK) * dt;
      b.sag = clamp(b.sag + b.sagVel * dt, -6, 26);
    }
  }

  _updateRival(dt) {
    const r = this.rival;
    if (!r) return;

    // Crest-aware AI pacing + balanced rubber-banding
    const tAhead = this.terrainInfo(r.x + 28);
    const tCurr = this.terrainInfo(r.x);
    const slope = tAhead.solid && tCurr.solid ? (tAhead.y - tCurr.y) / 28 : 0;

    // Slow slightly on steep crests, accelerate on downhills, rubber-band gently
    const distDiff = this.player.x - r.x;
    const catchup = clamp(distDiff * 0.14, -36, r.isBoss ? 52 : 34);
    const desiredSpeed = clamp(r.baseSpeed + catchup - slope * 55, 130, 340);

    r.vx = lerp(r.vx, desiredSpeed, Math.min(1, dt * 2.5));
    r.x += r.vx * dt;
    r.wheelSpin += (r.vx * dt) / 10;

    const info = this.terrainInfo(r.x);
    if (info.solid) {
      r.y = lerp(r.y, info.y - 22, Math.min(1, dt * 16));
      const tL = this.terrainInfo(r.x - 10);
      const tR = this.terrainInfo(r.x + 10);
      const targetAngle = tL.solid && tR.solid ? Math.atan2(tR.y - tL.y, 20) : 0;
      r.angle = lerp(r.angle, targetAngle, Math.min(1, dt * 10));
    } else {
      // Rival jumps canyon gaps cleanly
      r.y += Math.sin(this.time * 8) * 18 * dt;
    }

    if (r.x >= this.targetX) {
      r.finished = true;
    }
  }

  _updatePickups() {
    const p = this.player;
    for (const c of this.cans) {
      if (c.collected) continue;
      const cy = this.terrainInfo(c.x).y - 24;
      if (Math.hypot(c.x - p.x, cy - p.y) < 38) {
        c.collected = true;
        const sx = this._screenX(c.x);
        const sy = this._screenY(cy);
        if (c.type === 'fuel') {
          p.fuel = Math.min(100, p.fuel + 38);
          p.nitro = Math.min(100, p.nitro + 12);
          this.fx.burst(sx, sy, { count: 16, colors: ['#ef4444', '#facc15', '#4ade80'], speed: 160 });
          this.fx.floatText(sx, sy - 24, '+FUEL!', '#4ade80', 17);
        } else if (c.type === 'nitro') {
          p.nitro = Math.min(100, p.nitro + 45);
          p.stuntScore += 40;
          this.fx.burst(sx, sy, { count: 16, colors: ['#38bdf8', '#818cf8', '#ffffff'], speed: 170 });
          this.fx.floatText(sx, sy - 24, '+NITRO!', '#38bdf8', 17);
        } else {
          p.gripBonus = Math.min(1.45, p.gripBonus + 0.08);
          p.stuntScore += 60;
          this.fx.burst(sx, sy, { count: 16, colors: ['#facc15', '#fb923c', '#ffffff'], speed: 160 });
          this.fx.floatText(sx, sy - 24, '+GRIP UP!', '#facc15', 17);
        }
        if (this.sound?.score) this.sound.score();
      }
    }
  }

  _updateWeather(dt) {
    const wType = this.spec.biome.weather;
    for (const d of this.weatherDrops) {
      d.y += (wType === 'rain' ? d.speed * 2.4 : d.speed * 0.45) * dt;
      d.x -= (wType === 'rain' ? 75 : 24 + Math.sin(this.time * 2 + d.phase) * 18) * dt;
      if (d.y > this.H + 10) {
        d.y = -10;
        d.x = Math.random() * this.W;
      }
      if (d.x < -10) d.x = this.W + 10;
      if (d.x > this.W + 10) d.x = -10;
    }
  }

  _checkEndConditions() {
    const p = this.player;

    if (p.crashed) {
      this.failGame();
      return;
    }
    if (p.y > this.H + 60) {
      this.fx.floatText(this._screenX(p.x), this.H - 60, 'CANYON FALL!', '#ef4444', 20);
      this.failGame();
      return;
    }
    if (p.fuel <= 0 && p.stallTimer >= 0.75) {
      this.fx.floatText(this._screenX(p.x), this._screenY(p.y) - 45, 'OUT OF FUEL!', '#ef4444', 20);
      this.failGame();
      return;
    }
    if (this.spec.objective === 'Time Attack' && this.time > this.spec.cutoffTime) {
      this.fx.floatText(this.W / 2, this.H / 2 - 40, 'TIME EXPIRED!', '#ef4444', 22);
      this.failGame();
      return;
    }
    if (this.spec.isBoss && this.rival && this.rival.finished && p.x < this.targetX) {
      this.fx.floatText(this.W / 2, this.H / 2 - 40, `${this.rival.name.toUpperCase()} WINS!`, '#ef4444', 22);
      this.failGame();
      return;
    }

    if (p.x >= this.targetX) {
      if (this.spec.objective === 'Stunt Trial' && p.stuntScore < this.spec.stuntGoal) {
        this.fx.floatText(this.W / 2, this.H / 2 - 40, `NEED ${this.spec.stuntGoal} STUNT PTS!`, '#ef4444', 20);
        this.failGame();
        return;
      }

      let stars = 1;
      const beatRival = !this.rival || !this.rival.finished;
      const underPar = this.time <= this.spec.parTime;
      if (p.fuel >= 22 && beatRival) stars = 2;
      if (p.fuel >= 40 && beatRival && (underPar || p.stuntScore >= 120)) stars = 3;
      this.finishStage(stars);
    }
  }

  _screenX(wx) {
    return (wx - this.camX) * this.camZoom;
  }

  _screenY(wy) {
    return (wy - this.camY) * this.camZoom;
  }

  draw(ctx) {
    const w = this.W;
    const h = this.H;
    const b = this.spec.biome;

    drawSky(ctx, w, h, b.skyTop, b.skyMid, b.skyBot, {
      time: this.time,
      sun: { x: 760, y: 105, r: 40, color: b.sunColor },
      clouds: 5,
    });
    drawParallaxHills(ctx, w, h, this.camX * 0.25, [
      { color: b.hillColors[0], speed: 0.2, baseY: 315, amp: 36, freq: 0.0045 },
      { color: b.hillColors[1], speed: 0.5, baseY: 355, amp: 26, freq: 0.007 },
    ]);

    ctx.save();
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-this.camX, -this.camY);

    const viewLeft = this.camX - 40;
    const viewRight = this.camX + w / this.camZoom + 60;

    this._drawTerrain(ctx, viewLeft, viewRight, h + 160);
    this._drawBridges(ctx, viewLeft, viewRight);
    this._drawProps(ctx, viewLeft, viewRight);
    this._drawSignpostsAndFinish(ctx, viewLeft, viewRight);
    this._drawPickups(ctx, viewLeft, viewRight);

    if (this.rival) {
      this._drawRig(ctx, this.rival, true);
    }
    this._drawRig(ctx, this.player, false);

    ctx.restore();

    this._drawWeather(ctx);
    this._drawHud(ctx);
    this._drawTouchControls(ctx);
  }

  _drawTerrain(ctx, viewLeft, viewRight, bottomY) {
    const b = this.spec.biome;
    const step = 12;
    const startX = Math.floor(viewLeft / step) * step;

    // Draw contiguous solid segments (splitting around canyon gaps)
    let segPts = [];
    const flushSegment = () => {
      if (segPts.length < 2) {
        segPts = [];
        return;
      }
      // Striated soil cross-section
      ctx.fillStyle = b.soilDeep;
      ctx.beginPath();
      ctx.moveTo(segPts[0].x, bottomY);
      for (const pt of segPts) ctx.lineTo(pt.x, pt.y);
      ctx.lineTo(segPts[segPts.length - 1].x, bottomY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = b.soilMid;
      ctx.beginPath();
      ctx.moveTo(segPts[0].x, bottomY);
      for (const pt of segPts) ctx.lineTo(pt.x, pt.y);
      ctx.lineTo(segPts[segPts.length - 1].x, bottomY);
      ctx.lineTo(segPts[segPts.length - 1].x, segPts[segPts.length - 1].y + 85);
      for (let i = segPts.length - 1; i >= 0; i--) {
        ctx.lineTo(segPts[i].x, segPts[i].y + 85);
      }
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = b.soilTop;
      ctx.beginPath();
      ctx.moveTo(segPts[0].x, segPts[0].y + 34);
      for (const pt of segPts) ctx.lineTo(pt.x, pt.y);
      for (let i = segPts.length - 1; i >= 0; i--) {
        ctx.lineTo(segPts[i].x, segPts[i].y + 34);
      }
      ctx.closePath();
      ctx.fill();

      // Stroke ONLY the top turf/crust edge (never the closed polygon bottom!)
      ctx.strokeStyle = b.crustColor;
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(segPts[0].x, segPts[0].y);
      for (let i = 1; i < segPts.length; i++) ctx.lineTo(segPts[i].x, segPts[i].y);
      ctx.stroke();

      // Highlight surface patches (mud/ice/ramp)
      for (let i = 1; i < segPts.length; i++) {
        const prev = segPts[i - 1];
        const cur = segPts[i];
        if (cur.surface === 'mud' || cur.surface === 'ice' || cur.surface === 'ramp') {
          ctx.strokeStyle =
            cur.surface === 'ice'
              ? '#7dd3fc'
              : cur.surface === 'mud'
              ? '#451a03'
              : '#f59e0b';
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(cur.x, cur.y);
          ctx.stroke();
        }
      }

      segPts = [];
    };

    for (let wx = startX; wx <= viewRight; wx += step) {
      const info = this.terrainInfo(wx);
      if (info.solid && info.surface !== 'bridge') {
        segPts.push({ x: wx, y: info.y, surface: info.surface });
      } else {
        flushSegment();
      }
    }
    flushSegment();
  }

  _drawBridges(ctx, viewLeft, viewRight) {
    for (const b of this.bridges) {
      if (b.x1 < viewLeft || b.x0 > viewRight) continue;
      // Pylons
      ctx.fillStyle = '#451a03';
      ctx.fillRect(b.x0 - 8, b.y0 - 42, 14, 65);
      ctx.fillRect(b.x1 - 6, b.y1 - 42, 14, 65);

      // Suspension cables
      ctx.strokeStyle = '#d6d3d1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(b.x0, b.y0 - 38);
      ctx.quadraticCurveTo((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2 + 6 + b.sag, b.x1, b.y1 - 38);
      ctx.stroke();

      // Planks
      const plankW = 18;
      for (let px = b.x0; px < b.x1; px += plankW) {
        const info = this.terrainInfo(px + plankW * 0.5);
        const infoN = this.terrainInfo(px + plankW);
        const ang = Math.atan2(infoN.y - info.y, plankW * 0.5);
        ctx.save();
        ctx.translate(px + plankW * 0.5, info.y);
        ctx.rotate(ang);
        ctx.fillStyle = '#92400e';
        ctx.fillRect(-plankW * 0.45, -3, plankW * 0.9, 8);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1;
        ctx.strokeRect(-plankW * 0.45, -3, plankW * 0.9, 8);
        ctx.restore();
      }
    }
  }

  _drawProps(ctx, viewLeft, viewRight) {
    const type = this.spec.biome.propType;
    for (const pr of this.props) {
      if (pr.x < viewLeft || pr.x > viewRight) continue;
      const info = this.terrainInfo(pr.x);
      if (!info.solid) continue;
      const y = info.y;
      ctx.save();
      ctx.translate(pr.x, y);
      ctx.scale(pr.scale, pr.scale);
      if (type === 'grass' || type === 'bridge') {
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-4, 0);
        ctx.lineTo(-8, -12);
        ctx.moveTo(0, 0);
        ctx.lineTo(1, -15);
        ctx.moveTo(4, 0);
        ctx.lineTo(9, -11);
        ctx.stroke();
      } else if (type === 'rock') {
        ctx.fillStyle = '#57534e';
        ctx.beginPath();
        ctx.moveTo(-12, 2);
        ctx.lineTo(-6, -12);
        ctx.lineTo(7, -10);
        ctx.lineTo(13, 2);
        ctx.closePath();
        ctx.fill();
      } else if (type === 'cactus') {
        ctx.fillStyle = '#15803d';
        ctx.fillRect(-4, -26, 8, 26);
        ctx.fillRect(-11, -18, 7, 5);
        ctx.fillRect(-11, -24, 4, 8);
        ctx.fillRect(4, -14, 7, 5);
        ctx.fillRect(7, -21, 4, 9);
      } else if (type === 'reed') {
        ctx.strokeStyle = '#3f6212';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-3, 0);
        ctx.lineTo(-5, -18);
        ctx.moveTo(3, 0);
        ctx.lineTo(6, -16);
        ctx.stroke();
        ctx.fillStyle = '#451a03';
        ctx.fillRect(-6.5, -22, 3, 7);
      } else if (type === 'pine') {
        ctx.fillStyle = '#0f766e';
        ctx.beginPath();
        ctx.moveTo(0, -34);
        ctx.lineTo(-14, -6);
        ctx.lineTo(14, -6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(0, -34);
        ctx.lineTo(-7, -20);
        ctx.lineTo(7, -20);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawSignpostsAndFinish(ctx, viewLeft, viewRight) {
    // Distance signposts every 500m
    for (let sx = 500; sx < this.targetX - 150; sx += 500) {
      if (sx < viewLeft || sx > viewRight) continue;
      const info = this.terrainInfo(sx);
      if (!info.solid) continue;
      ctx.fillStyle = '#475569';
      ctx.fillRect(sx - 2, info.y - 42, 4, 42);
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(sx - 22, info.y - 60, 44, 20, 4);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 10px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${sx}m`, sx, info.y - 46);
    }

    // Checkered Finish Arch at targetX
    if (this.targetX >= viewLeft - 80 && this.targetX <= viewRight + 80) {
      const fy = this.terrainInfo(this.targetX).y;
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(this.targetX - 6, fy - 125, 12, 125);
      // Banner
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(this.targetX - 42, fy - 125, 84, 28);
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 6; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#0f172a';
          ctx.fillRect(this.targetX - 42 + c * 14, fy - 125 + r * 14, 14, 14);
        }
      }
      ctx.fillStyle = '#facc15';
      ctx.font = '800 12px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FINISH', this.targetX, fy - 132);
    }
  }

  _drawPickups(ctx, viewLeft, viewRight) {
    for (const c of this.cans) {
      if (c.collected || c.x < viewLeft || c.x > viewRight) continue;
      const baseY = this.terrainInfo(c.x).y;
      const cy = baseY - 30 + Math.sin(this.time * 4 + c.x * 0.05) * 4;
      if (c.type === 'fuel') {
        drawBevelBlock(ctx, c.x - 12, cy, 24, 28, '#ef4444', '#991b1b', 4, '#fecaca');
        ctx.fillStyle = '#fde047';
        ctx.fillRect(c.x - 6, cy + 8, 12, 12);
        ctx.fillStyle = '#991b1b';
        ctx.font = '800 9px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('F', c.x, cy + 17);
      } else if (c.type === 'nitro') {
        drawBevelBlock(ctx, c.x - 10, cy, 20, 28, '#0284c7', '#1e3a8a', 5, '#bae6fd');
        ctx.fillStyle = '#facc15';
        ctx.font = '800 11px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('⚡', c.x, cy + 18);
      } else {
        drawBevelBlock(ctx, c.x - 12, cy + 2, 24, 24, '#f59e0b', '#b45309', 5, '#fef08a');
        ctx.fillStyle = '#0f172a';
        ctx.font = '800 9px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('GRIP', c.x, cy + 17);
      }
    }
  }

  _drawRig(ctx, rig, isRival) {
    const halfWB = 19;
    const restLen = 14;
    const rearComp = isRival ? 2 : rig.rearComp;
    const frontComp = isRival ? 2 : rig.frontComp;
    const c1 = isRival ? rig.color1 : '#facc15';
    const c2 = isRival ? rig.color2 : '#ca8a04';
    const hi = isRival ? '#fecaca' : '#fef08a';

    ctx.save();
    ctx.translate(rig.x, rig.y);
    ctx.rotate(rig.angle);

    // Nitrous / Exhaust flame
    if (!isRival && rig.boosting) {
      const fLen = 18 + Math.random() * 14;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(-25, 2);
      ctx.lineTo(-25 - fLen, -3);
      ctx.lineTo(-25 - fLen * 0.7, 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(-25, 2);
      ctx.lineTo(-25 - fLen * 0.55, 0);
      ctx.lineTo(-25 - fLen * 0.4, 4);
      ctx.closePath();
      ctx.fill();
    }

    // Visible coil-over suspension springs
    const wheelOffsets = [
      { wx: -halfWB, wy: restLen - rearComp },
      { wx: halfWB, wy: restLen - frontComp },
    ];
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2.5;
    for (const wPos of wheelOffsets) {
      ctx.beginPath();
      ctx.moveTo(wPos.wx * 0.8, 0);
      ctx.lineTo(wPos.wx, wPos.wy);
      ctx.stroke();
    }

    // Main off-road buggy chassis
    drawBevelBlock(ctx, -24, -10, 48, 17, c1, c2, 5, hi);

    // Roll cage & Barnaby driver silhouette with tinted visor
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-12, -10);
    ctx.lineTo(-7, -24);
    ctx.lineTo(9, -24);
    ctx.lineTo(15, -10);
    ctx.stroke();

    // Driver helmet + visor
    ctx.fillStyle = isRival ? '#e2e8f0' : '#ef4444';
    ctx.beginPath();
    ctx.arc(0, -17, 6.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(1, -20, 6, 4);

    // Headlight & brake taillight
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(22, -6, 3, 6);
    if (!isRival && rig.braking) {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-26, -6, 4, 7);
    }

    // Rotating knobby tires with alloy rims
    for (const wPos of wheelOffsets) {
      ctx.save();
      ctx.translate(wPos.wx, wPos.wy);
      ctx.rotate(rig.wheelSpin);
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, TAU);
      ctx.fill();
      // Knobby lugs
      ctx.fillStyle = '#1e293b';
      for (let k = 0; k < 6; k++) {
        const ka = (k * TAU) / 6;
        ctx.fillRect(Math.cos(ka) * 8.5 - 2, Math.sin(ka) * 8.5 - 2, 4, 4);
      }
      // Alloy rim
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(0, 0, 4.8, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#475569';
      ctx.fillRect(-3.5, -1, 7, 2);
      ctx.fillRect(-1, -3.5, 2, 7);
      ctx.restore();
    }

    if (isRival) {
      ctx.fillStyle = rig.isBoss ? '#ef4444' : '#60a5fa';
      ctx.font = '800 10px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(rig.isBoss ? `BOSS: ${rig.name}` : rig.name, 0, -30);
    }

    ctx.restore();
  }

  _drawWeather(ctx) {
    const wType = this.spec.biome.weather;
    ctx.save();
    for (const d of this.weatherDrops) {
      if (wType === 'rain') {
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - 4, d.y + 11);
        ctx.stroke();
      } else if (wType === 'snow') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size, 0, TAU);
        ctx.fill();
      } else {
        ctx.fillStyle =
          wType === 'dust'
            ? 'rgba(253, 186, 116, 0.35)'
            : 'rgba(254, 240, 138, 0.35)';
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size * 0.9, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  _drawHud(ctx) {
    const w = this.W;
    const p = this.player;

    // Top-left stage/biome/objective badge
    ctx.save();
    ctx.fillStyle = 'rgba(10, 15, 30, 0.78)';
    ctx.beginPath();
    ctx.roundRect(14, 12, 315, 62, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.38)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.font = '800 13px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      `STAGE ${this.spec.level}/30 • ${this.spec.biome.name.toUpperCase()}`,
      26,
      33
    );
    ctx.fillStyle = '#bae6fd';
    ctx.font = '600 11px Inter, system-ui, sans-serif';
    const objExtra =
      this.spec.objective === 'Time Attack'
        ? ` (${Math.max(0, Math.ceil(this.spec.cutoffTime - this.time))}s left)`
        : this.spec.objective === 'Stunt Trial'
        ? ` (${p.stuntScore}/${this.spec.stuntGoal} pts)`
        : '';
    ctx.fillText(
      `${this.spec.objective}${objExtra} • Grip x${p.gripBonus.toFixed(2)}`,
      26,
      51
    );
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 10px Inter, system-ui, sans-serif';
    ctx.fillText(`CAM: ${this.cameraMode} [C] • Flips: ${p.flips}`, 26, 66);

    // Top-center horizontal stage progress track
    const trackX = 345;
    const trackW = 285;
    ctx.fillStyle = 'rgba(10, 15, 30, 0.78)';
    ctx.beginPath();
    ctx.roundRect(trackX, 12, trackW, 44, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.stroke();

    const barX = trackX + 16;
    const barW = trackW - 32;
    const barY = 36;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.fillRect(barX, barY, barW, 5);

    // Fuel can dots on progress track
    for (const c of this.cans) {
      if (c.collected || c.type !== 'fuel') continue;
      const rx = barX + clamp(c.x / this.targetX, 0, 1) * barW;
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(rx - 1.5, barY - 2, 3, 9);
    }

    // Rival marker
    if (this.rival) {
      const rx = barX + clamp(this.rival.x / this.targetX, 0, 1) * barW;
      ctx.fillStyle = this.rival.isBoss ? '#ef4444' : '#3b82f6';
      ctx.beginPath();
      ctx.arc(rx, barY + 2.5, 5, 0, TAU);
      ctx.fill();
    }

    // Player marker
    const px = barX + clamp(p.x / this.targetX, 0, 1) * barW;
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(px, barY + 2.5, 6, 0, TAU);
    ctx.fill();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 11px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `${Math.round(p.x)} / ${this.targetX} m`,
      trackX + trackW / 2,
      27
    );

    // Top-right Fuel & Nitrous Gauges + Speedometer
    const rx = w - 310;
    ctx.fillStyle = 'rgba(10, 15, 30, 0.78)';
    ctx.beginPath();
    ctx.roundRect(rx, 12, 166, 62, 12);
    ctx.fill();
    ctx.strokeStyle = p.fuel < 25 ? '#ef4444' : 'rgba(74, 222, 128, 0.35)';
    ctx.stroke();

    // Pulsing low-fuel warning
    const lowFuelPulse = p.fuel < 25 ? 0.55 + 0.45 * Math.sin(this.time * 12) : 1;
    ctx.fillStyle = `rgba(239, 68, 68, ${lowFuelPulse})`;
    ctx.font = '700 10px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = p.fuel < 25 ? `rgba(239,68,68,${lowFuelPulse})` : '#4ade80';
    ctx.fillText(`FUEL ${Math.round(p.fuel)}%`, rx + 12, 29);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(rx + 12, 33, 142, 7);
    ctx.fillStyle = p.fuel < 25 ? '#ef4444' : '#22c55e';
    ctx.fillRect(rx + 12, 33, 142 * (p.fuel / 100), 7);

    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`NITRO ${Math.round(p.nitro)}%`, rx + 12, 54);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(rx + 12, 58, 142, 7);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(rx + 12, 58, 142 * (p.nitro / 100), 7);

    // Speedometer dial (bottom center-left)
    const dialX = 152;
    const dialY = this.H - 46;
    const speedKmh = Math.round(Math.abs(p.vx) * 0.42);
    ctx.fillStyle = 'rgba(10, 15, 30, 0.78)';
    ctx.beginPath();
    ctx.arc(dialX, dialY, 34, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = p.boosting ? '#38bdf8' : 'rgba(250, 204, 21, 0.5)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 16px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${speedKmh}`, dialX, dialY + 2);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 9px Inter, system-ui, sans-serif';
    ctx.fillText('KM/H', dialX, dialY + 15);

    // Stage Banner
    if (this.bannerTimer > 0) {
      const alpha = clamp(this.bannerTimer, 0, 1);
      ctx.fillStyle = `rgba(10, 15, 30, ${0.86 * alpha})`;
      ctx.beginPath();
      ctx.roundRect(w / 2 - 230, 74, 460, 34, 10);
      ctx.fill();
      ctx.fillStyle = `rgba(250, 204, 21, ${alpha})`;
      ctx.font = '800 13px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(this.bannerText, w / 2, 95);
    }

    ctx.restore();
  }

  _drawTouchControls(ctx) {
    if (!this._touchVisible) return;
    const active = this._pollTouchButtons();
    ctx.save();
    for (const b of this._touchButtons) {
      const pressed = active[b.id];
      ctx.fillStyle = pressed
        ? 'rgba(255, 255, 255, 0.28)'
        : 'rgba(10, 15, 30, 0.62)';
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, 12);
      ctx.fill();
      ctx.strokeStyle = b.col;
      ctx.lineWidth = pressed ? 2.5 : 1.5;
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 13px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(b.label, b.x + b.w / 2, b.y + (b.sub ? 28 : 26));
      if (b.sub) {
        ctx.fillStyle = b.col;
        ctx.font = '700 9px Inter, system-ui, sans-serif';
        ctx.fillText(b.sub, b.x + b.w / 2, b.y + 46);
      }
    }
    ctx.restore();
  }
}

export default HillClimbHeroes;
