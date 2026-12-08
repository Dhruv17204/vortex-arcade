import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawOrb, drawGlassHud } from '../shared/v2/visual-fx.js';

const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const wrapAngle = (a) => {
  let r = (a + Math.PI) % TAU;
  if (r < 0) r += TAU;
  return r - Math.PI;
};

const TRACK_LAYOUTS = [
  {
    name: 'Sketchpad Oval',
    width: 78,
    bridgeSeg: null,
    pts: [
      [480, 112], [720, 116], [835, 200], [835, 345],
      [720, 434], [480, 438], [240, 434], [125, 345],
      [125, 200], [240, 116],
    ],
  },
  {
    name: 'Ruler Bridge',
    width: 74,
    bridgeSeg: [0.42, 0.58],
    pts: [
      [480, 108], [760, 108], [848, 175], [820, 295],
      [690, 430], [480, 430], [270, 430], [140, 295],
      [112, 175], [200, 108],
    ],
  },
  {
    name: 'Coffee Ring',
    width: 74,
    bridgeSeg: null,
    pts: [
      [460, 108], [725, 112], [840, 190], [815, 320],
      [685, 425], [535, 345], [405, 425], [220, 430],
      [120, 325], [145, 175], [275, 115],
    ],
  },
  {
    name: 'Eraser Chicane',
    width: 72,
    bridgeSeg: [0.02, 0.14],
    pts: [
      [350, 110], [620, 110], [815, 155], [845, 265],
      [725, 315], [790, 425], [560, 442], [385, 355],
      [210, 435], [118, 330], [135, 185],
    ],
  },
  {
    name: 'Blueprint Figure-8',
    width: 72,
    bridgeSeg: [0.44, 0.56],
    underSeg: [0.94, 0.06],
    pts: [
      [480, 270], [640, 128], [818, 145], [848, 270],
      [818, 398], [640, 415], [480, 270], [320, 128],
      [142, 145], [112, 270], [142, 398], [320, 415],
    ],
  },
  {
    name: 'Grand Desk Trophy',
    width: 70,
    bridgeSeg: [0.22, 0.34],
    pts: [
      [300, 108], [580, 108], [790, 130], [848, 230],
      [755, 305], [828, 412], [630, 445], [480, 350],
      [330, 445], [138, 410], [195, 290], [122, 180],
    ],
  },
];

const OBJECTIVES = ['Sprint', 'Drift Trial', 'Draft Rush', 'Time Attack', 'Survival'];

const KARTS_META = {
  pip: { name: 'Pip', c1: '#2563eb', c2: '#1e3a8a', helmet: '#f8fafc', stripe: '#38bdf8' },
  toby: { name: 'Toby', c1: '#ef4444', c2: '#991b1b', helmet: '#fef08a', stripe: '#fca5a5' },
  zuzu: { name: 'Zuzu', c1: '#10b981', c2: '#065f46', helmet: '#ecfdf5', stripe: '#6ee7b7' },
  rex: { name: 'Rex', c1: '#8b5cf6', c2: '#4c1d95', helmet: '#fae8ff', stripe: '#c4b5fd' },
  boss: { name: 'Boss Ace', c1: '#f59e0b', c2: '#1f2937', helmet: '#fef08a', stripe: '#fbbf24', armored: true },
};

const ITEMS = ['TURBO', 'OIL', 'SHIELD', 'DASH'];

export class PocketKartClash extends BaseCanvas2DGame {
  constructor() {
    super();
    this.touchControls = {
      gas: false,
      brake: false,
      steerLeft: false,
      steerRight: false,
      drift: false,
    };
  }

  getControls() {
    return 'W/S or Up/Down: Gas/Brake • A/D: Steer • Space: Drift Boost • Shift: Item/Nitro • C: Cam • P: Pause';
  }

  _buildStageConfig(level) {
    const lvl = clamp(Math.round(level || 1), 1, 30);
    const isBoss = lvl % 5 === 0;
    const layoutIdx = (lvl - 1) % TRACK_LAYOUTS.length;
    const layout = TRACK_LAYOUTS[layoutIdx];
    const nonBossIdx = (lvl - 1) - Math.floor((lvl - 1) / 5);
    const objective = isBoss ? 'Boss Duel' : OBJECTIVES[nonBossIdx % OBJECTIVES.length];
    const targetLaps = lvl <= 6 ? 2 : (lvl <= 20 ? 3 : 4);
    const aiSpeedBase = 212 + lvl * 4.2 + (isBoss ? 14 : 0);
    const hazardCount = Math.min(7, 1 + Math.floor(lvl / 4));
    const slickCount = Math.min(6, 1 + Math.floor((lvl + 1) / 5));
    const basePar = targetLaps * (objective === 'Time Attack' ? 20 : 26) + (isBoss ? 12 : 8);
    const timerLimit = Math.max(42, Math.round(basePar - lvl * 0.25));
    const goalTarget = objective === 'Drift Trial'
      ? Math.min(8, 2 + Math.floor(lvl / 4))
      : (objective === 'Draft Rush' ? Math.min(6, 2 + Math.floor(lvl / 5)) : 0);

    return {
      lvl,
      isBoss,
      layoutIdx,
      layout,
      objective,
      targetLaps,
      aiSpeedBase,
      hazardCount,
      slickCount,
      timerLimit,
      goalTarget,
    };
  }

  _sampleSpline(layout) {
    const pts = layout.pts;
    const n = pts.length;
    const raw = [];
    const subSteps = 28;
    const catmull = (p0, p1, p2, p3, t) => {
      const t2 = t * t;
      const t3 = t2 * t;
      return 0.5 * (
        (2 * p1) +
        (-p0 + p2) * t +
        (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
        (-p0 + 3 * p1 - 3 * p2 + p3) * t3
      );
    };

    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n];
      const p1 = pts[i];
      const p2 = pts[(i + 1) % n];
      const p3 = pts[(i + 2) % n];
      for (let j = 0; j < subSteps; j++) {
        const t = j / subSteps;
        raw.push({ x: catmull(p0[0], p1[0], p2[0], p3[0], t), y: catmull(p0[1], p1[1], p2[1], p3[1], t) });
      }
    }

    const cum = [0];
    for (let i = 1; i <= raw.length; i++) {
      const a = raw[i - 1];
      const b = raw[i % raw.length];
      cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
    }
    const totalLen = cum[cum.length - 1];
    const count = 240;
    const wps = [];
    let rIdx = 0;
    for (let i = 0; i < count; i++) {
      const targetS = (i / count) * totalLen;
      while (rIdx < raw.length - 1 && cum[rIdx + 1] < targetS) rIdx++;
      const a = raw[rIdx];
      const b = raw[(rIdx + 1) % raw.length];
      const segLen = Math.max(0.001, cum[rIdx + 1] - cum[rIdx]);
      const frac = clamp((targetS - cum[rIdx]) / segLen, 0, 1);
      wps.push({
        x: lerp(a.x, b.x, frac),
        y: lerp(a.y, b.y, frac),
        s: targetS,
        u: i / count,
      });
    }

    for (let i = 0; i < count; i++) {
      const prev = wps[(i - 1 + count) % count];
      const cur = wps[i];
      const next = wps[(i + 1) % count];
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const len = Math.max(0.001, Math.hypot(dx, dy));
      cur.tx = dx / len;
      cur.ty = dy / len;
      cur.nx = -cur.ty;
      cur.ny = cur.tx;
      cur.angle = Math.atan2(cur.ty, cur.tx);

      const a1 = Math.atan2(cur.y - prev.y, cur.x - prev.x);
      const a2 = Math.atan2(next.y - cur.y, next.x - cur.x);
      cur.curvature = Math.abs(wrapAngle(a2 - a1));

      const u = cur.u;
      const inRange = (seg) => {
        if (!seg) return false;
        const [s0, s1] = seg;
        return s0 <= s1 ? (u >= s0 && u <= s1) : (u >= s0 || u <= s1);
      };
      cur.layer = inRange(layout.bridgeSeg) ? 1 : 0;
      cur.isUnderpass = inRange(layout.underSeg);
    }

    return { wps, totalLen, halfW: layout.width * 0.5 };
  }

  _sampleAtS(s) {
    const { wps, totalLen } = this.track;
    const n = wps.length;
    const wrapped = ((s % totalLen) + totalLen) % totalLen;
    const fIdx = (wrapped / totalLen) * n;
    const i0 = Math.floor(fIdx) % n;
    const i1 = (i0 + 1) % n;
    const frac = fIdx - Math.floor(fIdx);
    const a = wps[i0];
    const b = wps[i1];
    return {
      x: lerp(a.x, b.x, frac),
      y: lerp(a.y, b.y, frac),
      tx: lerp(a.tx, b.tx, frac),
      ty: lerp(a.ty, b.ty, frac),
      nx: lerp(a.nx, b.nx, frac),
      ny: lerp(a.ny, b.ny, frac),
      angle: a.angle + wrapAngle(b.angle - a.angle) * frac,
      layer: frac < 0.5 ? a.layer : b.layer,
      curvature: lerp(a.curvature, b.curvature, frac),
      s: wrapped,
    };
  }

  _nearestTrackPoint(x, y, hintS = null, preferLayer = null) {
    const { wps, totalLen } = this.track;
    const n = wps.length;
    let bestIdx = 0;
    let bestScore = Infinity;

    if (hintS !== null) {
      const center = Math.floor((((hintS % totalLen) + totalLen) % totalLen) / totalLen * n);
      const span = 26;
      for (let off = -span; off <= span; off++) {
        const i = (center + off + n) % n;
        const wp = wps[i];
        const d2 = (x - wp.x) ** 2 + (y - wp.y) ** 2;
        if (d2 < bestScore) {
          bestScore = d2;
          bestIdx = i;
        }
      }
    }

    if (bestScore > 110 * 110) {
      bestScore = Infinity;
      for (let i = 0; i < n; i++) {
        const wp = wps[i];
        const d2 = (x - wp.x) ** 2 + (y - wp.y) ** 2;
        if (d2 < bestScore) {
          bestScore = d2;
          bestIdx = i;
        }
      }
    }

    const wp = wps[bestIdx];
    const dx = x - wp.x;
    const dy = y - wp.y;
    const along = dx * wp.tx + dy * wp.ty;
    const lateral = dx * wp.nx + dy * wp.ny;
    const s = ((wp.s + along) % totalLen + totalLen) % totalLen;
    return { wp, s, lateral, dist: Math.abs(lateral), layer: wp.layer };
  }

  setupWorld() {
    this.time = 0;
    this.stage = this._buildStageConfig(this.level);
    this.track = this._sampleSpline(this.stage.layout);
    this.cameraMode = 0; // 0 = Full Desk, 1 = Chase Zoom
    this.camX = this.W * 0.5;
    this.camY = this.H * 0.5;
    this.camZoom = 1;
    this.skids = [];
    this.driftBoostCount = 0;
    this.draftTicks = 0;
    this.hearts = 3;
    this.timeLeft = this.stage.timerLimit;
    this.calloutText = '';
    this.calloutTimer = 0;
    this.calloutColor = '#facc15';
    this._touchControlsVisible = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    this._touches = new Map();
    this._setupAudio();
    this._bindTouchListeners();

    // Generate tabletop coffee stains & sticky note markers
    this.coffeeRings = [
      { x: 64, y: 472, r: 34 },
      { x: 896, y: 76, r: 28 },
    ];
    this.stickyNotes = [
      { s: this.track.totalLen * 0.33, label: 'S1', col: '#fde047' },
      { s: this.track.totalLen * 0.66, label: 'S2', col: '#86efac' },
    ];

    // Item pads
    const padCount = 4 + (this.stage.lvl > 12 ? 1 : 0);
    this.pads = [];
    for (let i = 0; i < padCount; i++) {
      const s = this.track.totalLen * ((i + 0.5) / padCount);
      const pt = this._sampleAtS(s);
      const lane = (i % 2 === 0 ? 1 : -1) * (this.track.halfW * 0.36);
      this.pads.push({
        x: pt.x + pt.nx * lane,
        y: pt.y + pt.ny * lane,
        s,
        active: true,
        respawn: 0,
        layer: pt.layer,
      });
    }

    // Pink rubber Eraser Chicanes (avoid start/finish and bridges)
    this.erasers = [];
    for (let i = 0; i < this.stage.hazardCount; i++) {
      const u = 0.14 + (i / Math.max(1, this.stage.hazardCount)) * 0.76;
      const pt = this._sampleAtS(this.track.totalLen * u);
      if (pt.layer === 1) continue;
      const side = (i % 2 === 0 ? 1 : -1) * (this.track.halfW * 0.48);
      this.erasers.push({
        x: pt.x + pt.nx * side,
        y: pt.y + pt.ny * side,
        angle: pt.angle,
        w: 24,
        h: 14,
        r: 14,
      });
    }

    // Spilled Coffee Ring Slicks on track
    this.slicks = [];
    for (let i = 0; i < this.stage.slickCount; i++) {
      const u = 0.2 + (i / Math.max(1, this.stage.slickCount)) * 0.68;
      const pt = this._sampleAtS(this.track.totalLen * u);
      if (pt.layer === 1) continue;
      const side = (i % 2 === 0 ? -1 : 1) * (this.track.halfW * 0.28);
      this.slicks.push({
        x: pt.x + pt.nx * side,
        y: pt.y + pt.ny * side,
        r: 17,
        temp: false,
        life: 9999,
      });
    }

    // Spawn karts on starting grid behind s=0
    const roster = this.stage.isBoss
      ? ['pip', 'toby', 'zuzu', 'boss']
      : ['pip', 'toby', 'zuzu', 'rex'];

    this.karts = roster.map((id, idx) => {
      const startS = this.track.totalLen - 26 - idx * 24;
      const pt = this._sampleAtS(startS);
      const lane = (idx % 2 === 0 ? -1 : 1) * 14;
      const isPlayer = id === 'pip';
      return {
        id,
        meta: KARTS_META[id],
        isPlayer,
        x: pt.x + pt.nx * lane,
        y: pt.y + pt.ny * lane,
        vx: 0,
        vy: 0,
        angle: pt.angle,
        steerVis: 0,
        driftDir: 0,
        driftCharge: 0,
        driftVis: 0,
        boostTimer: 0,
        boostPower: 1,
        spinTimer: 0,
        shieldTimer: 0,
        nitroCharge: isPlayer ? 0.5 : 0.4,
        draftMeter: 0,
        heldItem: null,
        braking: false,
        s: startS,
        prevS: startS,
        lapProgress: -(26 + idx * 24),
        lap: 0,
        finished: false,
        finishTime: 0,
        layer: pt.layer,
        aiLane: lane,
        aiLaneTimer: 0.8 + idx * 0.5,
        aiSkill: id === 'boss'
          ? 1.07
          : (id === 'rex' ? 1.01 : (id === 'zuzu' ? 0.96 : 0.91)),
        hitCooldown: 0,
      };
    });

    this.player = this.karts[0];
    this._touchButtons = this._computeTouchButtons();
    this._showCallout(`${this.stage.layout.name.toUpperCase()} • ${this.stage.objective.toUpperCase()}`, '#facc15', 2.0);
  }

  _setupAudio() {
    this._audioLastEngine = 0;
    this._audioLastDrift = 0;
    try {
      if (!this._ac && (window.AudioContext || window.webkitAudioContext)) {
        const AC = window.AudioContext || window.webkitAudioContext;
        this._ac = new AC();
      }
    } catch {
      this._ac = null;
    }
  }

  _playTone(freq, dur, type = 'triangle', gainVal = 0.04, slideTo = null) {
    if (!this._ac || this.paused) return;
    try {
      if (this._ac.state === 'suspended') this._ac.resume().catch(() => {});
      const now = this._ac.currentTime;
      const osc = this._ac.createOscillator();
      const gain = this._ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      osc.connect(gain);
      gain.connect(this._ac.destination);
      osc.start(now);
      osc.stop(now + dur);
    } catch {
      // Ignore audio errors on locked contexts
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
      this._touchControlsVisible = true;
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
      { id: 'left', label: '◀', x: 16, y: h - 76, w: 62, h: 58, col: '#38bdf8' },
      { id: 'right', label: '▶', x: 88, y: h - 76, w: 62, h: 58, col: '#38bdf8' },
      { id: 'drift', label: 'DRIFT', x: 160, y: h - 76, w: 70, h: 58, col: '#facc15' },
      { id: 'nitro', label: 'ITEM', x: w - 232, y: h - 76, w: 68, h: 58, col: '#a855f7' },
      { id: 'brk', label: 'BRK', x: w - 154, y: h - 76, w: 62, h: 58, col: '#ef4444' },
      { id: 'gas', label: 'GAS', x: w - 82, y: h - 76, w: 66, h: 58, col: '#22c55e' },
      { id: 'cam', label: 'CAM', x: w - 74, y: 106, w: 58, h: 42, col: '#94a3b8' },
    ];
  }

  _pollTouchButtons() {
    const active = { left: false, right: false, drift: false, nitro: false, brk: false, gas: false, cam: false };
    const pts = [];
    for (const p of this._touches.values()) pts.push(p);
    if (this.input.pointer.down) {
      pts.push({ x: this.input.pointer.x, y: this.input.pointer.y });
    }
    if (pts.length === 0) {
      this._prevTouchCam = false;
      this._prevTouchNitro = false;
      return active;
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

  _showCallout(text, color = '#facc15', dur = 1.2) {
    this.calloutText = text;
    this.calloutColor = color;
    this.calloutTimer = dur;
  }

  _activateItemOrNitro(kart) {
    if (kart.heldItem) {
      const item = kart.heldItem;
      kart.heldItem = null;
      if (item === 'TURBO') {
        kart.boostTimer = 1.45;
        kart.boostPower = 1.38;
        this.fx.burst(kart.x, kart.y, { count: 16, colors: ['#facc15', '#f97316', '#ffffff'], speed: 190 });
        if (kart.isPlayer) {
          this._showCallout('TURBO STAR!', '#facc15', 1.0);
          this._playTone(340, 0.22, 'sawtooth', 0.05, 680);
        }
      } else if (item === 'DASH') {
        kart.boostTimer = 1.1;
        kart.boostPower = 1.5;
        kart.shieldTimer = Math.max(kart.shieldTimer, 1.2);
        this.fx.ring(kart.x, kart.y, { color: '#38bdf8', maxRadius: 54 });
        if (kart.isPlayer) {
          this._showCallout('PENCIL DASH!', '#38bdf8', 1.0);
          this._playTone(420, 0.18, 'square', 0.04, 820);
        }
      } else if (item === 'SHIELD') {
        kart.shieldTimer = 5.5;
        this.fx.ring(kart.x, kart.y, { color: '#f472b6', maxRadius: 44 });
        if (kart.isPlayer) {
          this._showCallout('ERASER SHIELD!', '#f472b6', 1.1);
          this._playTone(520, 0.2, 'sine', 0.05, 660);
        }
      } else if (item === 'OIL') {
        const bx = kart.x - Math.cos(kart.angle) * 26;
        const by = kart.y - Math.sin(kart.angle) * 26;
        this.slicks.push({ x: bx, y: by, r: 18, temp: true, life: 12, owner: kart.id });
        if (kart.isPlayer) {
          this._showCallout('ESPRESSO DROP!', '#a16207', 1.0);
          this._playTone(180, 0.16, 'triangle', 0.05, 110);
        }
      }
      return true;
    }

    if (kart.nitroCharge >= 0.35 && kart.boostTimer <= 0) {
      const used = Math.min(1, kart.nitroCharge);
      kart.nitroCharge = 0;
      kart.boostTimer = 0.65 + used * 0.75;
      kart.boostPower = 1.3;
      this.fx.burst(kart.x, kart.y, { count: 12, colors: ['#22d3ee', '#ffffff'], speed: 150 });
      if (kart.isPlayer) {
        this._showCallout('NITRO BOOST!', '#22d3ee', 0.9);
        this._playTone(300, 0.2, 'sawtooth', 0.04, 620);
      }
      return true;
    }
    return false;
  }

  _updateKartPhysics(kart, dt, inputState) {
    const { throttle, brake, steer, driftHeld, activatePress } = inputState;
    kart.braking = brake > 0.1;

    if (kart.hitCooldown > 0) kart.hitCooldown -= dt;
    if (kart.shieldTimer > 0) kart.shieldTimer -= dt;
    if (kart.boostTimer > 0) kart.boostTimer -= dt;

    if (activatePress) this._activateItemOrNitro(kart);

    if (kart.spinTimer > 0) {
      kart.spinTimer -= dt;
      kart.angle += 9.5 * dt;
      kart.vx *= Math.pow(0.18, dt);
      kart.vy *= Math.pow(0.18, dt);
      kart.driftDir = 0;
      kart.driftCharge = 0;
      kart.driftVis = lerp(kart.driftVis, 0, Math.min(1, dt * 10));
      kart.x += kart.vx * dt;
      kart.y += kart.vy * dt;
      this._updateKartTrackState(kart, dt);
      return;
    }

    const near = this._nearestTrackPoint(kart.x, kart.y, kart.s, kart.layer);
    const offTrack = near.dist > this.track.halfW + 3;

    const baseTop = kart.isPlayer
      ? 248 + Math.min(34, this.stage.lvl * 1.1)
      : this.stage.aiSpeedBase * kart.aiSkill;

    const boostMult = kart.boostTimer > 0 ? kart.boostPower : 1.0;
    const draftBonus = kart.draftMeter > 0.25 ? 1.0 + kart.draftMeter * 0.16 : 1.0;
    const surfaceMult = offTrack ? 0.72 : 1.0;
    const maxSpeed = baseTop * boostMult * draftBonus * surfaceMult;

    const cosA = Math.cos(kart.angle);
    const sinA = Math.sin(kart.angle);
    let fwd = kart.vx * cosA + kart.vy * sinA;
    let lat = -kart.vx * sinA + kart.vy * cosA;

    // Drift state machine
    if (kart.isPlayer) {
      if (driftHeld && fwd > 110 && (kart.driftDir !== 0 || Math.abs(steer) > 0.1)) {
        if (kart.driftDir === 0) kart.driftDir = steer >= 0 ? 1 : -1;
        kart.driftCharge = Math.min(2.0, kart.driftCharge + dt * (Math.abs(steer) > 0.1 ? 1.1 : 0.65));
        const targetVis = kart.driftDir * 0.34;
        kart.driftVis = lerp(kart.driftVis, targetVis, Math.min(1, dt * 11));

        // Leave skidmarks + sparks
        if (this.skids.length > 260) this.skids.shift();
        this.skids.push({ x: kart.x - cosA * 10, y: kart.y - sinA * 10, life: 3.5 });
        if (Math.random() < 0.55) {
          const sparkCol = kart.driftCharge >= 1.25 ? '#facc15' : (kart.driftCharge >= 0.55 ? '#22d3ee' : '#cbd5e1');
          this.fx.trail(kart.x - cosA * 14, kart.y - sinA * 14, { color: sparkCol, size: 3.5, life: 0.2 });
        }
        if (this.time - this._audioLastDrift > 0.11) {
          this._audioLastDrift = this.time;
          this._playTone(210 + kart.driftCharge * 110, 0.08, 'sawtooth', 0.015);
        }
      } else {
        if (kart.driftDir !== 0) {
          if (kart.driftCharge >= 1.25) {
            kart.boostTimer = Math.max(kart.boostTimer, 1.35);
            kart.boostPower = 1.42;
            this.driftBoostCount++;
            this.fx.burst(kart.x, kart.y, { count: 16, colors: ['#facc15', '#f97316'], speed: 180 });
            this._showCallout('SUPER TURBO!', '#facc15', 0.9);
            this._playTone(460, 0.2, 'sawtooth', 0.05, 760);
          } else if (kart.driftCharge >= 0.55) {
            kart.boostTimer = Math.max(kart.boostTimer, 0.78);
            kart.boostPower = 1.28;
            this.driftBoostCount++;
            this.fx.burst(kart.x, kart.y, { count: 12, colors: ['#22d3ee', '#ffffff'], speed: 150 });
            this._showCallout('MINI-TURBO!', '#22d3ee', 0.8);
            this._playTone(360, 0.16, 'triangle', 0.045, 580);
          }
        }
        kart.driftDir = 0;
        kart.driftCharge = 0;
        kart.driftVis = lerp(kart.driftVis, 0, Math.min(1, dt * 10));
      }
    }

    // Acceleration & braking
    const accel = kart.boostTimer > 0 ? 440 : 295;
    if (throttle > 0) {
      fwd += throttle * accel * dt;
    } else if (brake > 0) {
      fwd -= brake * 310 * dt;
    } else {
      fwd *= Math.pow(0.42, dt);
    }
    fwd = clamp(fwd, -95, maxSpeed);

    // Steering
    const speedFactor = clamp(Math.abs(fwd) / 140, 0.25, 1.0);
    const turnDir = fwd >= -5 ? 1 : -1;
    let turnRate = steer * 2.95 * speedFactor * turnDir;
    if (kart.driftDir !== 0) {
      turnRate = (kart.driftDir * 1.85 + steer * 1.45) * speedFactor;
    }
    kart.angle = wrapAngle(kart.angle + turnRate * dt);
    kart.steerVis = lerp(kart.steerVis, steer * 0.42, Math.min(1, dt * 12));

    // Lateral tire grip
    const grip = kart.driftDir !== 0 ? 3.2 : 9.5;
    lat *= Math.exp(-grip * dt);

    const nCos = Math.cos(kart.angle);
    const nSin = Math.sin(kart.angle);
    kart.vx = nCos * fwd - nSin * lat;
    kart.vy = nSin * fwd + nCos * lat;

    kart.x += kart.vx * dt;
    kart.y += kart.vy * dt;

    // Exhaust flames while boosting
    if (kart.boostTimer > 0) {
      this.fx.trail(kart.x - nCos * 15, kart.y - nSin * 15, {
        color: kart.boostPower > 1.35 ? '#f97316' : '#22d3ee',
        size: 5,
        life: 0.2,
      });
    }

    if (kart.isPlayer && Math.abs(fwd) > 55 && this.time - this._audioLastEngine > 0.14) {
      this._audioLastEngine = this.time;
      this._playTone(72 + Math.abs(fwd) * 0.28, 0.12, 'triangle', 0.012);
    }

    this._updateKartTrackState(kart, dt);
  }

  _updateKartTrackState(kart, dt) {
    const total = this.track.totalLen;
    const near = this._nearestTrackPoint(kart.x, kart.y, kart.s, kart.layer);
    kart.layer = near.layer;

    // Boundary / Pencil bridge rail containment
    const maxLat = near.layer === 1 ? this.track.halfW - 4 : this.track.halfW + 26;
    if (near.dist > maxLat) {
      const sign = near.lateral >= 0 ? 1 : -1;
      const push = near.dist - maxLat;
      kart.x -= near.wp.nx * sign * push;
      kart.y -= near.wp.ny * sign * push;
      const vn = kart.vx * near.wp.nx + kart.vy * near.wp.ny;
      if (vn * sign > 0) {
        kart.vx -= near.wp.nx * vn * 1.35;
        kart.vy -= near.wp.ny * vn * 1.35;
      }
      if (kart.isPlayer && near.layer === 1 && push > 2) {
        this.fx.shake(3, 0.08);
      }
    }

    // Clamp to desk bounds
    kart.x = clamp(kart.x, 30, this.W - 30);
    kart.y = clamp(kart.y, 64, this.H - 24);

    // Anti-lap-skip progress tracking
    let ds = near.s - kart.prevS;
    if (ds < -total * 0.5) ds += total;
    if (ds > total * 0.5) ds -= total;
    kart.lapProgress += ds;

    if (kart.prevS > total * 0.72 && near.s < total * 0.28 && kart.lapProgress > total * 0.62) {
      kart.lap++;
      kart.lapProgress = near.s;
      if (kart.isPlayer) {
        if (kart.lap < this.stage.targetLaps) {
          const isFinal = kart.lap === this.stage.targetLaps - 1;
          this._showCallout(isFinal ? 'FINAL LAP!' : `LAP ${kart.lap + 1}/${this.stage.targetLaps}`, isFinal ? '#f97316' : '#4ade80', 1.4);
          if (this.sound?.score) this.sound.score();
          this._playTone(520, 0.18, 'triangle', 0.05, 780);
        }
      }
      if (kart.lap >= this.stage.targetLaps && !kart.finished) {
        kart.finished = true;
        kart.finishTime = this.time;
      }
    }
    kart.prevS = near.s;
    kart.s = near.s;

    // Pad pickup (true 2D distance + layer check)
    for (const p of this.pads) {
      if (!p.active || p.layer !== kart.layer) continue;
      if (Math.hypot(kart.x - p.x, kart.y - p.y) < 22) {
        p.active = false;
        p.respawn = 5.5;
        if (!kart.heldItem) {
          kart.heldItem = ITEMS[Math.floor(Math.random() * ITEMS.length)];
        } else {
          kart.boostTimer = Math.max(kart.boostTimer, 0.85);
          kart.boostPower = 1.28;
        }
        kart.nitroCharge = Math.min(1, kart.nitroCharge + 0.35);
        this.fx.burst(p.x, p.y, { count: 16, colors: ['#facc15', '#ffffff'], speed: 170 });
        this.fx.ring(p.x, p.y, { color: '#facc15', maxRadius: 42 });
        if (kart.isPlayer) {
          this._showCallout(`ITEM: ${kart.heldItem}!`, '#facc15', 1.0);
          if (this.sound?.score) this.sound.score();
          this._playTone(580, 0.14, 'sine', 0.05, 880);
        }
      }
    }

    // Eraser Chicane collisions
    for (const er of this.erasers) {
      if (kart.layer === 1) continue;
      const dx = kart.x - er.x;
      const dy = kart.y - er.y;
      const d = Math.hypot(dx, dy);
      const minD = er.r + 12;
      if (d < minD && d > 0.001) {
        const nx = dx / d;
        const ny = dy / d;
        kart.x = er.x + nx * minD;
        kart.y = er.y + ny * minD;
        kart.vx = nx * 130;
        kart.vy = ny * 130;
        if (kart.isPlayer && kart.hitCooldown <= 0 && kart.shieldTimer <= 0) {
          kart.hitCooldown = 1.0;
          this.fx.shake(6, 0.16);
          this._playTone(140, 0.14, 'square', 0.045, 75);
          if (this.stage.objective === 'Survival') {
            this.hearts--;
            this._showCallout(`ERASER HIT! ${this.hearts}♥ LEFT`, '#ef4444', 1.1);
            if (this.hearts <= 0) this.failGame();
          }
        }
      }
    }

    // Coffee Slick spin-outs
    for (const sl of this.slicks) {
      if (kart.layer === 1 || sl.owner === kart.id) continue;
      if (Math.hypot(kart.x - sl.x, kart.y - sl.y) < sl.r + 8) {
        if (kart.shieldTimer <= 0 && kart.spinTimer <= 0 && kart.hitCooldown <= 0) {
          kart.spinTimer = 0.72;
          kart.hitCooldown = 1.4;
          this.fx.burst(kart.x, kart.y, { count: 10, colors: ['#78350f', '#fde68a'], speed: 110 });
          if (kart.isPlayer) {
            this.fx.shake(5, 0.15);
            this._playTone(170, 0.22, 'sawtooth', 0.04, 90);
            if (this.stage.objective === 'Survival') {
              this.hearts--;
              this._showCallout(`COFFEE SLICK! ${this.hearts}♥`, '#ef4444', 1.1);
              if (this.hearts <= 0) this.failGame();
            } else {
              this._showCallout('SLIPPED!', '#fb923c', 0.8);
            }
          }
        }
      }
    }

    // Check compact pack drafting
    let draftingNow = false;
    for (const other of this.karts) {
      if (other === kart || other.layer !== kart.layer) continue;
      const dx = other.x - kart.x;
      const dy = other.y - kart.y;
      const d = Math.hypot(dx, dy);
      if (d > 30 && d < 140) {
        const angTo = Math.atan2(dy, dx);
        if (Math.abs(wrapAngle(angTo - kart.angle)) < 0.44 && Math.abs(wrapAngle(other.angle - kart.angle)) < 0.55) {
          draftingNow = true;
          break;
        }
      }
    }
    if (draftingNow) {
      kart.draftMeter = Math.min(1, kart.draftMeter + dt * 0.72);
      kart.nitroCharge = Math.min(1, kart.nitroCharge + dt * 0.18);
      if (kart.isPlayer && Math.random() < 0.35) {
        this.fx.trail(kart.x + (Math.random() - 0.5) * 16, kart.y + (Math.random() - 0.5) * 16, {
          color: '#e0f2fe',
          size: 2.5,
          life: 0.18,
        });
      }
      if (kart.draftMeter >= 1) {
        kart.draftMeter = 0;
        kart.boostTimer = Math.max(kart.boostTimer, 0.8);
        kart.boostPower = 1.26;
        if (kart.isPlayer) {
          this.draftTicks++;
          this._showCallout('DRAFT SURGE!', '#38bdf8', 0.9);
          this._playTone(400, 0.15, 'sine', 0.04, 620);
        }
      }
    } else {
      kart.draftMeter = Math.max(0, kart.draftMeter - dt * 0.45);
    }
  }

  _buildAIInput(kart, dt) {
    kart.aiLaneTimer -= dt;
    if (kart.aiLaneTimer <= 0) {
      kart.aiLaneTimer = 1.1 + Math.random() * 1.4;
      kart.aiLane = (Math.random() * 2 - 1) * (this.track.halfW * 0.52);
    }

    // Lookahead point
    const lookDist = 58 + Math.hypot(kart.vx, kart.vy) * 0.18;
    const ahead = this._sampleAtS(kart.s + lookDist);
    let tx = ahead.x + ahead.nx * kart.aiLane;
    let ty = ahead.y + ahead.ny * kart.aiLane;

    // Avoid erasers
    for (const er of this.erasers) {
      const d = Math.hypot(tx - er.x, ty - er.y);
      if (d < 34) {
        tx += ahead.nx * (kart.aiLane >= 0 ? -24 : 24);
        ty += ahead.ny * (kart.aiLane >= 0 ? -24 : 24);
      }
    }

    const desiredAngle = Math.atan2(ty - kart.y, tx - kart.x);
    const diff = wrapAngle(desiredAngle - kart.angle);
    const steer = clamp(diff * 2.2, -1, 1);

    // Hairpin braking
    const sharp = ahead.curvature > 0.16;
    const spd = Math.hypot(kart.vx, kart.vy);
    const throttle = (sharp && spd > 180) ? 0.35 : 1.0;
    const brake = (sharp && spd > 225) ? 0.5 : 0;

    // Rubber-band slightly relative to player
    const pTotal = this.player.lap * this.track.totalLen + this.player.lapProgress;
    const aTotal = kart.lap * this.track.totalLen + kart.lapProgress;
    const gap = pTotal - aTotal;
    if (gap > 260) kart.aiSkill = Math.min(1.16, kart.aiSkill + dt * 0.05);

    const useItem = Boolean(kart.heldItem && Math.random() < dt * 0.55);
    return { throttle, brake, steer, driftHeld: false, activatePress: useItem };
  }

  _resolveKartCollisions() {
    for (let i = 0; i < this.karts.length; i++) {
      for (let j = i + 1; j < this.karts.length; j++) {
        const a = this.karts[i];
        const b = this.karts[j];
        if (a.layer !== b.layer) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minD = 24;
        if (dist < minD && dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = (minD - dist) * 0.5;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;

          const imp = 95;
          a.vx -= nx * imp * (b.shieldTimer > 0 ? 1.5 : 1);
          a.vy -= ny * imp * (b.shieldTimer > 0 ? 1.5 : 1);
          b.vx += nx * imp * (a.shieldTimer > 0 ? 1.5 : 1);
          b.vy += ny * imp * (a.shieldTimer > 0 ? 1.5 : 1);

          if (a.isPlayer || b.isPlayer) {
            this.fx.burst((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, { count: 7, colors: ['#ffffff', '#facc15'], speed: 120 });
            this.fx.shake(3.5, 0.1);
            this._playTone(130, 0.09, 'square', 0.03, 85);
          }
        }
      }
    }
  }

  _getStandings() {
    const total = this.track.totalLen;
    return [...this.karts].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      const pa = a.lap * total + a.lapProgress;
      const pb = b.lap * total + b.lapProgress;
      return pb - pa;
    });
  }

  update(dt) {
    this.time += dt;
    if (this.calloutTimer > 0) this.calloutTimer -= dt;

    // Timer countdown
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft <= 0) {
      this._showCallout('TIME UP!', '#ef4444', 1.5);
      this.failGame();
      return;
    }

    // Pad respawn & temp slick decay & skidmark fade
    for (const p of this.pads) {
      if (!p.active) {
        p.respawn -= dt;
        if (p.respawn <= 0) p.active = true;
      }
    }
    for (let i = this.slicks.length - 1; i >= 0; i--) {
      if (this.slicks[i].temp) {
        this.slicks[i].life -= dt;
        if (this.slicks[i].life <= 0) this.slicks.splice(i, 1);
      }
    }
    for (let i = this.skids.length - 1; i >= 0; i--) {
      this.skids[i].life -= dt;
      if (this.skids[i].life <= 0) this.skids.splice(i, 1);
    }

    // Camera mode toggle (C key or touch CAM button)
    const touch = this._pollTouchButtons();
    const camTouchPress = touch.cam && !this._prevTouchCam;
    this._prevTouchCam = touch.cam;
    if (this.input.consumePress('KeyC') || camTouchPress) {
      this.cameraMode = this.cameraMode === 0 ? 1 : 0;
      this._showCallout(this.cameraMode === 1 ? 'CHASE CAM' : 'DESK CAM', '#e2e8f0', 0.8);
    }

    const nitroTouchPress = touch.nitro && !this._prevTouchNitro;
    this._prevTouchNitro = touch.nitro;

    // Player input
    const tc = this.touchControls || {};
    const gasKey = this.input.anyDown(['KeyW', 'ArrowUp']) ? 1 : 0;
    const brkKey = this.input.anyDown(['KeyS', 'ArrowDown']) ? 1 : 0;
    const rightKey = this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0;
    const leftKey = this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0;
    const pInput = {
      throttle: (gasKey || touch.gas || tc.gas) ? 1 : 0,
      brake: (brkKey || touch.brk || tc.brake) ? 1 : 0,
      steer: ((rightKey || touch.right || tc.steerRight) ? 1 : 0) - ((leftKey || touch.left || tc.steerLeft) ? 1 : 0),
      driftHeld: this.input.isDown('Space') || touch.drift || !!tc.drift,
      activatePress: this.input.consumePress('ShiftLeft') || this.input.consumePress('ShiftRight') || nitroTouchPress,
    };

    for (const k of this.karts) {
      if (k.isPlayer) {
        this._updateKartPhysics(k, dt, pInput);
      } else {
        this._updateKartPhysics(k, dt, this._buildAIInput(k, dt));
      }
    }

    this._resolveKartCollisions();

    // Update camera smoothly
    if (this.cameraMode === 1) {
      const lookX = this.player.x + Math.cos(this.player.angle) * 44;
      const lookY = this.player.y + Math.sin(this.player.angle) * 44;
      const spd = Math.hypot(this.player.vx, this.player.vy);
      const targetZ = clamp(1.54 - spd * 0.0007, 1.32, 1.54);
      this.camX = lerp(this.camX, lookX, Math.min(1, dt * 6.5));
      this.camY = lerp(this.camY, lookY, Math.min(1, dt * 6.5));
      this.camZoom = lerp(this.camZoom, targetZ, Math.min(1, dt * 5));
    } else {
      this.camX = lerp(this.camX, this.W * 0.5, Math.min(1, dt * 8));
      this.camY = lerp(this.camY, this.H * 0.5, Math.min(1, dt * 8));
      this.camZoom = lerp(this.camZoom, 1, Math.min(1, dt * 8));
    }

    // Score & win/fail checks
    const standings = this._getStandings();
    const pos = standings.indexOf(this.player) + 1;
    const scoreVal = Math.round(
      this.player.lap * 450 +
      (this.player.s / this.track.totalLen) * 320 +
      this.driftBoostCount * 75 +
      this.draftTicks * 90 +
      (5 - pos) * 120
    );
    this.reportScore(scoreVal);

    if (this.player.finished) {
      if (this.stage.isBoss && pos > 1) {
        this.failGame();
        return;
      }
      if (pos >= 4) {
        this.failGame();
        return;
      }
      let stars = pos === 1 ? 3 : (pos === 2 ? 2 : 1);
      if (this.stage.objective === 'Drift Trial' && this.driftBoostCount < this.stage.goalTarget) {
        stars = Math.max(1, stars - 1);
      }
      if (this.stage.objective === 'Draft Rush' && this.draftTicks < this.stage.goalTarget) {
        stars = Math.max(1, stars - 1);
      }
      this.finishStage(stars);
    }
  }

  _drawDeskBackground(ctx) {
    const w = this.W;
    const h = this.H;
    // Warm wooden desk border + cream blueprint cutting mat
    ctx.fillStyle = '#92400e';
    ctx.fillRect(0, 0, w, h);
    drawBevelBlock(ctx, 14, 14, w - 28, h - 28, '#fef3c7', '#fde68a', 10, '#d97706');

    ctx.strokeStyle = 'rgba(180, 83, 9, 0.13)';
    ctx.lineWidth = 1.25;
    for (let x = 32; x < w - 16; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 16); ctx.lineTo(x, h - 16); ctx.stroke();
    }
    for (let y = 32; y < h - 16; y += 32) {
      ctx.beginPath(); ctx.moveTo(16, y); ctx.lineTo(w - 16, y); ctx.stroke();
    }

    // Coffee-cup stain rings on desk corners
    for (const c of this.coffeeRings) {
      ctx.save();
      ctx.strokeStyle = 'rgba(120, 53, 15, 0.22)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, TAU); ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(c.x + 2, c.y - 1, c.r - 4, 0.4, 4.9); ctx.stroke();
      ctx.restore();
    }

    // Sticky note sector markers
    for (const st of this.stickyNotes) {
      const pt = this._sampleAtS(st.s);
      const sx = clamp(pt.x + pt.nx * (this.track.halfW + 30), 34, w - 48);
      const sy = clamp(pt.y + pt.ny * (this.track.halfW + 30), 68, h - 42);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(-0.08);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(-13, -11, 28, 24);
      ctx.fillStyle = st.col;
      ctx.fillRect(-14, -12, 28, 24);
      ctx.fillStyle = '#1e293b';
      ctx.font = '800 10px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(st.label, 0, 0);
      ctx.restore();
    }
  }

  _drawTrackLayer(ctx, layerFilter) {
    const wps = this.track.wps;
    const width = this.stage.layout.width;
    const traceSubpaths = () => {
      let drawing = false;
      for (let i = 0; i <= wps.length; i++) {
        const wp = wps[i % wps.length];
        if (wp.layer === layerFilter) {
          if (!drawing) {
            ctx.beginPath();
            ctx.moveTo(wp.x, wp.y);
            drawing = true;
          } else {
            ctx.lineTo(wp.x, wp.y);
          }
        } else if (drawing) {
          ctx.stroke();
          drawing = false;
        }
      }
      if (drawing) ctx.stroke();
    };

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (layerFilter === 0) {
      // Cardboard kerb outer
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = width + 14;
      traceSubpaths();
      ctx.strokeStyle = '#f8fafc';
      ctx.setLineDash([18, 18]);
      traceSubpaths();
      ctx.setLineDash([]);

      // Asphalt ribbon
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = width;
      traceSubpaths();

      // Subtle center racing line dashes
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.22)';
      ctx.lineWidth = 2;
      ctx.setLineDash([14, 18]);
      traceSubpaths();
      ctx.setLineDash([]);
    } else {
      // Wooden #2 Pencil Overpass Bridge
      ctx.strokeStyle = 'rgba(0,0,0,0.34)';
      ctx.lineWidth = width + 16;
      traceSubpaths();

      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = width + 10;
      traceSubpaths();

      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = width;
      traceSubpaths();

      // Pencil hexagonal wood grain rails
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 3;
      ctx.setLineDash([22, 10]);
      traceSubpaths();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  _drawFinishLine(ctx) {
    const pt = this._sampleAtS(0);
    const hw = this.track.halfW;
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.angle);
    const cols = 6;
    const step = (hw * 2) / cols;
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#0f172a';
        ctx.fillRect(-6 + r * 6, -hw + c * step, 6, step);
      }
    }
    ctx.restore();
  }

  _drawMicroKart(ctx, k) {
    const m = k.meta;
    ctx.save();
    ctx.translate(k.x, k.y);
    ctx.rotate(k.angle + k.driftVis);

    // Shield aura
    if (k.shieldTimer > 0) {
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, 21 + Math.sin(this.time * 10) * 2, 0, TAU); ctx.stroke();
    }

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.roundRect(-14, -10, 30, 22, 6); ctx.fill();

    // Rear rubber tires
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-13, -13, 8, 4);
    ctx.fillRect(-13, 9, 8, 4);

    // Rotating front rubber tires
    for (const fy of [-11, 11]) {
      ctx.save();
      ctx.translate(8, fy);
      ctx.rotate(k.steerVis);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-4, -2, 8, 4);
      ctx.restore();
    }

    // Sculpted chassis
    drawBevelBlock(ctx, -14, -9, 28, 18, m.c1, m.c2, 6, m.armored ? '#fde047' : '#e2e8f0');

    // Racing stripe & nose
    ctx.fillStyle = m.stripe;
    ctx.fillRect(-10, -2, 22, 4);

    // Headlights
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(12, -7, 3, 4);
    ctx.fillRect(12, 3, 3, 4);

    // Brake taillights
    if (k.braking) {
      ctx.fillStyle = '#ff2e2e';
      ctx.fillRect(-15, -7, 3, 4);
      ctx.fillRect(-15, 3, 3, 4);
    }

    // Driver helmet + visor
    ctx.fillStyle = m.helmet;
    ctx.beginPath(); ctx.arc(-1, 0, 5.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(1.5, 0, 3.2, -0.9, 0.9); ctx.fill();

    ctx.restore();

    // Name tag for AI / Boss
    if (!k.isPlayer) {
      ctx.save();
      ctx.font = '700 10px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = k.id === 'boss' ? '#facc15' : '#f8fafc';
      ctx.fillText(m.name, k.x, k.y - 18);
      ctx.restore();
    }
  }

  _drawMinimap(ctx) {
    const mx = 16;
    const my = this.H - 156;
    const mw = 132;
    const mh = 74;
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1.25;
    ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 10); ctx.fill(); ctx.stroke();

    const sx = mw / this.W;
    const sy = mh / this.H;
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i <= this.track.wps.length; i += 4) {
      const wp = this.track.wps[i % this.track.wps.length];
      const px = mx + wp.x * sx;
      const py = my + wp.y * sy;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();

    for (const k of this.karts) {
      ctx.fillStyle = k.isPlayer ? '#38bdf8' : k.meta.c1;
      ctx.beginPath();
      ctx.arc(mx + k.x * sx, my + k.y * sy, k.isPlayer ? 4 : 3, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawTouchControls(ctx) {
    if (!this._touchControlsVisible) return;
    const active = this._pollTouchButtons();
    ctx.save();
    for (const b of this._touchButtons) {
      const pressed = active[b.id];
      ctx.fillStyle = pressed ? 'rgba(255,255,255,0.28)' : 'rgba(15, 23, 42, 0.56)';
      ctx.strokeStyle = b.col;
      ctx.lineWidth = pressed ? 2.5 : 1.5;
      ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 13px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const txt = (b.id === 'nitro' && this.player.heldItem) ? this.player.heldItem : b.label;
      ctx.fillText(txt, b.x + b.w * 0.5, b.y + b.h * 0.5);
    }
    ctx.restore();
  }

  draw(ctx) {
    const w = this.W;
    const h = this.H;

    ctx.save();
    if (this.camZoom !== 1) {
      ctx.translate(w * 0.5, h * 0.5);
      ctx.scale(this.camZoom, this.camZoom);
      ctx.translate(-this.camX, -this.camY);
    }

    this._drawDeskBackground(ctx);
    this._drawTrackLayer(ctx, 0);
    this._drawFinishLine(ctx);

    // Persistent tire skidmarks
    for (const sk of this.skids) {
      ctx.fillStyle = `rgba(15, 23, 42, ${Math.min(0.42, sk.life * 0.16)})`;
      ctx.beginPath(); ctx.arc(sk.x, sk.y, 2.6, 0, TAU); ctx.fill();
    }

    // Coffee slicks
    for (const sl of this.slicks) {
      ctx.fillStyle = 'rgba(92, 45, 12, 0.78)';
      ctx.beginPath(); ctx.arc(sl.x, sl.y, sl.r, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Pink Eraser Chicanes
    for (const er of this.erasers) {
      ctx.save();
      ctx.translate(er.x, er.y);
      ctx.rotate(er.angle);
      drawBevelBlock(ctx, -er.w * 0.5, -er.h * 0.5, er.w, er.h, '#f472b6', '#db2777', 4, '#fbcfe8');
      ctx.restore();
    }

    // Ground Item Pads
    for (const p of this.pads) {
      if (!p.active || p.layer !== 0) continue;
      drawOrb(ctx, p.x, p.y, 11 + Math.sin(this.time * 6) * 2, '#fef08a', '#facc15', '#b45309');
    }

    // Ground-layer karts (render UNDER overpass bridge)
    for (const k of this.karts) {
      if (k.layer === 0) this._drawMicroKart(ctx, k);
    }

    // Overpass Bridge layer
    this._drawTrackLayer(ctx, 1);

    // Overpass Item Pads & Karts
    for (const p of this.pads) {
      if (!p.active || p.layer !== 1) continue;
      drawOrb(ctx, p.x, p.y, 11 + Math.sin(this.time * 6) * 2, '#fef08a', '#facc15', '#b45309');
    }
    for (const k of this.karts) {
      if (k.layer === 1) this._drawMicroKart(ctx, k);
    }

    ctx.restore();

    // Screen-space HUD
    const standings = this._getStandings();
    const pos = standings.indexOf(this.player) + 1;
    const posLabel = ['1st', '2nd', '3rd', '4th'][pos - 1] || `${pos}th`;
    const speedKmh = Math.round(Math.hypot(this.player.vx, this.player.vy) * 0.48);

    const pills = [
      { text: `Lv ${this.stage.lvl}/30 • ${this.stage.objective}`, color: this.stage.isBoss ? '#f59e0b' : '#38bdf8' },
      { text: `Pos ${posLabel}/4`, color: pos === 1 ? '#facc15' : (pos === 4 ? '#ef4444' : '#4ade80') },
      { text: `Lap ${Math.min(this.stage.targetLaps, this.player.lap + 1)}/${this.stage.targetLaps}`, color: '#facc15' },
      { text: `${Math.ceil(this.timeLeft)}s`, color: this.timeLeft < 10 ? '#ef4444' : '#e2e8f0' },
    ];
    if (this.stage.objective === 'Survival') {
      pills.push({ text: `${'♥'.repeat(Math.max(0, this.hearts))}`, color: '#f43f5e' });
    } else if (this.stage.objective === 'Drift Trial') {
      pills.push({ text: `Drifts ${this.driftBoostCount}/${this.stage.goalTarget}`, color: '#22d3ee' });
    } else if (this.stage.objective === 'Draft Rush') {
      pills.push({ text: `Drafts ${this.draftTicks}/${this.stage.goalTarget}`, color: '#38bdf8' });
    }

    drawGlassHud(ctx, w, 'Pocket Kart', pills, `${speedKmh} km/h • [C] Cam`);

    // Nitro / Drift bar + Held Item card (top-right under bar)
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.lineWidth = 1.25;
    ctx.beginPath(); ctx.roundRect(w - 208, 62, 192, 34, 10); ctx.fill(); ctx.stroke();

    const nitroFill = this.player.driftCharge > 0 ? Math.min(1, this.player.driftCharge / 1.25) : this.player.nitroCharge;
    const barCol = this.player.driftCharge >= 1.25 ? '#facc15' : (this.player.driftCharge > 0 ? '#22d3ee' : '#38bdf8');
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(w - 198, 74, 104, 10);
    ctx.fillStyle = barCol;
    ctx.fillRect(w - 198, 74, 104 * clamp(nitroFill, 0, 1), 10);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 11px Inter, system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.player.heldItem ? `[${this.player.heldItem}]` : 'SHIFT: NITRO', w - 24, 79);
    ctx.restore();

    if (this.calloutTimer > 0 && this.calloutText) {
      ctx.save();
      ctx.font = '900 22px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
      ctx.fillText(this.calloutText, w * 0.5 + 2, 92);
      ctx.fillStyle = this.calloutColor;
      ctx.fillText(this.calloutText, w * 0.5, 90);
      ctx.restore();
    }

    this._drawMinimap(ctx);
    this._drawTouchControls(ctx);
  }
}

export default PocketKartClash;
