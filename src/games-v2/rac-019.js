import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

const DEG = Math.PI / 180;

const VEHICLE_CLASSES = {
  sedan: {
    id: 'sedan',
    label: 'SEDAN',
    w: 44,
    h: 22,
    wheelbase: 30,
    maxFwd: 175,
    maxRev: -115,
    accel: 290,
    maxSteer: 0.62,
    steerRate: 3.6,
    colorTop: '#38bdf8',
    colorBot: '#0284c7',
    rim: '#e0f2fe',
    hasTrailer: false,
  },
  van: {
    id: 'van',
    label: 'VAN',
    w: 54,
    h: 26,
    wheelbase: 36,
    maxFwd: 155,
    maxRev: -100,
    accel: 250,
    maxSteer: 0.56,
    steerRate: 3.1,
    colorTop: '#f8fafc',
    colorBot: '#cbd5e1',
    rim: '#38bdf8',
    hasTrailer: false,
  },
  trailer: {
    id: 'trailer',
    label: 'HAULER',
    w: 38,
    h: 24,
    wheelbase: 26,
    maxFwd: 142,
    maxRev: -92,
    accel: 225,
    maxSteer: 0.58,
    steerRate: 2.9,
    colorTop: '#fb923c',
    colorBot: '#c2410c',
    rim: '#fed7aa',
    hasTrailer: true,
    trailerW: 54,
    trailerH: 25,
    hitchOffset: -14,
    trailerAxle: 38,
  },
  limo: {
    id: 'limo',
    label: 'VIP LIMO',
    w: 68,
    h: 24,
    wheelbase: 48,
    maxFwd: 150,
    maxRev: -95,
    accel: 240,
    maxSteer: 0.50,
    steerRate: 2.8,
    colorTop: '#334155',
    colorBot: '#0f172a',
    rim: '#facc15',
    hasTrailer: false,
  },
};

const TIER_THEMES = [
  {
    name: 'Urban Lot',
    asphalt: '#1b2432',
    slab: '#202b3c',
    seam: 'rgba(255,255,255,0.05)',
    curb: '#94a3b8',
    accent: '#38bdf8',
    night: false,
  },
  {
    name: 'Street Curb',
    asphalt: '#161e2b',
    slab: '#1c2636',
    seam: 'rgba(56,189,248,0.08)',
    curb: '#64748b',
    accent: '#f472b6',
    night: false,
  },
  {
    name: 'Multi-Story Deck',
    asphalt: '#262d38',
    slab: '#2d3644',
    seam: 'rgba(255,255,255,0.07)',
    curb: '#cbd5e1',
    accent: '#facc15',
    night: false,
  },
  {
    name: 'Night Garage',
    asphalt: '#101520',
    slab: '#151c2b',
    seam: 'rgba(148,163,184,0.06)',
    curb: '#475569',
    accent: '#22d3ee',
    night: true,
  },
  {
    name: 'Loading Dock',
    asphalt: '#1f2428',
    slab: '#272d33',
    seam: 'rgba(250,204,21,0.07)',
    curb: '#fbbf24',
    accent: '#fb923c',
    night: false,
  },
  {
    name: 'VIP Valet',
    asphalt: '#131722',
    slab: '#191f2e',
    seam: 'rgba(250,204,21,0.08)',
    curb: '#e2e8f0',
    accent: '#a855f7',
    night: false,
  },
];

const PARKED_COLORS = [
  ['#ef4444', '#991b1b'],
  ['#f59e0b', '#b45309'],
  ['#10b981', '#065f46'],
  ['#8b5cf6', '#5b21b6'],
  ['#ec4899', '#9d174d'],
  ['#64748b', '#334155'],
];

function normAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function getObbCorners(obb) {
  const c = Math.cos(obb.angle || 0);
  const s = Math.sin(obb.angle || 0);
  const hw = obb.w * 0.5;
  const hh = obb.h * 0.5;
  return [
    { x: obb.x + c * hw - s * hh, y: obb.y + s * hw + c * hh },
    { x: obb.x - c * hw - s * hh, y: obb.y - s * hw + c * hh },
    { x: obb.x - c * hw + s * hh, y: obb.y - s * hw - c * hh },
    { x: obb.x + c * hw + s * hh, y: obb.y + s * hw - c * hh },
  ];
}

function projectCorners(corners, ax, ay) {
  let min = corners[0].x * ax + corners[0].y * ay;
  let max = min;
  for (let i = 1; i < corners.length; i++) {
    const p = corners[i].x * ax + corners[i].y * ay;
    if (p < min) min = p;
    if (p > max) max = p;
  }
  return [min, max];
}

function satIntersect(obbA, obbB) {
  const cA = getObbCorners(obbA);
  const cB = getObbCorners(obbB);
  const angA = obbA.angle || 0;
  const angB = obbB.angle || 0;
  const axes = [
    { x: Math.cos(angA), y: Math.sin(angA) },
    { x: -Math.sin(angA), y: Math.cos(angA) },
    { x: Math.cos(angB), y: Math.sin(angB) },
    { x: -Math.sin(angB), y: Math.cos(angB) },
  ];

  let minOverlap = Infinity;
  let bestAxis = null;

  for (let i = 0; i < 4; i++) {
    const ax = axes[i].x;
    const ay = axes[i].y;
    const [minA, maxA] = projectCorners(cA, ax, ay);
    const [minB, maxB] = projectCorners(cB, ax, ay);
    const overlap = Math.min(maxA, maxB) - Math.max(minA, minB);
    if (overlap <= 0) return null;
    if (overlap < minOverlap) {
      minOverlap = overlap;
      bestAxis = { x: ax, y: ay };
    }
  }

  const dx = obbA.x - obbB.x;
  const dy = obbA.y - obbB.y;
  if (dx * bestAxis.x + dy * bestAxis.y < 0) {
    bestAxis.x = -bestAxis.x;
    bestAxis.y = -bestAxis.y;
  }

  return { overlap: minOverlap, nx: bestAxis.x, ny: bestAxis.y };
}

function pointToObbDistance(px, py, obb) {
  const ang = -(obb.angle || 0);
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const dx = px - obb.x;
  const dy = py - obb.y;
  const lx = dx * c - dy * s;
  const ly = dx * s + dy * c;
  const qx = Math.max(0, Math.abs(lx) - obb.w * 0.5);
  const qy = Math.max(0, Math.abs(ly) - obb.h * 0.5);
  return Math.hypot(qx, qy);
}

function isObbInsideBay(obb, bay, margin = 2.5) {
  const corners = getObbCorners(obb);
  const ang = -(bay.targetAngle || 0);
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const hw = bay.w * 0.5 + margin;
  const hh = bay.h * 0.5 + margin;
  for (let i = 0; i < 4; i++) {
    const dx = corners[i].x - bay.x;
    const dy = corners[i].y - bay.y;
    const lx = dx * c - dy * s;
    const ly = dx * s + dy * c;
    if (Math.abs(lx) > hw || Math.abs(ly) > hh) return false;
  }
  return true;
}

function computeAckermannAngles(steerAngle, wheelbase, trackWidth) {
  if (Math.abs(steerAngle) < 0.002) return { left: 0, right: 0 };
  const R = wheelbase / Math.tan(Math.abs(steerAngle));
  const inner = Math.atan(wheelbase / Math.max(8, R - trackWidth * 0.5));
  const outer = Math.atan(wheelbase / (R + trackWidth * 0.5));
  return steerAngle > 0
    ? { left: outer, right: inner }
    : { left: -inner, right: -outer };
}

export class ParkingPerfection extends BaseCanvas2DGame {
  getControls() {
    return 'W/S or ↑/↓: Gas/Rev • A/D or ←/→: Steer • Space: Brake • Shift: Precision • C: Cam • P: Pause • R: Restart • Touch: On-screen Pedals, Steer & PREC/CAM';
  }

  setupWorld() {
    this.time = 0;
    this.lvl = Math.max(1, Math.min(30, this.level || 1));
    this.stage = this.buildStage(this.lvl);
    this.spec = VEHICLE_CLASSES[this.stage.vehicleType] || VEHICLE_CLASSES.sedan;
    this.theme = TIER_THEMES[this.stage.tier] || TIER_THEMES[0];

    this.car = {
      x: this.stage.spawn.x,
      y: this.stage.spawn.y,
      angle: this.stage.spawn.angle,
      speed: 0,
      steerAngle: 0,
      trailerAngle: this.stage.spawn.angle,
      jackknifeTime: 0,
    };

    this.bays = this.stage.bays;
    this.bayIndex = 0;
    this.bayBonusScore = 0;
    this.pendingObstacles = [];
    this.obstacles = [...this.stage.obstacles];
    this.movers = this.stage.movers ? this.stage.movers.map((m) => ({ ...m })) : [];
    this.laneArrows = this.stage.laneArrows || [];
    this.hazardZones = this.stage.hazardZones || [];

    this.scrapes = 0;
    this.maxScrapes = this.stage.maxScrapes;
    this.timeLeft = this.stage.timeLeft;
    this.initialTime = this.stage.timeLeft;
    this.parkedTime = 0;
    this.hitCooldown = 0;
    this.bumpCooldown = 0;
    this.jackknifeWarnTimer = 0;
    this.failReason = '';
    this.camMode = 'OVERVIEW';
    this.cam = { x: this.W * 0.5, y: this.H * 0.5, zoom: 1 };
    this.cornerDists = [999, 999, 999, 999];
    this.trailerCornerDists = [999, 999, 999, 999];
    this.minRadarDist = 999;
    this.beepTimer = 0;
    this.braking = false;
    this.reversing = false;
    this.precisionMode = false;
    this.touchPrecision = false;
    this._lastGear = 'N';
    this.bayAligned = false;
    this.angleAligned = false;
    this.inOilZone = false;
    this.inRedZone = false;
    this.nearMissCombo = 0;
    this.nearMissCooldown = 0;
    this.surgeTimer = 0;
    this.yieldCooldown = 0;
    this.jackknifeWarn = false;
    this.jackknifeRatio = 0;
    this.lastAngErrDeg = 0;
    this.lastClearBreakdown = null;
    this.smokeTimer = 0;
    this._surfacePattern = null;
    this._surfacePatternTier = -1;
    this.tireMarks = [];

    this._setupTouchControls();
  }

  _setupTouchControls() {
    this._touchBtns = [
      { id: 'left', label: '◀', x: 16, y: 464, w: 68, h: 58 },
      { id: 'right', label: '▶', x: 94, y: 464, w: 68, h: 58 },
      { id: 'prec', label: 'PREC', x: 642, y: 464, w: 64, h: 58, toggle: true },
      { id: 'rev', label: 'REV', x: 714, y: 464, w: 68, h: 58 },
      { id: 'brake', label: 'BRK', x: 790, y: 464, w: 68, h: 58 },
      { id: 'gas', label: 'GAS', x: 866, y: 464, w: 76, h: 58 },
      { id: 'restart', label: '↻', x: 744, y: 58, w: 54, h: 42, toggle: true },
      { id: 'pause', label: '❚❚', x: 806, y: 58, w: 58, h: 42, toggle: true },
      { id: 'cam', label: 'CAM', x: 872, y: 58, w: 70, h: 42, toggle: true },
    ];
    this._pauseBtns = [
      { id: 'resume', label: 'RESUME', x: this.W / 2 - 145, y: this.H / 2 + 12, w: 135, h: 46 },
      { id: 'restart', label: 'RESTART', x: this.W / 2 + 10, y: this.H / 2 + 12, w: 135, h: 46 },
    ];
    this.touchState = { left: false, right: false, rev: false, brake: false, gas: false };
    this._activeTouches = new Map();

    const coarse = typeof window !== 'undefined' && (
      'ontouchstart' in window ||
      (navigator && navigator.maxTouchPoints > 0) ||
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches)
    );
    this._showTouchControls = Boolean(coarse);

    if (this._touchHandlerAttached && this._boundCanvas === this.canvas) return;
    this._removeTouchListeners();

    if (!this.canvas) return;
    this._boundCanvas = this.canvas;
    const toCanvasCoords = (clientX, clientY) => {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return { x: -1, y: -1 };
      return {
        x: ((clientX - rect.left) / rect.width) * this.W,
        y: ((clientY - rect.top) / rect.height) * this.H,
      };
    };

    const hitBtn = (pt, slop = 0) => {
      for (const b of this._touchBtns) {
        if (
          pt.x >= b.x - slop &&
          pt.x <= b.x + b.w + slop &&
          pt.y >= b.y - slop &&
          pt.y <= b.y + b.h + slop
        ) {
          return b;
        }
      }
      return null;
    };

    const handlePauseTap = (pt) => {
      if (!this.paused) return false;
      for (const b of this._pauseBtns) {
        if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) {
          if (b.id === 'resume') this.togglePause();
          else if (b.id === 'restart') {
            this.vfx?.reset();
            this.restart();
          }
          return true;
        }
      }
      return false;
    };

    const handleToggleAction = (id) => {
      if (id === 'cam') this._toggleCamera();
      else if (id === 'pause') this.togglePause();
      else if (id === 'prec') this.touchPrecision = !this.touchPrecision;
      else if (id === 'restart') {
        this.vfx?.reset();
        this.restart();
      }
    };

    const syncTouchHolds = () => {
      this.touchState.left = false;
      this.touchState.right = false;
      this.touchState.rev = false;
      this.touchState.brake = false;
      this.touchState.gas = false;
      for (const btnId of this._activeTouches.values()) {
        if (btnId in this.touchState) this.touchState[btnId] = true;
      }
    };

    this._onTouchStart = (e) => {
      this._showTouchControls = true;
      let handled = false;
      for (const t of e.changedTouches) {
        const pt = toCanvasCoords(t.clientX, t.clientY);
        if (handlePauseTap(pt)) {
          handled = true;
          continue;
        }
        const btn = hitBtn(pt, 6);
        if (btn) {
          handled = true;
          if (btn.toggle) handleToggleAction(btn.id);
          else this._activeTouches.set(t.identifier, btn.id);
        }
      }
      syncTouchHolds();
      if (handled) e.preventDefault();
    };

    this._onTouchMove = (e) => {
      let handled = false;
      for (const t of e.changedTouches) {
        if (this._activeTouches.has(t.identifier)) {
          handled = true;
          const pt = toCanvasCoords(t.clientX, t.clientY);
          const btn = hitBtn(pt, 16);
          if (btn && !btn.toggle) this._activeTouches.set(t.identifier, btn.id);
          else this._activeTouches.delete(t.identifier);
        }
      }
      syncTouchHolds();
      if (handled) e.preventDefault();
    };

    this._onTouchEnd = (e) => {
      for (const t of e.changedTouches) {
        this._activeTouches.delete(t.identifier);
      }
      syncTouchHolds();
    };

    this._onPointerDownCam = (e) => {
      if (e.pointerType === 'touch') return;
      const pt = toCanvasCoords(e.clientX, e.clientY);
      if (handlePauseTap(pt)) return;
      if (!this._showTouchControls) return;
      const btn = hitBtn(pt, 0);
      if (btn && btn.toggle) {
        handleToggleAction(btn.id);
      }
    };

    this.canvas.addEventListener('touchstart', this._onTouchStart, { passive: false });
    this.canvas.addEventListener('touchmove', this._onTouchMove, { passive: false });
    this.canvas.addEventListener('touchend', this._onTouchEnd);
    this.canvas.addEventListener('touchcancel', this._onTouchEnd);
    this.canvas.addEventListener('pointerdown', this._onPointerDownCam);
    this._touchHandlerAttached = true;
  }

  drawPauseOverlay(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 10, 18, 0.78)';
    ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.beginPath();
    ctx.roundRect(this.W / 2 - 185, this.H / 2 - 82, 370, 164, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.font = '800 28px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED', this.W / 2, this.H / 2 - 42);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 13px Inter, system-ui, sans-serif';
    ctx.fillText('Press P to Resume • R to Restart', this.W / 2, this.H / 2 - 12);

    for (const b of this._pauseBtns) {
      const isResume = b.id === 'resume';
      ctx.fillStyle = isResume ? 'rgba(34, 197, 94, 0.25)' : 'rgba(239, 68, 68, 0.25)';
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, 10);
      ctx.fill();
      ctx.strokeStyle = isResume ? '#4ade80' : '#f87171';
      ctx.lineWidth = 1.75;
      ctx.stroke();
      ctx.fillStyle = isResume ? '#4ade80' : '#f87171';
      ctx.font = '800 14px Inter, system-ui, sans-serif';
      ctx.fillText(b.label, b.x + b.w * 0.5, b.y + b.h * 0.5);
    }
    ctx.restore();
  }

  _removeTouchListeners() {
    if (!this._boundCanvas || !this._touchHandlerAttached) return;
    this._boundCanvas.removeEventListener('touchstart', this._onTouchStart);
    this._boundCanvas.removeEventListener('touchmove', this._onTouchMove);
    this._boundCanvas.removeEventListener('touchend', this._onTouchEnd);
    this._boundCanvas.removeEventListener('touchcancel', this._onTouchEnd);
    this._boundCanvas.removeEventListener('pointerdown', this._onPointerDownCam);
    this._touchHandlerAttached = false;
    this._boundCanvas = null;
  }

  teardown() {
    this._removeTouchListeners();
    super.teardown();
  }

  _toggleCamera() {
    this.camMode = this.camMode === 'OVERVIEW' ? 'CHASE' : 'OVERVIEW';
    this.fx.floatText(this.car.x, this.car.y - 34, `CAM: ${this.camMode}`, '#38bdf8', 14);
  }

  buildStage(lvl) {
    const tier = Math.floor((lvl - 1) / 5);
    const sub = ((lvl - 1) % 5) + 1;
    const isBoss = sub === 5;
    const maxScrapes = lvl === 30 ? 1 : lvl <= 10 ? 5 : lvl <= 20 ? 4 : 3;

    const c = (x, y, angle = -Math.PI / 2, idx = 0) => ({
      kind: 'car',
      x,
      y,
      w: 44,
      h: 22,
      angle,
      color: PARKED_COLORS[idx % PARKED_COLORS.length],
    });
    const pillar = (x, y, w = 34, h = 34) => ({ kind: 'pillar', x, y, w, h, angle: 0 });
    const curb = (x, y, w, h, angle = 0) => ({ kind: 'curb', x, y, w, h, angle });
    const cone = (x, y) => ({ kind: 'cone', x, y, w: 18, h: 18, angle: 0 });
    const cart = (x, y, vx, vy, minX, maxX, minY, maxY, angle = 0) => ({
      kind: 'cart',
      x,
      y,
      w: 42,
      h: 22,
      angle,
      vx,
      vy,
      minX,
      maxX,
      minY,
      maxY,
      color: ['#eab308', '#a16207'],
    });
    const gate = (x, y, w, h, angle = 0, period = 5.5, phase = 0) => ({
      kind: 'gate',
      x,
      y,
      w,
      h,
      angle,
      period,
      phase,
      closed: false,
      openRatio: 1,
    });
    const bump = (x, y, w, h, angle = 0) => ({ kind: 'bump', x, y, w, h, angle });
    const oil = (x, y, w, h, angle = 0) => ({ kind: 'oil', x, y, w, h, angle });
    const redzone = (x, y, w, h, angle = 0) => ({ kind: 'redzone', x, y, w, h, angle });
    const rival = (pts, maxSpeed = 88) => ({
      kind: 'rival',
      x: pts[0].x,
      y: pts[0].y,
      w: 44,
      h: 22,
      angle: Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x),
      pts,
      wpIdx: 1,
      speed: maxSpeed * 0.65,
      maxSpeed,
      yielding: false,
      color: ['#6366f1', '#312e81'],
    });

    // Tier 0: Levels 1-5 Open Urban Lot (Sedan)
    if (tier === 0) {
      if (sub === 1) {
        return {
          tier,
          name: 'Urban Lot I',
          isBoss,
          vehicleType: 'sedan',
          maxScrapes,
          timeLeft: 60,
          spawn: { x: 160, y: 390, angle: -Math.PI / 2 },
          bays: [{ x: 740, y: 145, w: 46, h: 72, targetAngle: -Math.PI / 2, allowFlip: true, mode: 'pull-in' }],
          obstacles: [c(655, 145, -Math.PI / 2, 0), c(825, 145, -Math.PI / 2, 1), curb(430, 290, 140, 26)],
          laneArrows: [{ x: 300, y: 390, angle: 0 }, { x: 520, y: 215, angle: 0 }],
          hazardZones: [],
        };
      }
      if (sub === 2) {
        return {
          tier,
          name: 'Urban Lot II',
          isBoss,
          vehicleType: 'sedan',
          maxScrapes,
          timeLeft: 58,
          spawn: { x: 140, y: 150, angle: 0 },
          bays: [{ x: 760, y: 365, w: 44, h: 70, targetAngle: Math.PI / 2, allowFlip: false, mode: 'pull-in' }],
          obstacles: [
            c(680, 365, Math.PI / 2, 2),
            c(840, 365, Math.PI / 2, 3),
            curb(460, 250, 220, 24),
            cone(320, 210),
            cone(600, 210),
          ],
          laneArrows: [{ x: 420, y: 150, angle: 0 }, { x: 760, y: 230, angle: Math.PI / 2 }],
          hazardZones: [bump(460, 150, 16, 86)],
        };
      }
      if (sub === 3) {
        const ang = -Math.PI / 4;
        return {
          tier,
          name: 'Angled Plaza',
          isBoss,
          vehicleType: 'sedan',
          maxScrapes,
          timeLeft: 58,
          spawn: { x: 150, y: 390, angle: 0 },
          bays: [{ x: 730, y: 165, w: 68, h: 40, targetAngle: ang, allowFlip: false, mode: 'pull-in' }],
          obstacles: [
            c(655, 130, ang, 1),
            c(805, 200, ang, 4),
            curb(380, 260, 180, 22, 0),
            cone(530, 340),
            cone(530, 180),
          ],
          laneArrows: [{ x: 380, y: 390, angle: 0 }],
          hazardZones: [bump(420, 390, 16, 90)],
        };
      }
      if (sub === 4) {
        return {
          tier,
          name: 'Cross-Lot Chicane',
          isBoss,
          vehicleType: 'sedan',
          maxScrapes,
          timeLeft: 62,
          spawn: { x: 130, y: 270, angle: 0 },
          bays: [{ x: 790, y: 145, w: 44, h: 68, targetAngle: -Math.PI / 2, allowFlip: false, mode: 'reverse' }],
          obstacles: [
            c(715, 145, -Math.PI / 2, 0),
            c(865, 145, -Math.PI / 2, 2),
            curb(340, 175, 26, 170),
            curb(540, 355, 26, 170),
            cone(440, 270),
          ],
          movers: [cart(440, 120, 95, 0, 260, 620, 120, 120, 0)],
          laneArrows: [{ x: 240, y: 270, angle: 0 }],
          hazardZones: [bump(260, 270, 16, 92), oil(620, 265, 76, 48)],
        };
      }
      return {
        tier,
        name: 'Lv5 BOSS: 2-Bay Valet Rush',
        isBoss: true,
        vehicleType: 'sedan',
        maxScrapes,
        timeLeft: 78,
        spawn: { x: 140, y: 395, angle: 0 },
        bays: [
          { x: 490, y: 140, w: 44, h: 68, targetAngle: -Math.PI / 2, allowFlip: false, mode: 'pull-in' },
          { x: 800, y: 365, w: 44, h: 68, targetAngle: Math.PI / 2, allowFlip: false, mode: 'reverse' },
        ],
        obstacles: [
          c(415, 140, -Math.PI / 2, 0),
          c(565, 140, -Math.PI / 2, 1),
          c(725, 365, Math.PI / 2, 3),
          c(875, 365, Math.PI / 2, 4),
          curb(300, 260, 140, 24),
          curb(640, 250, 130, 24),
        ],
        movers: [
          cart(600, 200, 0, 85, 600, 600, 135, 345, Math.PI / 2),
          rival([{ x: 220, y: 205 }, { x: 420, y: 205 }, { x: 420, y: 335 }, { x: 220, y: 335 }], 78),
        ],
        laneArrows: [{ x: 240, y: 395, angle: 0 }],
        hazardZones: [bump(390, 395, 16, 96)],
      };
    }

    // Tier 1: Levels 6-10 Parallel Street Curb (Sedan)
    if (tier === 1) {
      const curbTop = curb(480, 110, 820, 22);
      if (sub === 1) {
        return {
          tier,
          name: 'Street Curb I',
          isBoss,
          vehicleType: 'sedan',
          maxScrapes,
          timeLeft: 62,
          spawn: { x: 180, y: 265, angle: 0 },
          bays: [{ x: 640, y: 150, w: 72, h: 38, targetAngle: 0, allowFlip: true, mode: 'parallel' }],
          obstacles: [curbTop, c(525, 150, 0, 0), c(755, 150, 0, 2), curb(480, 415, 820, 22)],
          laneArrows: [{ x: 350, y: 265, angle: 0 }],
        };
      }
      if (sub === 2) {
        return {
          tier,
          name: 'Downtown Parallel',
          isBoss,
          vehicleType: 'sedan',
          maxScrapes,
          timeLeft: 62,
          spawn: { x: 760, y: 265, angle: Math.PI },
          bays: [{ x: 340, y: 150, w: 68, h: 38, targetAngle: Math.PI, allowFlip: true, mode: 'parallel' }],
          obstacles: [curbTop, c(230, 150, Math.PI, 1), c(450, 150, Math.PI, 4), curb(480, 415, 820, 22)],
          movers: [cart(260, 330, 125, 0, 130, 830, 330, 330, 0)],
          laneArrows: [{ x: 620, y: 265, angle: Math.PI }],
          hazardZones: [bump(520, 265, 16, 110)],
        };
      }
      if (sub === 3) {
        return {
          tier,
          name: 'Midtown Squeeze',
          isBoss,
          vehicleType: 'sedan',
          maxScrapes,
          timeLeft: 64,
          spawn: { x: 150, y: 275, angle: 0 },
          bays: [{ x: 660, y: 375, w: 66, h: 38, targetAngle: 0, allowFlip: false, mode: 'parallel' }],
          obstacles: [
            curbTop,
            curb(480, 415, 820, 22),
            c(555, 375, 0, 3),
            c(765, 375, 0, 5),
            cone(400, 240),
            cone(400, 310),
          ],
          movers: [cart(700, 215, -135, 0, 140, 820, 215, 215, Math.PI)],
          laneArrows: [{ x: 260, y: 275, angle: 0 }],
          hazardZones: [oil(520, 285, 85, 48)],
        };
      }
      if (sub === 4) {
        return {
          tier,
          name: 'Avenue Traffic',
          isBoss,
          vehicleType: 'sedan',
          maxScrapes,
          timeLeft: 66,
          spawn: { x: 160, y: 280, angle: 0 },
          bays: [{ x: 520, y: 150, w: 66, h: 38, targetAngle: 0, allowFlip: false, mode: 'parallel' }],
          obstacles: [
            curbTop,
            curb(480, 415, 820, 22),
            c(415, 150, 0, 0),
            c(625, 150, 0, 2),
            c(300, 375, 0, 4),
            c(700, 375, 0, 1),
          ],
          movers: [
            cart(240, 230, 145, 0, 120, 840, 230, 230, 0),
            cart(720, 315, -145, 0, 120, 840, 315, 315, Math.PI),
          ],
          hazardZones: [bump(340, 275, 16, 92), oil(620, 270, 74, 42)],
        };
      }
      return {
        tier,
        name: 'Lv10 BOSS: 3-Bay Parallel Blitz',
        isBoss: true,
        vehicleType: 'sedan',
        maxScrapes,
        timeLeft: 92,
        spawn: { x: 140, y: 265, angle: 0 },
        bays: [
          { x: 360, y: 150, w: 68, h: 38, targetAngle: 0, allowFlip: true, mode: 'parallel' },
          { x: 700, y: 150, w: 68, h: 38, targetAngle: 0, allowFlip: true, mode: 'parallel' },
          { x: 520, y: 375, w: 68, h: 38, targetAngle: 0, allowFlip: true, mode: 'parallel' },
        ],
        obstacles: [
          curbTop,
          curb(480, 415, 820, 22),
          c(255, 150, 0, 0),
          c(465, 150, 0, 1),
          c(595, 150, 0, 2),
          c(805, 150, 0, 3),
          c(415, 375, 0, 4),
          c(625, 375, 0, 5),
        ],
        movers: [
          cart(500, 265, 140, 0, 130, 830, 265, 265, 0),
          rival([{ x: 200, y: 215 }, { x: 780, y: 215 }, { x: 780, y: 320 }, { x: 200, y: 320 }], 86),
        ],
        hazardZones: [bump(240, 265, 16, 104), oil(560, 210, 74, 40)],
      };
    }

    // Tier 2: Levels 11-15 Multi-Story Garage (Delivery Van)
    if (tier === 2) {
      if (sub === 1) {
        return {
          tier,
          name: 'Deck B1 Reverse',
          isBoss,
          vehicleType: 'van',
          maxScrapes,
          timeLeft: 66,
          spawn: { x: 150, y: 385, angle: 0 },
          bays: [{ x: 760, y: 155, w: 48, h: 78, targetAngle: Math.PI / 2, allowFlip: false, mode: 'reverse' }],
          obstacles: [
            pillar(320, 240, 38, 38),
            pillar(540, 240, 38, 38),
            c(675, 155, Math.PI / 2, 0),
            c(845, 155, Math.PI / 2, 2),
          ],
          laneArrows: [{ x: 260, y: 385, angle: 0 }, { x: 640, y: 270, angle: 0 }],
          hazardZones: [oil(430, 320, 88, 54)],
        };
      }
      if (sub === 2) {
        return {
          tier,
          name: 'Pillar Chicane',
          isBoss,
          vehicleType: 'van',
          maxScrapes,
          timeLeft: 68,
          spawn: { x: 135, y: 145, angle: 0 },
          bays: [{ x: 800, y: 370, w: 48, h: 78, targetAngle: -Math.PI / 2, allowFlip: false, mode: 'reverse' }],
          obstacles: [
            pillar(290, 195, 36, 36),
            pillar(460, 315, 36, 36),
            pillar(630, 195, 36, 36),
            c(715, 370, -Math.PI / 2, 1),
            c(880, 370, -Math.PI / 2, 3),
          ],
          hazardZones: [oil(380, 225, 76, 48), oil(550, 305, 76, 48)],
        };
      }
      if (sub === 3) {
        return {
          tier,
          name: 'Cargo Bay C3',
          isBoss,
          vehicleType: 'van',
          maxScrapes,
          timeLeft: 70,
          spawn: { x: 810, y: 145, angle: Math.PI },
          bays: [{ x: 175, y: 370, w: 78, h: 46, targetAngle: 0, allowFlip: false, mode: 'reverse' }],
          obstacles: [
            pillar(360, 220, 36, 36),
            pillar(560, 220, 36, 36),
            curb(480, 290, 240, 22),
            c(175, 295, 0, 4),
            c(175, 440, 0, 5),
          ],
          movers: [cart(480, 150, 110, 0, 240, 680, 150, 150, 0)],
          hazardZones: [oil(460, 225, 86, 46), bump(700, 280, 96, 16)],
        };
      }
      if (sub === 4) {
        return {
          tier,
          name: 'Spiral Deck D4',
          isBoss,
          vehicleType: 'van',
          maxScrapes,
          timeLeft: 72,
          spawn: { x: 140, y: 385, angle: -Math.PI / 2 },
          bays: [{ x: 785, y: 145, w: 78, h: 46, targetAngle: Math.PI, allowFlip: false, mode: 'reverse' }],
          obstacles: [
            curb(300, 275, 24, 230),
            curb(580, 235, 24, 230),
            pillar(440, 160, 34, 34),
            pillar(440, 360, 34, 34),
            c(785, 220, Math.PI, 2),
          ],
          movers: [cart(700, 345, -110, 0, 610, 850, 345, 345, Math.PI)],
          hazardZones: [oil(440, 260, 82, 54)],
        };
      }
      return {
        tier,
        name: 'Lv15 BOSS: Rooftop Ramp Valet',
        isBoss: true,
        vehicleType: 'van',
        maxScrapes,
        timeLeft: 88,
        spawn: { x: 145, y: 385, angle: 0 },
        bays: [
          { x: 460, y: 145, w: 46, h: 78, targetAngle: Math.PI / 2, allowFlip: false, mode: 'reverse' },
          { x: 810, y: 365, w: 78, h: 46, targetAngle: Math.PI, allowFlip: false, mode: 'reverse' },
        ],
        obstacles: [
          pillar(280, 250, 36, 36),
          pillar(640, 250, 36, 36),
          c(380, 145, Math.PI / 2, 0),
          c(540, 145, Math.PI / 2, 1),
          c(810, 290, Math.PI, 3),
          c(810, 440, Math.PI, 4),
        ],
        movers: [
          cart(460, 320, 120, 0, 320, 620, 320, 320, 0),
          rival([{ x: 200, y: 175 }, { x: 640, y: 175 }, { x: 640, y: 375 }, { x: 200, y: 375 }], 84),
        ],
        hazardZones: [oil(360, 370, 86, 48), oil(620, 165, 86, 48)],
      };
    }

    // Tier 3: Levels 16-20 Night Garage & Cone Slalom
    if (tier === 3) {
      const vt = sub % 2 === 0 ? 'van' : 'sedan';
      if (sub === 1) {
        return {
          tier,
          name: 'Blackout Entry',
          isBoss,
          vehicleType: vt,
          maxScrapes,
          timeLeft: 66,
          spawn: { x: 140, y: 270, angle: 0 },
          bays: [{ x: 800, y: 150, w: 46, h: 74, targetAngle: -Math.PI / 2, allowFlip: false, mode: 'pull-in' }],
          obstacles: [
            cone(300, 210),
            cone(300, 330),
            cone(450, 170),
            cone(450, 290),
            cone(600, 230),
            cone(600, 350),
            c(720, 150, -Math.PI / 2, 0),
            c(875, 150, -Math.PI / 2, 2),
          ],
          hazardZones: [oil(380, 260, 74, 48)],
        };
      }
      if (sub === 2) {
        return {
          tier,
          name: 'Boom Gate Check',
          isBoss,
          vehicleType: vt,
          maxScrapes,
          timeLeft: 68,
          spawn: { x: 140, y: 380, angle: 0 },
          bays: [{ x: 780, y: 150, w: 48, h: 78, targetAngle: Math.PI / 2, allowFlip: false, mode: 'reverse' }],
          obstacles: [
            curb(430, 140, 24, 150),
            curb(430, 400, 24, 150),
            pillar(600, 290, 34, 34),
            c(700, 150, Math.PI / 2, 1),
            c(860, 150, Math.PI / 2, 3),
          ],
          movers: [gate(430, 270, 16, 100, 0, 5.2, 0.5)],
          hazardZones: [redzone(520, 390, 96, 54)],
        };
      }
      if (sub === 3) {
        return {
          tier,
          name: 'Neon Cone Slalom',
          isBoss,
          vehicleType: vt,
          maxScrapes,
          timeLeft: 68,
          spawn: { x: 135, y: 155, angle: 0 },
          bays: [{ x: 810, y: 365, w: 46, h: 74, targetAngle: Math.PI / 2, allowFlip: false, mode: 'pull-in' }],
          obstacles: [
            cone(270, 155),
            cone(370, 275),
            cone(470, 155),
            cone(570, 275),
            cone(670, 155),
            pillar(370, 380, 34, 34),
            c(730, 365, Math.PI / 2, 4),
            c(885, 365, Math.PI / 2, 5),
          ],
          movers: [gate(670, 295, 16, 90, 0, 4.8, 1.4)],
          hazardZones: [oil(510, 225, 76, 46)],
        };
      }
      if (sub === 4) {
        return {
          tier,
          name: 'Midnight Patrol',
          isBoss,
          vehicleType: vt,
          maxScrapes,
          timeLeft: 70,
          spawn: { x: 145, y: 380, angle: 0 },
          bays: [{ x: 780, y: 155, w: 78, h: 44, targetAngle: Math.PI, allowFlip: false, mode: 'reverse' }],
          obstacles: [
            pillar(320, 250, 36, 36),
            pillar(560, 250, 36, 36),
            cone(440, 150),
            cone(440, 350),
            c(780, 230, Math.PI, 0),
          ],
          movers: [
            gate(440, 250, 16, 100, 0, 4.5, 0),
            cart(680, 360, -115, 0, 560, 840, 360, 360, Math.PI),
          ],
          hazardZones: [redzone(310, 385, 92, 50), oil(620, 240, 74, 46)],
        };
      }
      return {
        tier,
        name: 'Lv20 BOSS: Blackout Slalom',
        isBoss: true,
        vehicleType: 'van',
        maxScrapes,
        timeLeft: 88,
        spawn: { x: 135, y: 270, angle: 0 },
        bays: [
          { x: 470, y: 145, w: 48, h: 78, targetAngle: -Math.PI / 2, allowFlip: false, mode: 'pull-in' },
          { x: 810, y: 365, w: 48, h: 78, targetAngle: Math.PI / 2, allowFlip: false, mode: 'reverse' },
        ],
        obstacles: [
          cone(270, 215),
          cone(270, 325),
          cone(640, 200),
          cone(640, 330),
          c(390, 145, -Math.PI / 2, 1),
          c(550, 145, -Math.PI / 2, 2),
          c(730, 365, Math.PI / 2, 3),
          c(885, 365, Math.PI / 2, 4),
        ],
        movers: [
          gate(345, 270, 16, 100, 0, 4.6, 0),
          cart(600, 265, 110, 0, 450, 750, 265, 265, 0),
          rival([{ x: 440, y: 220 }, { x: 760, y: 220 }, { x: 760, y: 320 }, { x: 440, y: 320 }], 88),
        ],
        hazardZones: [oil(470, 340, 84, 48), redzone(200, 130, 88, 52)],
      };
    }

    // Tier 4: Levels 21-25 Loading Dock Hauler (Articulated Box Trailer)
    if (tier === 4) {
      if (sub === 1) {
        return {
          tier,
          name: 'Freight Dock A1',
          isBoss,
          vehicleType: 'trailer',
          maxScrapes,
          timeLeft: 78,
          spawn: { x: 200, y: 370, angle: 0 },
          bays: [{ x: 760, y: 160, w: 120, h: 46, targetAngle: 0, allowFlip: false, mode: 'dock' }],
          obstacles: [
            curb(865, 160, 24, 150),
            curb(760, 105, 150, 22),
            curb(760, 215, 150, 22),
            cone(470, 260),
          ],
          laneArrows: [{ x: 350, y: 370, angle: 0 }, { x: 520, y: 160, angle: 0 }],
          hazardZones: [redzone(760, 365, 120, 62)],
        };
      }
      if (sub === 2) {
        return {
          tier,
          name: 'Reverse Dock B2',
          isBoss,
          vehicleType: 'trailer',
          maxScrapes,
          timeLeft: 82,
          spawn: { x: 220, y: 165, angle: 0 },
          bays: [{ x: 780, y: 355, w: 120, h: 46, targetAngle: Math.PI, allowFlip: false, mode: 'dock' }],
          obstacles: [
            curb(880, 355, 24, 150),
            curb(780, 300, 150, 22),
            curb(780, 410, 150, 22),
            pillar(450, 245, 36, 36),
          ],
          laneArrows: [{ x: 380, y: 165, angle: 0 }],
          hazardZones: [redzone(780, 155, 120, 56), oil(560, 265, 84, 52)],
        };
      }
      if (sub === 3) {
        return {
          tier,
          name: 'Wide-Swing Terminal',
          isBoss,
          vehicleType: 'trailer',
          maxScrapes,
          timeLeft: 84,
          spawn: { x: 190, y: 380, angle: -Math.PI / 2 },
          bays: [{ x: 770, y: 165, w: 120, h: 46, targetAngle: Math.PI, allowFlip: false, mode: 'dock' }],
          obstacles: [
            curb(875, 165, 24, 150),
            curb(770, 110, 150, 22),
            curb(770, 220, 150, 22),
            curb(370, 275, 24, 180),
            cone(520, 340),
          ],
          hazardZones: [redzone(770, 370, 120, 56), oil(490, 210, 82, 48)],
        };
      }
      if (sub === 4) {
        return {
          tier,
          name: 'Night Freight Yard',
          isBoss,
          vehicleType: 'trailer',
          maxScrapes,
          timeLeft: 86,
          spawn: { x: 750, y: 155, angle: Math.PI },
          bays: [{ x: 205, y: 365, w: 120, h: 46, targetAngle: 0, allowFlip: false, mode: 'dock' }],
          obstacles: [
            curb(105, 365, 24, 150),
            curb(205, 310, 150, 22),
            curb(205, 420, 150, 22),
            pillar(470, 250, 36, 36),
            cone(600, 260),
          ],
          movers: [cart(520, 150, 95, 0, 320, 640, 150, 150, 0)],
          hazardZones: [redzone(205, 155, 115, 54), oil(390, 355, 84, 52)],
        };
      }
      return {
        tier,
        name: 'Lv25 BOSS: Double-Dock Hauler',
        isBoss: true,
        vehicleType: 'trailer',
        maxScrapes,
        timeLeft: 105,
        spawn: { x: 210, y: 270, angle: 0 },
        bays: [
          { x: 760, y: 155, w: 122, h: 46, targetAngle: 0, allowFlip: false, mode: 'dock' },
          { x: 760, y: 380, w: 122, h: 46, targetAngle: Math.PI, allowFlip: false, mode: 'dock' },
        ],
        obstacles: [
          curb(870, 155, 24, 130),
          curb(870, 380, 24, 130),
          curb(760, 100, 150, 20),
          curb(760, 210, 150, 20),
          curb(760, 325, 150, 20),
          curb(760, 435, 150, 20),
          pillar(430, 270, 34, 34),
        ],
        movers: [
          rival([{ x: 520, y: 165 }, { x: 635, y: 165 }, { x: 635, y: 375 }, { x: 520, y: 375 }], 82),
        ],
        hazardZones: [redzone(560, 270, 90, 56), oil(310, 165, 76, 48)],
      };
    }

    // Tier 5: Levels 26-30 VIP Valet Championship (VIP Limo)
    if (sub === 1) {
      return {
        tier,
        name: 'Gala Arrival',
        isBoss,
        vehicleType: 'limo',
        maxScrapes,
        timeLeft: 70,
        spawn: { x: 160, y: 385, angle: 0 },
        bays: [{ x: 760, y: 155, w: 88, h: 42, targetAngle: 0, allowFlip: false, mode: 'pull-in' }],
        obstacles: [
          c(635, 155, 0, 0),
          c(875, 155, 0, 3),
          curb(440, 275, 220, 22),
          cone(300, 200),
          cone(580, 340),
        ],
        hazardZones: [bump(440, 385, 16, 92)],
      };
    }
    if (sub === 2) {
      return {
        tier,
        name: 'Red Carpet Parallel',
        isBoss,
        vehicleType: 'limo',
        maxScrapes,
        timeLeft: 72,
        spawn: { x: 170, y: 270, angle: 0 },
        bays: [{ x: 560, y: 150, w: 92, h: 40, targetAngle: 0, allowFlip: false, mode: 'parallel' }],
        obstacles: [
          curb(480, 108, 820, 22),
          curb(480, 418, 820, 22),
          c(435, 150, 0, 1),
          c(685, 150, 0, 4),
        ],
        movers: [cart(280, 345, 130, 0, 140, 820, 345, 345, 0)],
        hazardZones: [redzone(270, 150, 96, 44)],
      };
    }
    if (sub === 3) {
      return {
        tier,
        name: 'Penthouse Courtyard',
        isBoss,
        vehicleType: 'limo',
        maxScrapes,
        timeLeft: 74,
        spawn: { x: 155, y: 150, angle: 0 },
        bays: [{ x: 785, y: 375, w: 42, h: 88, targetAngle: -Math.PI / 2, allowFlip: false, mode: 'reverse' }],
        obstacles: [
          pillar(330, 230, 36, 36),
          pillar(540, 300, 36, 36),
          c(710, 375, -Math.PI / 2, 2),
          c(860, 375, -Math.PI / 2, 5),
        ],
        movers: [
          gate(435, 265, 16, 110, 0, 4.6, 0),
          cart(640, 150, 115, 0, 460, 840, 150, 150, 0),
        ],
        hazardZones: [oil(435, 165, 80, 46), bump(640, 265, 16, 94)],
      };
    }
    if (sub === 4) {
      return {
        tier,
        name: 'Embassy Escort',
        isBoss,
        vehicleType: 'limo',
        maxScrapes,
        timeLeft: 76,
        spawn: { x: 800, y: 380, angle: Math.PI },
        bays: [{ x: 195, y: 150, w: 88, h: 42, targetAngle: Math.PI, allowFlip: false, mode: 'reverse' }],
        obstacles: [
          curb(480, 105, 820, 20),
          c(325, 150, Math.PI, 0),
          pillar(480, 260, 38, 38),
          cone(640, 195),
          cone(640, 325),
        ],
        movers: [
          cart(300, 330, 130, 0, 140, 640, 330, 330, 0),
          gate(480, 175, 16, 90, 0, 4.4, 1.2),
        ],
        hazardZones: [redzone(195, 375, 104, 52), oil(560, 360, 80, 44)],
      };
    }
    return {
      tier,
      name: 'Lv30 BOSS: 3-Bay Zero-Scrape',
      isBoss: true,
      vehicleType: 'limo',
      maxScrapes,
      timeLeft: 108,
      spawn: { x: 165, y: 270, angle: 0 },
      bays: [
        { x: 460, y: 150, w: 90, h: 40, targetAngle: 0, allowFlip: false, mode: 'parallel' },
        { x: 800, y: 155, w: 42, h: 88, targetAngle: -Math.PI / 2, allowFlip: false, mode: 'reverse' },
        { x: 520, y: 380, w: 90, h: 40, targetAngle: Math.PI, allowFlip: false, mode: 'parallel' },
      ],
      obstacles: [
        curb(480, 106, 820, 20),
        curb(480, 422, 820, 20),
        c(340, 150, 0, 0),
        c(580, 150, 0, 1),
        c(725, 155, -Math.PI / 2, 2),
        c(875, 155, -Math.PI / 2, 3),
        c(400, 380, Math.PI, 4),
        c(640, 380, Math.PI, 5),
      ],
      movers: [
        cart(520, 270, 135, 0, 150, 830, 270, 270, 0),
        rival([{ x: 240, y: 225 }, { x: 740, y: 225 }, { x: 740, y: 320 }, { x: 240, y: 320 }], 92),
      ],
      hazardZones: [redzone(240, 375, 96, 48), oil(650, 270, 84, 48)],
    };
  }

  _getCurrentBay() {
    return this.bays[this.bayIndex] || this.bays[0];
  }

  _getTrailerObb() {
    if (!this.spec.hasTrailer) return null;
    const hx = this.car.x + Math.cos(this.car.angle) * this.spec.hitchOffset;
    const hy = this.car.y + Math.sin(this.car.angle) * this.spec.hitchOffset;
    const tx = hx - Math.cos(this.car.trailerAngle) * (this.spec.trailerW * 0.5);
    const ty = hy - Math.sin(this.car.trailerAngle) * (this.spec.trailerW * 0.5);
    return {
      x: tx,
      y: ty,
      w: this.spec.trailerW,
      h: this.spec.trailerH,
      angle: this.car.trailerAngle,
    };
  }

  update(dt) {
    this.time += dt;
    if (this.hitCooldown > 0) this.hitCooldown = Math.max(0, this.hitCooldown - dt);
    if (this.bumpCooldown > 0) this.bumpCooldown = Math.max(0, this.bumpCooldown - dt);
    if (this.jackknifeWarnTimer > 0) this.jackknifeWarnTimer = Math.max(0, this.jackknifeWarnTimer - dt);
    if (this.nearMissCooldown > 0) this.nearMissCooldown = Math.max(0, this.nearMissCooldown - dt);
    if (this.surgeTimer > 0) this.surgeTimer = Math.max(0, this.surgeTimer - dt);
    if (this.smokeTimer > 0) this.smokeTimer = Math.max(0, this.smokeTimer - dt);

    if (this.input.consumePress('KeyC')) this._toggleCamera();

    const gas = this.input.anyDown(['KeyW', 'ArrowUp']) || this.touchState.gas;
    const rev = this.input.anyDown(['KeyS', 'ArrowDown']) || this.touchState.rev;
    const left = this.input.anyDown(['KeyA', 'ArrowLeft']) || this.touchState.left;
    const right = this.input.anyDown(['KeyD', 'ArrowRight']) || this.touchState.right;
    const handbrake = this.input.isDown('Space') || this.touchState.brake;
    this.precisionMode = this.input.anyDown(['ShiftLeft', 'ShiftRight']) || this.touchPrecision;

    const throttle = (gas ? 1 : 0) - (rev ? 1 : 0);
    const steerInput = (right ? 1 : 0) - (left ? 1 : 0);

    // Smooth Ackermann front-wheel steering angle
    const targetSteer = steerInput * this.spec.maxSteer;
    const steerDiff = targetSteer - this.car.steerAngle;
    const maxStep = this.spec.steerRate * dt;
    if (Math.abs(steerDiff) <= maxStep) this.car.steerAngle = targetSteer;
    else this.car.steerAngle += Math.sign(steerDiff) * maxStep;

    // Longitudinal acceleration, precision crawl cap, handbrake, oil-slick grip, and Valet Surge
    const surgeBoost = this.surgeTimer > 0 ? 1.15 : 1.0;
    const maxFwd = (this.precisionMode ? Math.min(62, this.spec.maxFwd * 0.42) : this.spec.maxFwd) * surgeBoost;
    const maxRev = this.precisionMode ? Math.max(-52, this.spec.maxRev * 0.5) : this.spec.maxRev;
    const gripMult = this.inOilZone ? 0.45 : 1.0;

    this.braking = false;
    if (handbrake) {
      this.braking = true;
      const hbPow = this.inOilZone ? 0.14 : 0.002;
      this.car.speed *= Math.pow(hbPow, dt);
      if (Math.abs(this.car.speed) < 3) this.car.speed = 0;
    } else if (throttle !== 0) {
      const opposing = (throttle > 0 && this.car.speed < -5) || (throttle < 0 && this.car.speed > 5);
      if (opposing) this.braking = true;
      const mult = (opposing ? 1.85 * gripMult : (this.precisionMode ? 0.6 : 1.0) * (this.inOilZone ? 0.72 : 1.0)) * surgeBoost;
      this.car.speed = Math.max(maxRev, Math.min(maxFwd, this.car.speed + throttle * this.spec.accel * mult * dt));
    } else {
      this.car.speed *= Math.pow(this.inOilZone ? 0.25 : 0.08, dt);
      if (Math.abs(this.car.speed) < 1.5) this.car.speed = 0;
    }

    this.reversing = this.car.speed < -2 || (rev && this.car.speed <= 2);

    const gearNow = Math.abs(this.car.speed) < 3 ? 'N' : (this.car.speed > 0 ? 'D' : 'R');
    if (gearNow !== this._lastGear && gearNow !== 'N' && this._lastGear !== 'N') {
      if (this.sound?.tick) this.sound.tick();
    }
    this._lastGear = gearNow;

    // Ackermann bicycle kinematics: zero rotation when speed === 0, automatic reverse inversion
    if (Math.abs(this.car.speed) > 0.01) {
      const slipBias = this.inOilZone ? steerInput * 0.22 : 0;
      this.car.angle = normAngle(
        this.car.angle + ((this.car.speed / this.spec.wheelbase) * Math.tan(this.car.steerAngle) + slipBias) * dt
      );
    }

    this.car.x += Math.cos(this.car.angle) * this.car.speed * dt;
    this.car.y += Math.sin(this.car.angle) * this.car.speed * dt;

    // Clamp cab to lot perimeter
    const margin = 28;
    this.car.x = Math.max(margin, Math.min(this.W - margin, this.car.x));
    this.car.y = Math.max(58, Math.min(this.H - margin, this.car.y));

    // Articulated trailer hitch kinematics & perimeter containment
    if (this.spec.hasTrailer) {
      if (Math.abs(this.car.speed) > 0.01) {
        const diff = normAngle(this.car.angle - this.car.trailerAngle);
        this.car.trailerAngle = normAngle(
          this.car.trailerAngle + (this.car.speed / this.spec.trailerAxle) * Math.sin(diff) * dt
        );
      }
      const tObbClamp = this._getTrailerObb();
      if (tObbClamp) {
        const tc = getObbCorners(tObbClamp);
        let pushX = 0;
        let pushY = 0;
        for (const p of tc) {
          if (p.x < 14) pushX = Math.max(pushX, 14 - p.x);
          else if (p.x > this.W - 14) pushX = Math.min(pushX, this.W - 14 - p.x);
          if (p.y < 54) pushY = Math.max(pushY, 54 - p.y);
          else if (p.y > this.H - 14) pushY = Math.min(pushY, this.H - 14 - p.y);
        }
        if (pushX !== 0 || pushY !== 0) {
          this.car.x = Math.max(margin, Math.min(this.W - margin, this.car.x + pushX));
          this.car.y = Math.max(58, Math.min(this.H - margin, this.car.y + pushY));
          this.car.speed *= 0.65;
        }
      }
    }

    // Tire scuff trails & exhaust/tire smoke particles
    if (((handbrake && Math.abs(this.car.speed) > 55) || (this.inOilZone && Math.abs(this.car.speed) > 45)) && this.tireMarks.length < 180) {
      const rx = this.car.x - Math.cos(this.car.angle) * (this.spec.w * 0.35);
      const ry = this.car.y - Math.sin(this.car.angle) * (this.spec.w * 0.35);
      this.tireMarks.push({ x: rx, y: ry, a: this.car.angle });
    }
    if (this.smokeTimer <= 0 && ((handbrake && Math.abs(this.car.speed) > 65) || (throttle !== 0 && Math.abs(this.car.speed) < 55))) {
      this.smokeTimer = 0.075;
      const ex = this.car.x - Math.cos(this.car.angle) * (this.spec.w * 0.52);
      const ey = this.car.y - Math.sin(this.car.angle) * (this.spec.w * 0.52);
      this.fx.trail(ex, ey, {
        color: handbrake ? 'rgba(226, 232, 240, 0.52)' : 'rgba(148, 163, 184, 0.32)',
        size: handbrake ? 5.2 : 3.2,
        life: 0.3,
        vx: -Math.cos(this.car.angle) * 20,
        vy: -Math.sin(this.car.angle) * 20,
      });
    }

    // Update dynamic movers (patrolling carts, animated boom gates, and boss rival cruisers)
    for (const m of this.movers) {
      if (m.kind === 'cart') {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.x < m.minX || m.x > m.maxX) {
          m.x = Math.max(m.minX, Math.min(m.maxX, m.x));
          m.vx = -m.vx;
          m.angle = Math.atan2(m.vy, m.vx);
        }
        if (m.y < m.minY || m.y > m.maxY) {
          m.y = Math.max(m.minY, Math.min(m.maxY, m.y));
          m.vy = -m.vy;
          m.angle = Math.atan2(m.vy, m.vx);
        }
      } else if (m.kind === 'gate') {
        const cycle = ((this.time + m.phase) % m.period) / m.period;
        m.closed = cycle < 0.45;
        const targetOpen = m.closed ? 0 : 1;
        m.openRatio += (targetOpen - m.openRatio) * Math.min(1, dt * 8);
      } else if (m.kind === 'rival') {
        const tgt = m.pts[m.wpIdx];
        const dx = tgt.x - m.x;
        const dy = tgt.y - m.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 18) m.wpIdx = (m.wpIdx + 1) % m.pts.length;
        const desiredAng = Math.atan2(dy, dx);
        const angDiff = normAngle(desiredAng - m.angle);
        m.angle = normAngle(m.angle + Math.sign(angDiff) * Math.min(Math.abs(angDiff), 3.4 * dt));

        // Corner braking & lane yielding when player is directly ahead
        const pdx = this.car.x - m.x;
        const pdy = this.car.y - m.y;
        const pdist = Math.hypot(pdx, pdy);
        const fwdDot = pdist > 1 ? (pdx * Math.cos(m.angle) + pdy * Math.sin(m.angle)) / pdist : 0;
        m.yielding = pdist < 82 && fwdDot > 0.55;

        let targetSpd = m.maxSpeed;
        if (m.yielding) targetSpd = 0;
        else if (dist < 55 || Math.abs(angDiff) > 0.45) targetSpd = m.maxSpeed * 0.48;
        m.speed += (targetSpd - m.speed) * Math.min(1, dt * 5.5);

        m.x += Math.cos(m.angle) * m.speed * dt;
        m.y += Math.sin(m.angle) * m.speed * dt;
      }
    }

    const carObb = { x: this.car.x, y: this.car.y, w: this.spec.w, h: this.spec.h, angle: this.car.angle };
    const trailerObb = this._getTrailerObb();

    // Promote completed boss-bay parked cars to solid obstacles once player drives clear
    for (let i = this.pendingObstacles.length - 1; i >= 0; i--) {
      const p = this.pendingObstacles[i];
      const clearCab = !satIntersect(carObb, p);
      const clearTr = !trailerObb || !satIntersect(trailerObb, p);
      if (clearCab && clearTr) {
        this.obstacles.push(p);
        this.pendingObstacles.splice(i, 1);
      }
    }

    // Evaluate surface hazard zones (speed bumps, oil slicks, loading/valet red zones)
    this.inOilZone = false;
    this.inRedZone = false;
    for (const hz of this.hazardZones) {
      if (satIntersect(carObb, hz) || (trailerObb && satIntersect(trailerObb, hz))) {
        if (hz.kind === 'oil') {
          this.inOilZone = true;
        } else if (hz.kind === 'redzone') {
          this.inRedZone = true;
        } else if (hz.kind === 'bump' && Math.abs(this.car.speed) > 95 && this.bumpCooldown <= 0) {
          this.bumpCooldown = 0.85;
          this.car.speed *= 0.62;
          this.fx.shake(4.5, 0.14);
          this.fx.floatText(this.car.x, this.car.y - 24, 'SPEED BUMP!', '#facc15', 14);
          if (this.sound?.hit) this.sound.hit();
        }
      }
    }
    if (this.inRedZone) {
      this.timeLeft -= dt * 0.65;
    }

    // Build active colliders & check OBB SAT collisions
    const colliders = [];
    for (const o of this.obstacles) colliders.push(o);
    for (const m of this.movers) {
      if (m.kind === 'cart' || m.kind === 'rival') colliders.push(m);
      else if (m.kind === 'gate' && m.openRatio < 0.45) colliders.push(m);
    }

    let hitResult = null;
    let hitPoint = null;
    let hitTrailer = false;
    let hitGate = false;
    for (const col of colliders) {
      const res = satIntersect(carObb, col);
      if (res) {
        hitResult = res;
        hitPoint = { x: this.car.x - res.nx * (this.spec.w * 0.35), y: this.car.y - res.ny * (this.spec.h * 0.35) };
        hitGate = col.kind === 'gate';
        break;
      }
      if (trailerObb) {
        const tres = satIntersect(trailerObb, col);
        if (tres) {
          hitResult = tres;
          hitPoint = { x: trailerObb.x - tres.nx * (trailerObb.w * 0.3), y: trailerObb.y - tres.ny * (trailerObb.h * 0.3) };
          hitTrailer = true;
          hitGate = col.kind === 'gate';
          break;
        }
      }
    }

    if (hitResult) {
      const pushDist = hitResult.overlap + (hitGate ? 3.2 : 1.5);
      this.car.x = Math.max(margin, Math.min(this.W - margin, this.car.x + hitResult.nx * pushDist));
      this.car.y = Math.max(58, Math.min(this.H - margin, this.car.y + hitResult.ny * pushDist));
      if (hitTrailer && trailerObb) {
        const pushAng = Math.atan2(hitResult.ny, hitResult.nx);
        const rel = normAngle(pushAng - this.car.trailerAngle);
        this.car.trailerAngle = normAngle(this.car.trailerAngle + Math.sign(rel || 1) * 0.08);
      }
      if (hitGate) {
        const vn = Math.cos(this.car.angle) * this.car.speed * hitResult.nx + Math.sin(this.car.angle) * this.car.speed * hitResult.ny;
        if (vn < 0) this.car.speed = -this.car.speed * 0.35;
      } else {
        this.car.speed = -this.car.speed * 0.4;
      }
      if (this.hitCooldown <= 0) {
        this.scrapes++;
        this.nearMissCombo = 0;
        this.hitCooldown = 0.45;
        this.fx.burst(hitPoint.x, hitPoint.y, { count: 16, colors: ['#ef4444', '#facc15', '#ffffff'], speed: 165, shape: 'spark' });
        this.fx.shake(6, 0.18);
        this.fx.floatText(this.car.x, this.car.y - 28, `SCRAPE ${this.scrapes}/${this.maxScrapes}`, '#ef4444', 15);
        if (this.sound?.hit) this.sound.hit();
        if (this.scrapes >= this.maxScrapes) {
          this.failReason = 'SCRAPE LIMIT';
          this.fx.floatText(this.car.x, this.car.y - 46, 'SCRAPE LIMIT!', '#ef4444', 18);
          this.failGame();
          return;
        }
      }
    }

    // Critical trailer jackknife warning (1.35 rad) & fault check (1.78 rad for 0.35s)
    this.jackknifeWarn = false;
    this.jackknifeRatio = 0;
    if (this.spec.hasTrailer) {
      const hitchDiff = Math.abs(normAngle(this.car.angle - this.car.trailerAngle));
      this.jackknifeRatio = Math.min(1, hitchDiff / 1.78);
      this.jackknifeWarn = hitchDiff > 1.35;
      if (hitchDiff > 1.35 && hitchDiff <= 1.78 && this.jackknifeWarnTimer <= 0) {
        this.jackknifeWarnTimer = 0.4;
        if (this.sound?.tick) this.sound.tick();
        this.fx.floatText(this.car.x, this.car.y - 28, 'JACKKNIFE RISK!', '#facc15', 14);
      }
      if (hitchDiff > 1.78) {
        this.car.jackknifeTime += dt;
        if (this.car.jackknifeTime > 0.35) {
          this.failReason = 'JACKKNIFE FAULT';
          this.fx.floatText(this.car.x, this.car.y - 32, 'JACKKNIFE FAULT!', '#ef4444', 18);
          this.failGame();
          return;
        }
      } else {
        this.car.jackknifeTime = 0;
      }
    }

    // Ultrasonic corner proximity radar (cab + trailer corners)
    const corners = getObbCorners(carObb);
    let minCornerDist = 999;
    for (let i = 0; i < 4; i++) {
      let d = 999;
      for (const col of colliders) {
        const cd = pointToObbDistance(corners[i].x, corners[i].y, col);
        if (cd < d) d = cd;
      }
      this.cornerDists[i] = d;
      if (d < minCornerDist) minCornerDist = d;
    }
    if (trailerObb) {
      const tCorners = getObbCorners(trailerObb);
      for (let i = 0; i < 4; i++) {
        let d = 999;
        for (const col of colliders) {
          const cd = pointToObbDistance(tCorners[i].x, tCorners[i].y, col);
          if (cd < d) d = cd;
        }
        this.trailerCornerDists[i] = d;
        if (d < minCornerDist) minCornerDist = d;
      }
    } else {
      this.trailerCornerDists.fill(999);
    }
    this.minRadarDist = minCornerDist;

    if (minCornerDist < 42 && Math.abs(this.car.speed) > 4) {
      this.beepTimer -= dt;
      if (this.beepTimer <= 0) {
        this.beepTimer = Math.max(0.12, (minCornerDist / 42) * 0.45);
        if (this.sound?.tick) this.sound.tick();
      }
    }

    // Near-miss / Clean Pass combo bonus
    if (minCornerDist > 1.5 && minCornerDist < 14 && Math.abs(this.car.speed) > 58 && this.hitCooldown <= 0 && this.nearMissCooldown <= 0) {
      this.nearMissCombo++;
      this.nearMissCooldown = 1.6;
      this.surgeTimer = 1.25;
      this.fx.floatText(this.car.x, this.car.y - 34, `CLEAN PASS x${this.nearMissCombo}`, '#38bdf8', 13);
      if (this.sound?.score) this.sound.score();
    }

    // Win condition: full bay containment + strict heading alignment + near-zero speed for 1.0s
    const bay = this._getCurrentBay();
    const angleTol = (this.lvl >= 26 ? 5 : this.lvl >= 21 ? 7 : 10) * DEG;
    const bayMargin = this.stage.tier >= 5 ? 1.0 : this.stage.tier >= 4 ? 1.5 : this.stage.tier >= 2 ? 2.0 : 2.5;
    const rawDiff = normAngle(this.car.angle - bay.targetAngle);
    const angErr = bay.allowFlip
      ? Math.min(Math.abs(rawDiff), Math.abs(normAngle(rawDiff - Math.PI)))
      : Math.abs(rawDiff);
    this.lastAngErrDeg = angErr / DEG;

    this.angleAligned = angErr <= angleTol;
    const cabInside = isObbInsideBay(carObb, bay, bayMargin);
    const trailerInside = !trailerObb || (isObbInsideBay(trailerObb, bay, bayMargin) && Math.abs(normAngle(this.car.trailerAngle - bay.targetAngle)) <= angleTol * 1.45);
    this.bayAligned = cabInside && trailerInside && this.angleAligned;

    if (this.bayAligned && Math.abs(this.car.speed) < 8) {
      this.parkedTime += dt;
      if (this.parkedTime >= 1.0) {
        const perfectAngle = angErr <= 2.5 * DEG;
        if (this.bayIndex < this.bays.length - 1) {
          const comboAdd = 300 + this.bayIndex * 150;
          this.bayBonusScore += comboAdd;
          this.timeLeft += 10;
          this.pendingObstacles.push({
            kind: 'car',
            x: bay.x,
            y: bay.y,
            w: this.spec.w,
            h: this.spec.h,
            angle: bay.targetAngle || 0,
            color: PARKED_COLORS[this.bayIndex % PARKED_COLORS.length],
          });
          this.bayIndex++;
          this.parkedTime = 0;
          this.fx.burst(bay.x, bay.y, { count: 22, colors: ['#22c55e', '#facc15', '#38bdf8'], speed: 190 });
          this.fx.floatText(bay.x, bay.y - 26, `BAY LOCKED! +${comboAdd} (+10s)`, '#4ade80', 17);
          if (this.sound?.score) this.sound.score();
        } else {
          const zeroScrapeBonus = this.scrapes === 0 ? 500 : 0;
          const angleBonus = perfectAngle ? 150 : 0;
          const timeBonus = Math.round(Math.max(0, this.timeLeft) * 15);
          const nearMissBonus = this.nearMissCombo * 75;
          const total = 1000 + this.bayBonusScore + timeBonus + zeroScrapeBonus + angleBonus + nearMissBonus;
          this.lastClearBreakdown = {
            angleErrDeg: Number(this.lastAngErrDeg.toFixed(1)),
            zeroScrapeBonus,
            angleBonus,
            timeBonus,
            nearMissBonus,
            total,
          };
          this.fx.burst(bay.x, bay.y, { count: 32, colors: ['#22c55e', '#facc15', '#38bdf8'], speed: 230 });
          if (zeroScrapeBonus) this.fx.floatText(bay.x, bay.y - 36, '+500 ZERO SCRAPE!', '#4ade80', 18);
          if (angleBonus) this.fx.floatText(bay.x, bay.y - 58, '+150 PERFECT ANGLE', '#facc15', 15);
          this.reportScore(total);
          const goodTime = this.timeLeft >= this.initialTime * 0.2;
          const stars = (this.scrapes === 0 && (goodTime || perfectAngle))
            ? 3
            : ((this.scrapes <= 2 && (this.timeLeft >= 4 || this.scrapes === 0)) ? 2 : 1);
          this.finishStage(stars);
          return;
        }
      }
    } else {
      this.parkedTime = Math.max(0, this.parkedTime - dt * 2.5);
    }

    // Update smooth chase camera (with subtle auto-bay zoom in OVERVIEW near target)
    const distToBay = Math.hypot(bay.x - this.car.x, bay.y - this.car.y);
    let targetZoom = 1;
    let targetX = this.W * 0.5;
    let targetY = this.H * 0.5;
    if (this.camMode === 'CHASE') {
      targetZoom = 1.45;
      targetX = this.car.x;
      targetY = this.car.y;
    } else if (distToBay < 120) {
      targetZoom = 1.15;
      targetX = (this.car.x + bay.x) * 0.5;
      targetY = (this.car.y + bay.y) * 0.5;
    }
    const lerp = Math.min(1, dt * 6.5);
    this.cam.zoom += (targetZoom - this.cam.zoom) * lerp;
    this.cam.x += (targetX - this.cam.x) * lerp;
    this.cam.y += (targetY - this.cam.y) * lerp;

    this.timeLeft -= dt;
    const liveScore = Math.max(0, 400 + this.bayBonusScore + this.nearMissCombo * 75 + Math.round(this.timeLeft * 8) - this.scrapes * 80);
    this.reportScore(liveScore);
    if (this.timeLeft <= 0) {
      this.failReason = 'TIME EXPIRED';
      this.fx.floatText(this.car.x, this.car.y - 32, 'TIME EXPIRED!', '#ef4444', 18);
      this.failGame();
    }
  }

  draw(ctx) {
    const w = this.W;
    const h = this.H;

    ctx.save();
    if (this.cam.zoom > 1.005) {
      const halfW = (w * 0.5) / this.cam.zoom;
      const halfH = (h * 0.5) / this.cam.zoom;
      const cx = Math.max(halfW, Math.min(w - halfW, this.cam.x));
      const cy = Math.max(halfH, Math.min(h - halfH, this.cam.y));
      ctx.translate(w * 0.5, h * 0.5);
      ctx.scale(this.cam.zoom, this.cam.zoom);
      ctx.translate(-cx, -cy);
    }

    this._drawEnvironment(ctx, w, h);
    this._drawBays(ctx);
    this._drawTrajectoryGuides(ctx);
    this._drawObstacles(ctx);
    this._drawMovers(ctx);
    this._drawPlayerVehicle(ctx);
    this._drawProximityRadar(ctx);
    this._drawNightMask(ctx, w, h);

    ctx.restore();

    this._drawHud(ctx, w);
    this._drawTouchControls(ctx);
  }

  _getSurfacePattern(ctx) {
    if (this._surfacePattern && this._surfacePatternTier === this.stage.tier) return this._surfacePattern;
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const pctx = c.getContext('2d');
    for (let i = 0; i < 42; i++) {
      const gx = (i * 37 + 11) % 64;
      const gy = (i * 53 + 19) % 64;
      pctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.028)' : 'rgba(0,0,0,0.08)';
      pctx.fillRect(gx, gy, 2, 2);
    }
    this._surfacePattern = ctx.createPattern(c, 'repeat');
    this._surfacePatternTier = this.stage.tier;
    return this._surfacePattern;
  }

  _drawEnvironment(ctx, w, h) {
    ctx.fillStyle = this.theme.asphalt;
    ctx.fillRect(0, 0, w, h);

    const pat = this._getSurfacePattern(ctx);
    if (pat) {
      ctx.fillStyle = pat;
      ctx.fillRect(0, 52, w, h - 52);
    }

    // Concrete/asphalt slab grid + expansion seams
    ctx.fillStyle = this.theme.slab;
    for (let x = 0; x < w; x += 160) {
      for (let y = 54; y < h; y += 120) {
        if (((x / 160 + y / 120) | 0) % 2 === 0) {
          ctx.fillRect(x + 2, y + 2, 156, 116);
        }
      }
    }
    ctx.strokeStyle = this.theme.seam;
    ctx.lineWidth = 1.5;
    for (let x = 80; x < w; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 54);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 114; y < h; y += 120) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Reflective lane studs along main horizontal aisle
    ctx.fillStyle = this.theme.accent + '44';
    for (let x = 90; x < w - 60; x += 90) {
      ctx.fillRect(x - 3, 268, 6, 3);
    }

    // Tier-specific environmental landmarks & surface wear
    ctx.save();
    if (this.stage.tier === 1) {
      // Street Curb: crosswalk stripes & parking meter posts
      ctx.fillStyle = 'rgba(248, 250, 252, 0.16)';
      for (let y = 160; y <= 360; y += 28) {
        ctx.fillRect(28, y, 26, 14);
        ctx.fillRect(w - 54, y, 26, 14);
      }
      ctx.fillStyle = '#94a3b8';
      for (let x = 220; x <= 740; x += 170) {
        ctx.beginPath();
        ctx.arc(x, 90, 4.5, 0, Math.PI * 2);
        ctx.arc(x, 435, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (this.stage.tier === 2) {
      // Multi-Story Deck: deck level stencil & ramp chevrons
      ctx.fillStyle = 'rgba(250, 204, 21, 0.12)';
      ctx.font = '900 42px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`DECK B${this.lvl - 10}`, w * 0.5, h * 0.52);
    } else if (this.stage.tier === 3) {
      // Night Garage: overhead warm lamp pools
      for (const lx of [220, 480, 740]) {
        const g = ctx.createRadialGradient(lx, 265, 8, lx, 265, 95);
        g.addColorStop(0, 'rgba(253, 224, 71, 0.12)');
        g.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lx, 265, 95, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (this.stage.tier === 4) {
      // Loading Dock: zebra safety strip along right/left dock edge
      ctx.fillStyle = 'rgba(250, 204, 21, 0.2)';
      for (let y = 66; y < h - 30; y += 24) {
        ctx.fillRect(w - 22, y, 10, 12);
      }
    } else if (this.stage.tier === 5) {
      // VIP Valet: red carpet runner & gold stanchions near active bay
      const bay = this._getCurrentBay();
      ctx.fillStyle = 'rgba(220, 38, 38, 0.22)';
      ctx.beginPath();
      ctx.roundRect(bay.x - bay.w * 0.65, bay.y - bay.h * 0.65, bay.w * 1.3, bay.h * 1.3, 10);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      for (const sx of [bay.x - bay.w * 0.6, bay.x + bay.w * 0.6]) {
        ctx.beginPath();
        ctx.arc(sx, bay.y - bay.h * 0.6, 4, 0, Math.PI * 2);
        ctx.arc(sx, bay.y + bay.h * 0.6, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Surface hazard zones (speed bumps, oil slicks, loading/valet red zones)
    for (const hz of this.hazardZones) {
      ctx.save();
      ctx.translate(hz.x, hz.y);
      ctx.rotate(hz.angle || 0);
      if (hz.kind === 'bump') {
        ctx.fillStyle = '#ca8a04';
        ctx.beginPath();
        ctx.roundRect(-hz.w * 0.5, -hz.h * 0.5, hz.w, hz.h, 4);
        ctx.fill();
        ctx.fillStyle = '#1e293b';
        for (let y = -hz.h * 0.42; y < hz.h * 0.42; y += 14) {
          ctx.fillRect(-hz.w * 0.45, y, hz.w * 0.9, 6);
        }
      } else if (hz.kind === 'oil') {
        const g = ctx.createRadialGradient(0, 0, 4, 0, 0, Math.max(hz.w, hz.h) * 0.55);
        g.addColorStop(0, 'rgba(15, 23, 42, 0.88)');
        g.addColorStop(0.65, 'rgba(56, 189, 248, 0.25)');
        g.addColorStop(1, 'rgba(168, 85, 247, 0.08)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(0, 0, hz.w * 0.5, hz.h * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (hz.kind === 'redzone') {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
        ctx.fillRect(-hz.w * 0.5, -hz.h * 0.5, hz.w, hz.h);
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.65)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-hz.w * 0.5, -hz.h * 0.5, hz.w, hz.h);
        ctx.beginPath();
        for (let x = -hz.w * 0.4; x < hz.w * 0.4; x += 18) {
          ctx.moveTo(x, -hz.h * 0.5);
          ctx.lineTo(x + 12, hz.h * 0.5);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // Perimeter safety curb with tier accent trim
    ctx.strokeStyle = this.theme.curb;
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 52, w - 20, h - 62);
    ctx.strokeStyle = this.theme.accent + '55';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(14, 56, w - 28, h - 70);

    // Painted lane directional arrows
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    for (const arr of this.laneArrows) {
      ctx.save();
      ctx.translate(arr.x, arr.y);
      ctx.rotate(arr.angle);
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(2, -12);
      ctx.lineTo(2, -5);
      ctx.lineTo(-18, -5);
      ctx.lineTo(-18, 5);
      ctx.lineTo(2, 5);
      ctx.lineTo(2, 12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Tire scuff marks
    if (this.tireMarks.length > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      for (const m of this.tireMarks) {
        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.rotate(m.a);
        ctx.fillRect(-4, -8, 8, 3);
        ctx.fillRect(-4, 5, 8, 3);
        ctx.restore();
      }
      ctx.restore();
    }
  }

  _drawBays(ctx) {
    for (let i = 0; i < this.bays.length; i++) {
      const bay = this.bays[i];
      const active = i === this.bayIndex;
      const done = i < this.bayIndex;

      ctx.save();
      ctx.translate(bay.x, bay.y);
      ctx.rotate(bay.targetAngle || 0);

      let strokeCol = '#f59e0b';
      let fillCol = 'rgba(245, 158, 11, 0.12)';
      if (done) {
        strokeCol = '#64748b';
        fillCol = 'rgba(100, 116, 139, 0.14)';
      } else if (active) {
        if (this.bayAligned) {
          strokeCol = '#22c55e';
          fillCol = 'rgba(34, 197, 94, 0.28)';
        } else {
          const pulse = 0.16 + 0.1 * Math.sin(this.time * 5);
          strokeCol = this.angleAligned ? '#eab308' : '#38bdf8';
          fillCol = `rgba(56, 189, 248, ${pulse})`;
        }
      }

      ctx.fillStyle = fillCol;
      ctx.beginPath();
      ctx.roundRect(-bay.w * 0.5, -bay.h * 0.5, bay.w, bay.h, 7);
      ctx.fill();
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = active ? 3.5 : 2;
      ctx.stroke();

      // Concrete wheel-stop bar
      ctx.fillStyle = 'rgba(203, 213, 225, 0.38)';
      ctx.fillRect(bay.w * 0.5 - 7, -bay.h * 0.34, 4, bay.h * 0.68);

      // Painted bay number stencil
      const bayNum = this.stage.tier === 5 ? `VIP${i + 1}` : `0${i + 1}`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.font = '800 10px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(bayNum, -bay.w * 0.5 + 5, -bay.h * 0.5 + 4);

      // Directional nose/reverse chevrons
      if (active && !bay.allowFlip) {
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.5;
        for (const ox of [-10, 8]) {
          ctx.beginPath();
          ctx.moveTo(ox - 5, -7);
          ctx.lineTo(ox + 4, 0);
          ctx.lineTo(ox - 5, 7);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = strokeCol;
        ctx.font = '800 15px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(done ? '✓' : 'P', 0, 0);
      }

      ctx.restore();

      // Mode, alignment angle readout & readiness badge when active
      if (active) {
        const distToBay = Math.hypot(this.car.x - bay.x, this.car.y - bay.y);
        ctx.save();
        ctx.font = '800 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const modeLabel = (bay.mode || 'park').toUpperCase();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
        const bw = ctx.measureText(modeLabel).width + 12;
        ctx.beginPath();
        ctx.roundRect(bay.x - bw * 0.5, bay.y - bay.h * 0.5 - 18, bw, 15, 5);
        ctx.fill();
        ctx.fillStyle = this.bayAligned ? '#4ade80' : '#e2e8f0';
        ctx.fillText(modeLabel, bay.x, bay.y - bay.h * 0.5 - 10.5);

        if (distToBay < 130) {
          const speedOk = Math.abs(this.car.speed) < 8;
          const status = !this.angleAligned
            ? `ALIGN ${this.lastAngErrDeg.toFixed(1)}°`
            : (!this.bayAligned ? 'CENTER IN BAY' : (!speedOk ? 'HOLD BRAKE' : `LOCKING ${this.lastAngErrDeg.toFixed(1)}°`));
          ctx.fillStyle = this.bayAligned && speedOk ? '#4ade80' : '#facc15';
          ctx.fillText(status, bay.x, bay.y + bay.h * 0.5 + 12);
        }
        ctx.restore();
      }

      // Radial 1.0s parking lock ring
      if (active && this.parkedTime > 0.02) {
        const prog = Math.min(1, this.parkedTime / 1.0);
        ctx.save();
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(bay.x, bay.y, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  _drawTrajectoryGuides(ctx) {
    // Precision mode speed-halo reticle
    if (this.precisionMode) {
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(this.car.x, this.car.y, this.spec.w * 0.68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Reverse projection cone when reversing
    if (this.reversing) {
      ctx.save();
      ctx.translate(this.car.x, this.car.y);
      ctx.rotate(this.car.angle);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(-this.spec.w * 0.5, -this.spec.h * 0.35);
      ctx.lineTo(-this.spec.w * 0.5 - 52, -this.spec.h * 0.85);
      ctx.moveTo(-this.spec.w * 0.5, this.spec.h * 0.35);
      ctx.lineTo(-this.spec.w * 0.5 - 52, this.spec.h * 0.85);
      ctx.stroke();
      ctx.restore();
    }

    if (Math.abs(this.car.steerAngle) < 0.05 || Math.abs(this.car.speed) > 85) return;
    const dir = this.reversing ? -1 : 1;
    const R = this.spec.wheelbase / Math.tan(this.car.steerAngle);
    if (!Number.isFinite(R) || Math.abs(R) > 900) return;

    // Dual wheel-track projected arcs (left & right vehicle edges)
    ctx.save();
    ctx.strokeStyle = this.reversing ? 'rgba(250, 204, 21, 0.42)' : 'rgba(56, 189, 248, 0.34)';
    ctx.lineWidth = 1.75;
    ctx.setLineDash([5, 5]);
    const halfTrack = this.spec.h * 0.44;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      let px = this.car.x - Math.sin(this.car.angle) * halfTrack * side;
      let py = this.car.y + Math.cos(this.car.angle) * halfTrack * side;
      let ang = this.car.angle;
      ctx.moveTo(px, py);
      for (let i = 0; i < 10; i++) {
        const step = 10 * dir;
        ang += (step / this.spec.wheelbase) * Math.tan(this.car.steerAngle);
        px += Math.cos(ang) * step;
        py += Math.sin(ang) * step;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawObstacles(ctx) {
    for (const o of this.obstacles) {
      if (o.kind === 'car') {
        this._drawTopDownCar(ctx, o.x, o.y, o.angle, o.w, o.h, o.color[0], o.color[1], '#cbd5e1', 0, false, false, false, 'sedan');
      } else if (o.kind === 'pillar') {
        drawBevelBlock(ctx, o.x - o.w * 0.5, o.y - o.h * 0.5, o.w, o.h, '#94a3b8', '#475569', 5, '#facc15');
        ctx.save();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.strokeRect(o.x - o.w * 0.32, o.y - o.h * 0.32, o.w * 0.64, o.h * 0.64);
        ctx.restore();
      } else if (o.kind === 'cone') {
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.arc(o.x + 2, o.y + 3, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(o.x, o.y, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(o.x, o.y, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.arc(o.x, o.y, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(o.x, o.y);
        ctx.rotate(o.angle || 0);
        drawBevelBlock(ctx, -o.w * 0.5, -o.h * 0.5, o.w, o.h, '#94a3b8', '#475569', 4, 'rgba(250,204,21,0.55)');
        ctx.restore();
      }
    }
  }

  _drawMovers(ctx) {
    for (const m of this.movers) {
      if (m.kind === 'cart') {
        this._drawTopDownCar(ctx, m.x, m.y, m.angle, m.w, m.h, m.color[0], m.color[1], '#fef08a', 0, false, false, true, 'cart');
      } else if (m.kind === 'rival') {
        this._drawTopDownCar(ctx, m.x, m.y, m.angle, m.w, m.h, m.color[0], m.color[1], '#c7d2fe', 0, m.yielding, false, true, 'rival');
        if (m.yielding) {
          ctx.save();
          ctx.fillStyle = '#facc15';
          ctx.font = '800 9px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('YIELD', m.x, m.y - 18);
          ctx.restore();
        }
      } else if (m.kind === 'gate') {
        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.rotate(m.angle || 0);
        // Gate post + warning strobe
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-10, -m.h * 0.5 - 10, 20, 12);
        const strobeOn = Math.sin(this.time * 12) > 0;
        ctx.fillStyle = m.closed ? (strobeOn ? '#ef4444' : '#7f1d1d') : '#22c55e';
        ctx.beginPath();
        ctx.arc(0, -m.h * 0.5 - 4, 3.5, 0, Math.PI * 2);
        ctx.fill();
        // Animated striped boom arm
        const armLen = m.h * (1 - m.openRatio * 0.88);
        ctx.fillStyle = m.closed ? '#ef4444' : '#22c55e';
        ctx.fillRect(-4, -m.h * 0.5, 8, armLen);
        ctx.fillStyle = '#ffffff';
        for (let y = -m.h * 0.5 + 6; y < -m.h * 0.5 + armLen - 6; y += 18) {
          ctx.fillRect(-4, y, 8, 8);
        }
        ctx.restore();
      }
    }
  }

  _drawTopDownCar(ctx, x, y, angle, w, h, topCol, botCol, rimCol, steerAngle, braking, reversing, headlightsOn, kind = 'sedan') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.roundRect(-w * 0.5 + 2, -h * 0.5 + 4, w + 2, h + 2, 6);
    ctx.fill();

    // 4 articulated wheels (front pair pivots with true Ackermann inner/outer angles)
    const wx = w * 0.31;
    const wy = h * 0.5;
    const ack = computeAckermannAngles(steerAngle, w * 0.65, h);
    const drawWheel = (px, py, rot) => {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.roundRect(-5.5, -2.5, 11, 5, 1.5);
      ctx.fill();
      ctx.fillStyle = rimCol;
      ctx.fillRect(-2, -1.5, 4, 3);
      ctx.restore();
    };
    drawWheel(-wx, -wy, 0);
    drawWheel(-wx, wy, 0);
    drawWheel(wx, -wy, ack.left);
    drawWheel(wx, wy, ack.right);

    // Metallic body shell
    const radius = kind === 'trailer' ? 4 : kind === 'van' ? 5 : 6;
    drawBevelBlock(ctx, -w * 0.5, -h * 0.5, w, h, topCol, botCol, radius, 'rgba(255,255,255,0.35)');

    // Side mirrors
    if (kind !== 'cart') {
      ctx.fillStyle = botCol;
      const mx = kind === 'trailer' ? w * 0.22 : w * 0.14;
      ctx.fillRect(mx, -h * 0.5 - 2.5, 4, 3);
      ctx.fillRect(mx, h * 0.5 - 0.5, 4, 3);
    }

    // Class-specific silhouette details
    if (kind === 'van') {
      // Forward cab windshield + cargo roof ribs + twin rear door seam
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(w * 0.14, -h * 0.38, w * 0.26, h * 0.76, 3);
      ctx.fill();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.lineWidth = 1.5;
      for (let rx = -w * 0.34; rx <= w * 0.04; rx += 9) {
        ctx.beginPath();
        ctx.moveTo(rx, -h * 0.36);
        ctx.lineTo(rx, h * 0.36);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(-w * 0.5, 0);
      ctx.lineTo(-w * 0.4, 0);
      ctx.stroke();
    } else if (kind === 'trailer') {
      // Snub-nose cabover truck: forward windshield, roof air deflector, twin exhaust stacks
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(w * 0.12, -h * 0.38, w * 0.28, h * 0.76, 3);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(-w * 0.18, -h * 0.34, w * 0.22, h * 0.68);
      ctx.fillStyle = '#475569';
      ctx.fillRect(-w * 0.36, -h * 0.42, 4, 4);
      ctx.fillRect(-w * 0.36, h * 0.42 - 4, 4, 4);
    } else if (kind === 'limo') {
      // Stretched tinted passenger cabin, 3 window pillars, panoramic sunroof, chrome trim
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.roundRect(-w * 0.34, -h * 0.37, w * 0.68, h * 0.74, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
      ctx.fillRect(-w * 0.12, -h * 0.28, w * 0.22, h * 0.56);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      for (const px of [-w * 0.18, 0, w * 0.18]) {
        ctx.beginPath();
        ctx.moveTo(px, -h * 0.37);
        ctx.lineTo(px, h * 0.37);
        ctx.stroke();
      }
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(w * 0.46, -h * 0.32, 2, h * 0.64);
    } else if (kind === 'cart') {
      // Utility patrol cart: open roof rack + amber beacon
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(-w * 0.3, -h * 0.34, w * 0.56, h * 0.68);
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'rival') {
      // Security / Rival Valet Cruiser: windshield + red/blue roof lightbar
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(-w * 0.22, -h * 0.38, w * 0.44, h * 0.76, 4);
      ctx.fill();
      const pulse = Math.sin(this.time * 14) > 0;
      ctx.fillStyle = pulse ? '#ef4444' : '#38bdf8';
      ctx.fillRect(-2, -h * 0.3, 4, h * 0.28);
      ctx.fillStyle = pulse ? '#38bdf8' : '#ef4444';
      ctx.fillRect(-2, h * 0.02, 4, h * 0.28);
    } else {
      // Sedan: hood/trunk seams + windshield & rear glass
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(-w * 0.24, -h * 0.38, w * 0.48, h * 0.76, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.beginPath();
      ctx.roundRect(-w * 0.14, -h * 0.30, w * 0.26, h * 0.60, 3);
      ctx.fill();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(w * 0.26, -h * 0.36);
      ctx.lineTo(w * 0.46, -h * 0.26);
      ctx.moveTo(w * 0.26, h * 0.36);
      ctx.lineTo(w * 0.46, h * 0.26);
      ctx.stroke();
    }

    // Headlights
    if (headlightsOn) {
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(w * 0.5 - 4, -h * 0.4, 4, 5);
      ctx.fillRect(w * 0.5 - 4, h * 0.4 - 5, 4, 5);
    }

    // Brake & Reverse lights
    ctx.fillStyle = braking ? '#ff2d55' : '#7f1d1d';
    ctx.fillRect(-w * 0.5, -h * 0.4, 3.5, 5);
    ctx.fillRect(-w * 0.5, h * 0.4 - 5, 3.5, 5);
    if (reversing) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-w * 0.5, -h * 0.18, 3, 4);
      ctx.fillRect(-w * 0.5, h * 0.18 - 4, 3, 4);
      // Subtle rear reverse floor reflection
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.beginPath();
      ctx.moveTo(-w * 0.5, -h * 0.22);
      ctx.lineTo(-w * 0.5 - 24, -h * 0.45);
      ctx.lineTo(-w * 0.5 - 24, h * 0.45);
      ctx.lineTo(-w * 0.5, h * 0.22);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  _drawPlayerVehicle(ctx) {
    // Draw articulated trailer behind tractor cab first
    if (this.spec.hasTrailer) {
      const tr = this._getTrailerObb();
      const hx = this.car.x + Math.cos(this.car.angle) * this.spec.hitchOffset;
      const hy = this.car.y + Math.sin(this.car.angle) * this.spec.hitchOffset;

      ctx.save();
      ctx.translate(tr.x, tr.y);
      ctx.rotate(tr.angle);
      // Tandem bogie rear wheels
      ctx.fillStyle = '#090d16';
      for (const bx of [-tr.w * 0.34, -tr.w * 0.16]) {
        ctx.fillRect(bx - 4.5, -tr.h * 0.5 - 2.5, 9, 3);
        ctx.fillRect(bx - 4.5, tr.h * 0.5 - 0.5, 9, 3);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.roundRect(-tr.w * 0.5 + 2, -tr.h * 0.5 + 4, tr.w, tr.h, 4);
      ctx.fill();
      drawBevelBlock(ctx, -tr.w * 0.5, -tr.h * 0.5, tr.w, tr.h, '#e2e8f0', '#94a3b8', 4, '#ffffffaa');
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.lineWidth = 1.5;
      for (let rx = -tr.w * 0.35; rx <= tr.w * 0.35; rx += 10) {
        ctx.beginPath();
        ctx.moveTo(rx, -tr.h * 0.42);
        ctx.lineTo(rx, tr.h * 0.42);
        ctx.stroke();
      }
      // Visual scrape damage marks on trailer
      if (this.scrapes > 0) {
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.65)';
        ctx.lineWidth = 1.6;
        for (let s = 0; s < Math.min(3, this.scrapes); s++) {
          const sx = -tr.w * 0.25 + s * 14;
          ctx.beginPath();
          ctx.moveTo(sx, -tr.h * 0.35);
          ctx.lineTo(sx + 7, -tr.h * 0.12);
          ctx.stroke();
        }
      }
      // Mudflaps & amber side marker lights
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-tr.w * 0.42, -tr.h * 0.5 - 2, 7, 3);
      ctx.fillRect(-tr.w * 0.42, tr.h * 0.5 - 1, 7, 3);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(0, -tr.h * 0.5, 4, 2);
      ctx.fillRect(0, tr.h * 0.5 - 2, 4, 2);

      // Trailer rear brake & reverse lights
      ctx.fillStyle = this.braking ? '#ff2d55' : '#991b1b';
      ctx.fillRect(-tr.w * 0.5, -tr.h * 0.4, 3, 5);
      ctx.fillRect(-tr.w * 0.5, tr.h * 0.4 - 5, 3, 5);
      if (this.reversing) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-tr.w * 0.5, -tr.h * 0.18, 3, 4);
        ctx.fillRect(-tr.w * 0.5, tr.h * 0.18 - 4, 3, 4);
      }
      ctx.restore();

      // Fifth-wheel hitch arm & color-graded jackknife warning gauge
      const hitchDiff = Math.abs(normAngle(this.car.angle - this.car.trailerAngle));
      const jColor = hitchDiff > 1.45 ? '#ef4444' : hitchDiff > 1.0 ? '#facc15' : '#4ade80';
      ctx.save();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(this.car.x, this.car.y);
      ctx.lineTo(hx, hy);
      ctx.stroke();
      ctx.fillStyle = jColor;
      ctx.beginPath();
      ctx.arc(hx, hy, 4, 0, Math.PI * 2);
      ctx.fill();

      // Jackknife angle arc
      ctx.strokeStyle = jColor;
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = hitchDiff > 1.45 ? (0.55 + 0.4 * Math.sin(this.time * 18)) : 0.65;
      ctx.beginPath();
      ctx.arc(hx, hy, 16, this.car.trailerAngle - hitchDiff * 0.5, this.car.trailerAngle + hitchDiff * 0.5);
      ctx.stroke();
      ctx.restore();
    }

    // Headlight beam cones
    ctx.save();
    ctx.translate(this.car.x, this.car.y);
    ctx.rotate(this.car.angle);
    const beamLen = this.theme.night ? 175 : 75;
    const beamAlpha = this.theme.night ? 0.22 : 0.08;
    const grad = ctx.createLinearGradient(this.spec.w * 0.5, 0, this.spec.w * 0.5 + beamLen, 0);
    grad.addColorStop(0, `rgba(254, 240, 138, ${beamAlpha})`);
    grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(this.spec.w * 0.5, -this.spec.h * 0.35);
    ctx.lineTo(this.spec.w * 0.5 + beamLen, -52);
    ctx.lineTo(this.spec.w * 0.5 + beamLen, 52);
    ctx.lineTo(this.spec.w * 0.5, this.spec.h * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    this._drawTopDownCar(
      ctx,
      this.car.x,
      this.car.y,
      this.car.angle,
      this.spec.w,
      this.spec.h,
      this.spec.colorTop,
      this.spec.colorBot,
      this.spec.rim,
      this.car.steerAngle,
      this.braking,
      this.reversing,
      true,
      this.spec.id
    );
  }

  _drawProximityRadar(ctx) {
    const drawCornerArcs = (obb, dists) => {
      const corners = getObbCorners(obb);
      for (let i = 0; i < 4; i++) {
        const d = dists[i];
        if (d > 48) continue;
        const col = d < 16 ? '#ef4444' : d < 30 ? '#facc15' : '#4ade80';
        const ang = Math.atan2(corners[i].y - obb.y, corners[i].x - obb.x);
        ctx.save();
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.5;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(corners[i].x, corners[i].y, 9, ang - 0.8, ang + 0.8);
        ctx.stroke();
        ctx.restore();
      }
    };

    drawCornerArcs({ x: this.car.x, y: this.car.y, w: this.spec.w, h: this.spec.h, angle: this.car.angle }, this.cornerDists);
    if (this.spec.hasTrailer) {
      const tr = this._getTrailerObb();
      if (tr) drawCornerArcs(tr, this.trailerCornerDists);
    }
  }

  _drawNightMask(ctx, w, h) {
    if (!this.theme.night) return;
    if (!this._darkCanvas) {
      this._darkCanvas = document.createElement('canvas');
      this._darkCanvas.width = w;
      this._darkCanvas.height = h;
      this._darkCtx = this._darkCanvas.getContext('2d');
    }
    const dctx = this._darkCtx;
    dctx.globalCompositeOperation = 'source-over';
    dctx.clearRect(0, 0, w, h);
    dctx.fillStyle = 'rgba(4, 7, 16, 0.78)';
    dctx.fillRect(0, 0, w, h);

    dctx.globalCompositeOperation = 'destination-out';
    // Soft ambient bubble around player cab
    const carG = dctx.createRadialGradient(this.car.x, this.car.y, 18, this.car.x, this.car.y, 95);
    carG.addColorStop(0, 'rgba(0,0,0,1)');
    carG.addColorStop(1, 'rgba(0,0,0,0)');
    dctx.fillStyle = carG;
    dctx.beginPath();
    dctx.arc(this.car.x, this.car.y, 95, 0, Math.PI * 2);
    dctx.fill();

    // Soft ambient bubble around articulated trailer if present
    if (this.spec.hasTrailer) {
      const tr = this._getTrailerObb();
      if (tr) {
        const trG = dctx.createRadialGradient(tr.x, tr.y, 14, tr.x, tr.y, 82);
        trG.addColorStop(0, 'rgba(0,0,0,0.88)');
        trG.addColorStop(1, 'rgba(0,0,0,0)');
        dctx.fillStyle = trG;
        dctx.beginPath();
        dctx.arc(tr.x, tr.y, 82, 0, Math.PI * 2);
        dctx.fill();
      }
    }

    // Overhead garage lamp cutouts
    for (const lx of [220, 480, 740]) {
      const lg = dctx.createRadialGradient(lx, 265, 10, lx, 265, 90);
      lg.addColorStop(0, 'rgba(0,0,0,0.55)');
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = lg;
      dctx.beginPath();
      dctx.arc(lx, 265, 90, 0, Math.PI * 2);
      dctx.fill();
    }

    // Forward headlight cone cutout
    dctx.save();
    dctx.translate(this.car.x, this.car.y);
    dctx.rotate(this.car.angle);
    const cg = dctx.createLinearGradient(15, 0, 240, 0);
    cg.addColorStop(0, 'rgba(0,0,0,0.95)');
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    dctx.fillStyle = cg;
    dctx.beginPath();
    dctx.moveTo(15, -10);
    dctx.lineTo(240, -76);
    dctx.lineTo(240, 76);
    dctx.lineTo(15, 10);
    dctx.closePath();
    dctx.fill();
    dctx.restore();

    // Glowing active bay cutout
    const bay = this._getCurrentBay();
    const bg = dctx.createRadialGradient(bay.x, bay.y, 15, bay.x, bay.y, 85);
    bg.addColorStop(0, 'rgba(0,0,0,0.85)');
    bg.addColorStop(1, 'rgba(0,0,0,0)');
    dctx.fillStyle = bg;
    dctx.beginPath();
    dctx.arc(bay.x, bay.y, 85, 0, Math.PI * 2);
    dctx.fill();

    // Reflective hazard-cone collar cutouts
    for (const o of this.obstacles) {
      if (o.kind !== 'cone') continue;
      const cg2 = dctx.createRadialGradient(o.x, o.y, 2, o.x, o.y, 14);
      cg2.addColorStop(0, 'rgba(0,0,0,0.65)');
      cg2.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = cg2;
      dctx.beginPath();
      dctx.arc(o.x, o.y, 14, 0, Math.PI * 2);
      dctx.fill();
    }

    ctx.drawImage(this._darkCanvas, 0, 0);
  }

  _drawHud(ctx, w) {
    const gear = Math.abs(this.car.speed) < 3 ? 'N' : (this.car.speed > 0 ? 'D' : 'R');
    const kmh = Math.round(Math.abs(this.car.speed) * 0.25);
    const bay = this._getCurrentBay();
    const modeTag = (bay.mode || 'park').toUpperCase();
    const bayText = this.bays.length > 1
      ? `Bay ${this.bayIndex + 1}/${this.bays.length} • ${modeTag}`
      : `${this.stage.name} • ${modeTag}`;
    const pills = [
      { text: `Lv ${this.lvl}/30`, color: this.stage.isBoss ? '#f472b6' : '#38bdf8' },
      { text: `${this.spec.label} • ${gear} ${kmh}km/h`, color: gear === 'R' ? '#facc15' : '#e2e8f0' },
      { text: `Scrapes: ${this.scrapes}/${this.maxScrapes}`, color: this.scrapes === 0 ? '#4ade80' : '#ef4444' },
      { text: `${Math.max(0, this.timeLeft).toFixed(1)}s`, color: this.timeLeft < 12 ? '#ef4444' : '#facc15' },
    ];
    if (this.precisionMode) {
      pills.push({ text: 'PREC', color: '#38bdf8' });
    }
    if (this.nearMissCombo > 0) {
      pills.push({ text: `PASS x${this.nearMissCombo}`, color: '#4ade80' });
    }
    if (this.spec.hasTrailer && this.jackknifeRatio > 0.35) {
      pills.push({
        text: `HITCH ${Math.round(this.jackknifeRatio * 100)}%`,
        color: this.jackknifeWarn ? '#ef4444' : '#facc15',
      });
    }
    drawGlassHud(ctx, w, bayText, pills, `CAM: ${this.camMode}`);

    // Off-screen bay directional arrow when zoomed in (CHASE or auto-zoom)
    if (this.cam.zoom > 1.05) {
      const halfW = (w * 0.5) / this.cam.zoom;
      const halfH = (this.H * 0.5) / this.cam.zoom;
      const cx = Math.max(halfW, Math.min(w - halfW, this.cam.x));
      const cy = Math.max(halfH, Math.min(this.H - halfH, this.cam.y));
      const sx = (bay.x - cx) * this.cam.zoom + w * 0.5;
      const sy = (bay.y - cy) * this.cam.zoom + this.H * 0.5;
      if (sx < 24 || sx > w - 24 || sy < 62 || sy > this.H - 24) {
        const ang = Math.atan2(sy - this.H * 0.5, sx - w * 0.5);
        const ix = Math.max(36, Math.min(w - 36, sx));
        const iy = Math.max(72, Math.min(this.H - 36, sy));
        ctx.save();
        ctx.translate(ix, iy);
        ctx.rotate(ang);
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(-8, -8);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-8, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // Compact ultrasonic proximity bar & Boss Rival Valet pace bar
    if (this.minRadarDist < 48) {
      const pct = Math.max(0, Math.min(1, 1 - this.minRadarDist / 48));
      const col = this.minRadarDist < 16 ? '#ef4444' : this.minRadarDist < 30 ? '#facc15' : '#4ade80';
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.beginPath();
      ctx.roundRect(16, 56, 128, 12, 6);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.roundRect(18, 58, 124 * pct, 8, 4);
      ctx.fill();
      ctx.restore();
    }

    if (this.stage.isBoss && this.bays.length > 1) {
      const elapsedRatio = Math.min(1, Math.max(0, 1 - this.timeLeft / this.initialTime));
      const playerRatio = (this.bayIndex + (this.bayAligned ? 0.5 : 0)) / this.bays.length;
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.beginPath();
      ctx.roundRect(w * 0.5 - 110, 56, 220, 14, 7);
      ctx.fill();
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(w * 0.5 - 106, 61, 212 * elapsedRatio, 4);
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(w * 0.5 - 106 + 212 * playerRatio, 63, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawTouchControls(ctx) {
    if (!this._showTouchControls) return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 13px Inter, system-ui, sans-serif';
    for (const b of this._touchBtns) {
      const active = Boolean(this.touchState[b.id]) || (b.id === 'prec' && this.touchPrecision);
      ctx.fillStyle = active ? 'rgba(56, 189, 248, 0.45)' : 'rgba(15, 23, 42, 0.72)';
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, 12);
      ctx.fill();
      ctx.strokeStyle = active ? '#38bdf8' : 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = b.id === 'gas' ? '#4ade80' : b.id === 'brake' ? '#f87171' : b.id === 'rev' ? '#facc15' : b.id === 'prec' && active ? '#38bdf8' : '#f8fafc';
      ctx.fillText(b.label, b.x + b.w * 0.5, b.y + b.h * 0.5);
    }
    ctx.restore();
  }
}

export default ParkingPerfection;
