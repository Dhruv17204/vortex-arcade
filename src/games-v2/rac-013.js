import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawGlassHud } from '../shared/v2/visual-fx.js';

const BOSS_NAMES = [
  'APEX VIPER',
  'DRIFT PHANTOM',
  'NEON SHOGUN',
  'TURBO RONIN',
  'SHADOW KING',
  'CYBER EMPEROR',
];

const STAGE_MODES = [
  { id: 'DRIFT_TRIAL', label: 'Drift Trial', hint: 'Hit target drift score' },
  { id: 'CLIP_RUSH', label: 'Clipping Rush', hint: 'Chain glowing apex zones' },
  { id: 'APEX_SKIM', label: 'Apex Near-Miss', hint: 'Skim cones without knocking' },
  { id: 'SURVIVAL', label: 'Endurance Run', hint: 'Avoid barriers & survive' },
];

export class DriftCircuitX extends BaseCanvas2DGame {
  constructor() {
    super();
    this.touchControls = {
      steerLeft: false,
      steerRight: false,
      gas: false,
      brake: false,
      drift: false,
      nitro: false,
    };
  }

  getControls() {
    return 'W/Up: Gas • S/Down: Brake • A/D: Steer • Space: Drift • Shift: Nitro • C: Cam • P: Pause • R: Restart';
  }

  _getStageConfig(lvl) {
    const isBoss = lvl % 5 === 0;
    const bossIndex = Math.min(BOSS_NAMES.length - 1, Math.floor(lvl / 5) - 1);
    const mode = isBoss
      ? { id: 'BOSS_DUEL', label: `Boss: ${BOSS_NAMES[bossIndex]}`, hint: 'Beat target & outscore boss' }
      : STAGE_MODES[(lvl - 1) % STAGE_MODES.length];

    let layout = 'oval';
    let layoutName = 'Floodlit Oval';
    if (lvl >= 6 && lvl <= 12) {
      layout = 'fig8';
      layoutName = 'Figure-8 Crossover';
    } else if (lvl >= 13 && lvl <= 20) {
      layout = 'kidney';
      layoutName = 'Wet/Dry Gymkhana';
    } else if (lvl >= 21) {
      layout = 'pro8';
      layoutName = 'Pro Drift Arena';
    }

    const halfWidth = layout === 'oval' ? 52 : layout === 'fig8' ? 46 : layout === 'kidney' ? 44 : 42;
    const baseTarget = 1650 + lvl * 340 + (isBoss ? 450 : 0);
    const timeLimit = 56 + Math.min(28, Math.floor(lvl * 0.75)) + (isBoss ? 8 : 0);
    const comboCap = lvl >= 16 ? 6 : 5;
    const wetCount = lvl < 4 ? 0 : Math.min(5, Math.floor((lvl - 1) / 4) + (layout === 'kidney' ? 1 : 0));
    const coneCount = Math.min(18, 5 + Math.floor(lvl * 0.45));
    const rivalCount = isBoss ? 1 : lvl >= 3 ? (lvl >= 14 ? 2 : 1) : 0;

    return {
      isBoss,
      bossName: isBoss ? BOSS_NAMES[bossIndex] : null,
      mode,
      layout,
      layoutName,
      halfWidth,
      targetPts: baseTarget,
      timeLimit,
      comboCap,
      wetCount,
      coneCount,
      rivalCount,
    };
  }

  _sampleCurve(layout, u) {
    const a = u * Math.PI * 2;
    const cx = this.cx;
    const cy = this.cy;
    if (layout === 'oval') {
      return { x: cx + 335 * Math.cos(a), y: cy + 174 * Math.sin(a) };
    }
    if (layout === 'fig8') {
      return { x: cx + 345 * Math.sin(a), y: cy + 168 * Math.sin(2 * a) };
    }
    if (layout === 'kidney') {
      return {
        x: cx + 318 * Math.cos(a) + 42 * Math.cos(3 * a),
        y: cy + 162 * Math.sin(a) - 34 * Math.sin(3 * a),
      };
    }
    return {
      x: cx + 335 * Math.sin(a) + 32 * Math.sin(2 * a),
      y: cy + 166 * Math.sin(2 * a) + 26 * Math.cos(a),
    };
  }

  _buildTrack(cfg) {
    const N = 140;
    const pts = [];
    for (let i = 0; i < N; i++) {
      const u = i / N;
      const p = this._sampleCurve(cfg.layout, u);
      const pNext = this._sampleCurve(cfg.layout, (i + 1) / N);
      const dx = pNext.x - p.x;
      const dy = pNext.y - p.y;
      const len = Math.hypot(dx, dy) || 1;
      const tx = dx / len;
      const ty = dy / len;
      pts.push({ x: p.x, y: p.y, tx, ty, nx: -ty, ny: tx, u });
    }
    this.trackPts = pts;

    // Place clipping zones at high-curvature apexes
    const clipCount = cfg.layout === 'oval' ? 4 : 5;
    this.clips = [];
    for (let i = 0; i < clipCount; i++) {
      const idx = Math.floor(((i + 0.5) / clipCount) * N) % N;
      const pt = pts[idx];
      this.clips.push({
        id: i,
        idx,
        x: pt.x,
        y: pt.y,
        tx: pt.tx,
        ty: pt.ty,
        r: 38,
        cooldown: 0,
        flash: 0,
      });
    }
    this.nextClipIdx = 0;

    // Wet low-grip patches
    this.wetPatches = [];
    for (let i = 0; i < cfg.wetCount; i++) {
      const idx = Math.floor(((i * 1.618 + 0.25) % 1) * N);
      const pt = pts[idx];
      const offset = ((i % 2 === 0 ? 1 : -1) * cfg.halfWidth * 0.35);
      this.wetPatches.push({
        x: pt.x + pt.nx * offset,
        y: pt.y + pt.ny * offset,
        rx: 42 + (i % 3) * 8,
        ry: 24 + (i % 2) * 6,
        rot: Math.atan2(pt.ty, pt.tx),
      });
    }

    // Knockable apex cones along inner/outer edges
    this.cones = [];
    for (let i = 0; i < cfg.coneCount; i++) {
      const idx = Math.floor(((i + 0.35) / cfg.coneCount) * N) % N;
      const pt = pts[idx];
      const side = i % 2 === 0 ? 1 : -1;
      const dist = cfg.halfWidth * 0.72;
      this.cones.push({
        x: pt.x + pt.nx * side * dist,
        y: pt.y + pt.ny * side * dist,
        vx: 0,
        vy: 0,
        rot: 0,
        vrot: 0,
        knocked: false,
        skimmedCooldown: 0,
      });
    }

    // Perimeter tire barriers around circuit outside track edges
    this.barriers = [];
    const barrierStep = 8;
    for (let i = 0; i < N; i += barrierStep) {
      const pt = pts[i];
      for (const side of [-1, 1]) {
        const bx = pt.x + pt.nx * side * (cfg.halfWidth + 22);
        const by = pt.y + pt.ny * side * (cfg.halfWidth + 22);
        // Skip barriers that fall inside another segment of a figure-8 crossover
        if (this._nearestTrackDist(bx, by).dist < cfg.halfWidth + 10) continue;
        if (bx < 22 || bx > this.W - 22 || by < 68 || by > this.H - 22) continue;
        this.barriers.push({ x: bx, y: by, r: 10, alt: (i / barrierStep + (side > 0 ? 1 : 0)) % 2 === 0 });
      }
    }

    this._renderStaticTrack(cfg);
  }

  _nearestTrackDist(x, y) {
    let bestD2 = Infinity;
    let bestIdx = 0;
    const pts = this.trackPts;
    for (let i = 0; i < pts.length; i++) {
      const dx = x - pts[i].x;
      const dy = y - pts[i].y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestIdx = i;
      }
    }
    return { dist: Math.sqrt(bestD2), idx: bestIdx, pt: pts[bestIdx] };
  }

  _renderStaticTrack(cfg) {
    if (!this._trackCanvas) {
      this._trackCanvas = document.createElement('canvas');
      this._trackCanvas.width = this.W;
      this._trackCanvas.height = this.H;
    }
    const g = this._trackCanvas.getContext('2d');
    const w = this.W;
    const h = this.H;
    const pts = this.trackPts;

    // 1. Proving ground twilight turf with subtle mowing bands
    const bg = g.createRadialGradient(this.cx, this.cy, 60, this.cx, this.cy, w * 0.72);
    bg.addColorStop(0, '#132a20');
    bg.addColorStop(1, '#091611');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    g.fillStyle = 'rgba(255,255,255,0.018)';
    for (let sx = 0; sx < w; sx += 44) {
      g.fillRect(sx, 0, 22, h);
    }

    // Proving ground paddock markings
    g.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    g.lineWidth = 1;
    g.strokeRect(24, 64, w - 48, h - 84);

    const traceTrack = () => {
      g.beginPath();
      g.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
      g.closePath();
    };

    g.lineJoin = 'round';
    g.lineCap = 'round';

    // 2. Outer gravel/runoff shoulder
    g.strokeStyle = '#1f2937';
    g.lineWidth = cfg.halfWidth * 2 + 22;
    traceTrack();
    g.stroke();

    // 3. Red & white painted kerbs
    g.strokeStyle = '#dc2626';
    g.lineWidth = cfg.halfWidth * 2 + 12;
    g.setLineDash([18, 18]);
    traceTrack();
    g.stroke();

    g.lineDashOffset = 18;
    g.strokeStyle = '#f1f5f9';
    traceTrack();
    g.stroke();
    g.setLineDash([]);
    g.lineDashOffset = 0;

    // 4. Weathered asphalt surface
    g.strokeStyle = '#1e293b';
    g.lineWidth = cfg.halfWidth * 2;
    traceTrack();
    g.stroke();

    // Subtle asphalt aggregate texture
    g.strokeStyle = 'rgba(255,255,255,0.025)';
    g.lineWidth = cfg.halfWidth * 1.85;
    g.setLineDash([3, 9]);
    traceTrack();
    g.stroke();
    g.setLineDash([]);

    // 5. Rubbered-in dark racing groove
    g.strokeStyle = 'rgba(2, 6, 23, 0.42)';
    g.lineWidth = cfg.halfWidth * 0.72;
    traceTrack();
    g.stroke();

    // 6. Center dashed racing line
    g.strokeStyle = 'rgba(250, 204, 21, 0.42)';
    g.lineWidth = 2.5;
    g.setLineDash([14, 16]);
    traceTrack();
    g.stroke();
    g.setLineDash([]);

    // 7. Figure-8 crossover stencils
    if (cfg.layout === 'fig8' || cfg.layout === 'pro8') {
      g.save();
      g.translate(this.cx, this.cy);
      g.strokeStyle = 'rgba(248, 250, 252, 0.25)';
      g.lineWidth = 2;
      g.strokeRect(-32, -32, 64, 64);
      g.fillStyle = 'rgba(250, 204, 21, 0.22)';
      g.font = '800 11px Inter, system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('X-OVER', 0, 0);
      g.restore();
    }

    // 8. Start/Finish checkered line
    const sPt = pts[0];
    g.save();
    g.translate(sPt.x, sPt.y);
    g.rotate(Math.atan2(sPt.ty, sPt.tx));
    const hw = cfg.halfWidth - 4;
    for (let row = -hw; row < hw; row += 8) {
      for (let col = -6; col < 6; col += 6) {
        g.fillStyle = ((Math.floor(row / 8) + Math.floor(col / 6)) % 2 === 0) ? '#f8fafc' : '#0f172a';
        g.fillRect(col, row, 6, 8);
      }
    }
    g.restore();

    // 9. Tire barriers
    for (const b of this.barriers) {
      g.fillStyle = 'rgba(0,0,0,0.4)';
      g.beginPath();
      g.arc(b.x + 2, b.y + 3, b.r, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = b.alt ? '#ef4444' : '#e2e8f0';
      g.beginPath();
      g.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#0f172a';
      g.beginPath();
      g.arc(b.x, b.y, b.r * 0.48, 0, Math.PI * 2);
      g.fill();
    }

    // 10. Corner Floodlight Towers & warm radial pools
    const towers = [
      { x: 34, y: 74 },
      { x: w - 34, y: 74 },
      { x: 34, y: h - 34 },
      { x: w - 34, y: h - 34 },
    ];
    for (const t of towers) {
      const pool = g.createRadialGradient(t.x, t.y, 10, t.x, t.y, 260);
      pool.addColorStop(0, 'rgba(254, 243, 199, 0.16)');
      pool.addColorStop(0.5, 'rgba(56, 189, 248, 0.05)');
      pool.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = pool;
      g.beginPath();
      g.arc(t.x, t.y, 260, 0, Math.PI * 2);
      g.fill();

      g.fillStyle = '#334155';
      g.beginPath();
      g.arc(t.x, t.y, 9, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fef08a';
      g.beginPath();
      g.arc(t.x, t.y, 4.5, 0, Math.PI * 2);
      g.fill();
    }
  }

  setupWorld() {
    this.time = 0;
    this.cx = this.W / 2;
    this.cy = this.H / 2 + 12;
    this.cfg = this._getStageConfig(this.level);

    this._buildTrack(this.cfg);

    const startPt = this.trackPts[0];
    const startAng = Math.atan2(startPt.ty, startPt.tx);
    this.car = {
      x: startPt.x,
      y: startPt.y,
      vx: 0,
      vy: 0,
      angle: startAng,
      angVel: 0,
      steerVis: 0,
      speed: 0,
      slipAngle: 0,
      drifting: false,
      braking: false,
      nitro: 75,
      boosting: false,
      endurance: 100,
      prevRearL: null,
      prevRearR: null,
    };

    // AI Rivals / Boss
    this.rivals = [];
    for (let i = 0; i < this.cfg.rivalCount; i++) {
      const isBoss = this.cfg.isBoss && i === 0;
      const uOffset = (0.12 + i * 0.35) % 1;
      const idx = Math.floor(uOffset * this.trackPts.length);
      const rPt = this.trackPts[idx];
      this.rivals.push({
        isBoss,
        name: isBoss ? this.cfg.bossName : `RIVAL ${i + 1}`,
        u: uOffset,
        x: rPt.x,
        y: rPt.y,
        angle: Math.atan2(rPt.ty, rPt.tx),
        speed: isBoss ? 225 + this.level * 2.2 : 195 + this.level * 1.8,
        driftOffset: 0,
        driftPts: isBoss ? Math.round(this.cfg.targetPts * 0.25) : 0,
        colorTop: isBoss ? '#f43f5e' : '#a855f7',
        colorBot: isBoss ? '#9f1239' : '#6b21a8',
      });
    }

    this.combo = 1;
    this.peakCombo = 1;
    this.comboDecay = 0;
    this.driftPts = 0;
    this.targetPts = this.cfg.targetPts;
    this.timeLeft = this.cfg.timeLimit;
    this.smoke = [];
    this.skids = [];
    this.cameraMode = 'OVERVIEW'; // 'OVERVIEW' | 'CHASE'
    this.camX = this.cx;
    this.camY = this.cy;
    this.camZoom = 1;
    this.driftSnapCooldown = 0;
    this.tandemActive = false;

    // On-canvas interactive buttons (min 44x44px tap targets)
    this.uiButtons = [
      { id: 'CAM', x: this.W - 154, y: this.H - 54, w: 66, h: 42, label: 'CAM' },
      { id: 'NITRO', x: this.W - 80, y: this.H - 54, w: 66, h: 42, label: 'NITRO' },
    ];
    this._wasPointerDown = false;
  }

  _rearWheelPositions(car) {
    const cos = Math.cos(car.angle);
    const sin = Math.sin(car.angle);
    const rx = -sin;
    const ry = cos;
    return {
      lx: car.x - cos * 13 + rx * 7,
      ly: car.y - sin * 13 + ry * 7,
      rx: car.x - cos * 13 - rx * 7,
      ry: car.y - sin * 13 - ry * 7,
    };
  }

  update(dt) {
    this.time += dt;
    this.driftSnapCooldown = Math.max(0, this.driftSnapCooldown - dt);

    // Camera toggle (KeyC or on-canvas CAM button)
    if (this.input.consumePress('KeyC')) {
      this.cameraMode = this.cameraMode === 'OVERVIEW' ? 'CHASE' : 'OVERVIEW';
      this.sound?.click?.();
    }

    // Check on-canvas buttons
    const ptr = this.input.pointer;
    let ptrNitro = false;
    if (ptr && ptr.down) {
      for (const btn of this.uiButtons) {
        if (ptr.x >= btn.x && ptr.x <= btn.x + btn.w && ptr.y >= btn.y && ptr.y <= btn.y + btn.h) {
          if (btn.id === 'NITRO') ptrNitro = true;
          if (btn.id === 'CAM' && !this._wasPointerDown) {
            this.cameraMode = this.cameraMode === 'OVERVIEW' ? 'CHASE' : 'OVERVIEW';
            this.sound?.click?.();
          }
        }
      }
    }
    this._wasPointerDown = !!(ptr && ptr.down);

    // Combined Desktop + Touch inputs
    const tc = this.touchControls;
    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']) || tc.gas;
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']) || tc.brake;
    const steer =
      ((this.input.anyDown(['KeyD', 'ArrowRight']) || tc.steerRight) ? 1 : 0) -
      ((this.input.anyDown(['KeyA', 'ArrowLeft']) || tc.steerLeft) ? 1 : 0);
    const spaceJustPressed = this.input.consumePress('Space');
    const driftHeld = this.input.anyDown(['Space']) || tc.drift;
    const nitroHeld = this.input.anyDown(['ShiftLeft', 'ShiftRight']) || tc.nitro || ptrNitro;

    const car = this.car;
    car.braking = brake;
    car.steerVis += (steer * 0.42 - car.steerVis) * Math.min(1, dt * 14);

    // Surface check: tarmac vs off-track grass vs wet patch
    const trackInfo = this._nearestTrackDist(car.x, car.y);
    const offTrack = trackInfo.dist > this.cfg.halfWidth + 4;
    let onWet = false;
    for (const wp of this.wetPatches) {
      if (Math.hypot(car.x - wp.x, car.y - wp.y) < wp.rx) {
        onWet = true;
        break;
      }
    }

    // Nitrous boost
    car.boosting = nitroHeld && car.nitro > 2 && throttle;
    if (car.boosting) {
      car.nitro = Math.max(0, car.nitro - 28 * dt);
      if (Math.random() < 0.45) {
        const bx = car.x - Math.cos(car.angle) * 20;
        const by = car.y - Math.sin(car.angle) * 20;
        this.fx.trail(bx, by, { color: '#38bdf8', size: 5, life: 0.18 });
      }
      if (Math.floor(this.time * 12) !== Math.floor((this.time - dt) * 12)) {
        this.sound?.turbo?.();
      }
    }

    // Decompose velocity into car's local forward & lateral axes
    const fx = Math.cos(car.angle);
    const fy = Math.sin(car.angle);
    const rx = -fy;
    const ry = fx;

    let fwdSpeed = car.vx * fx + car.vy * fy;
    let latSpeed = car.vx * rx + car.vy * ry;

    // Acceleration & Braking
    const maxSpd = (car.boosting ? 430 : 325) * (offTrack ? 0.62 : 1);
    const accel = (car.boosting ? 520 : 310) * (onWet ? 0.85 : 1) * (offTrack ? 0.65 : 1);
    if (throttle) {
      fwdSpeed = Math.min(maxSpd, fwdSpeed + accel * dt);
    } else if (brake) {
      fwdSpeed = Math.max(-110, fwdSpeed - 390 * dt);
    } else {
      fwdSpeed *= Math.pow(offTrack ? 0.18 : 0.48, dt);
    }

    // Single-tap drift snap initiation
    if (spaceJustPressed && Math.abs(fwdSpeed) > 95 && steer !== 0 && this.driftSnapCooldown <= 0) {
      latSpeed -= steer * 115;
      car.angVel += steer * 1.4;
      this.driftSnapCooldown = 0.25;
      this.sound?.slice?.();
    }

    // Steering & angular velocity
    const speedFactor = Math.min(1, Math.hypot(car.vx, car.vy) / 110);
    const dirSign = fwdSpeed >= -10 ? 1 : -1;
    const turnAuthority = driftHeld ? 3.55 : 2.55;
    const targetAngVel = steer * turnAuthority * speedFactor * dirSign;
    car.angVel += (targetAngVel - car.angVel) * Math.min(1, dt * 11);
    car.angle += car.angVel * dt;

    // Lateral grip: lower when drifting or on wet patches, enabling real slip angle
    let latGrip = driftHeld ? 2.1 : 6.8;
    if (onWet) latGrip *= 0.55;
    if (offTrack) latGrip *= 0.72;
    latSpeed *= Math.exp(-latGrip * dt);

    // Reconstruct world velocity from updated heading
    const nfx = Math.cos(car.angle);
    const nfy = Math.sin(car.angle);
    const nrx = -nfy;
    const nry = nfx;
    car.vx = nfx * fwdSpeed + nrx * latSpeed;
    car.vy = nfy * fwdSpeed + nry * latSpeed;
    car.speed = Math.hypot(car.vx, car.vy);
    car.slipAngle = Math.atan2(latSpeed, Math.max(20, Math.abs(fwdSpeed)));

    car.x = Math.max(22, Math.min(this.W - 22, car.x + car.vx * dt));
    car.y = Math.max(66, Math.min(this.H - 22, car.y + car.vy * dt));

    // Tire barrier collisions
    for (const b of this.barriers) {
      const dx = car.x - b.x;
      const dy = car.y - b.y;
      const d = Math.hypot(dx, dy);
      const minD = b.r + 14;
      if (d < minD && d > 0.001) {
        const nx = dx / d;
        const ny = dy / d;
        car.x = b.x + nx * minD;
        car.y = b.y + ny * minD;
        const vn = car.vx * nx + car.vy * ny;
        if (vn < 0) {
          car.vx -= 1.45 * vn * nx;
          car.vy -= 1.45 * vn * ny;
          car.vx *= 0.65;
          car.vy *= 0.65;
          this.combo = Math.max(1, this.combo * 0.6);
          this.fx.shake(5, 0.16);
          this.fx.burst(b.x + nx * b.r, b.y + ny * b.r, { count: 8, colors: ['#ef4444', '#f8fafc'], speed: 120 });
          this.sound?.impact?.();
          if (this.cfg.mode.id === 'SURVIVAL') {
            car.endurance = Math.max(0, car.endurance - 14);
            this.fx.floatText(car.x, car.y - 20, '-14% HP', '#ef4444', 15);
          }
        }
      }
    }

    // Apex cones: near-miss skim bonus vs knock penalty
    for (const cone of this.cones) {
      cone.skimmedCooldown = Math.max(0, cone.skimmedCooldown - dt);
      if (cone.knocked) {
        cone.x += cone.vx * dt;
        cone.y += cone.vy * dt;
        cone.rot += cone.vrot * dt;
        cone.vx *= Math.exp(-3.5 * dt);
        cone.vy *= Math.exp(-3.5 * dt);
        cone.vrot *= Math.exp(-3.5 * dt);
        continue;
      }
      const d = Math.hypot(car.x - cone.x, car.y - cone.y);
      if (d < 20) {
        cone.knocked = true;
        cone.vx = car.vx * 0.85 + (cone.x - car.x) * 8;
        cone.vy = car.vy * 0.85 + (cone.y - car.y) * 8;
        cone.vrot = (Math.random() > 0.5 ? 1 : -1) * 14;
        this.combo = Math.max(1, this.combo - 0.8);
        this.fx.floatText(cone.x, cone.y - 12, 'CONE HIT!', '#fb923c', 13);
        this.sound?.hit?.();
        if (this.cfg.mode.id === 'SURVIVAL') {
          car.endurance = Math.max(0, car.endurance - 6);
        }
      } else if (d < 40 && car.speed > 120 && cone.skimmedCooldown <= 0) {
        cone.skimmedCooldown = 3.5;
        const bonus = this.cfg.mode.id === 'APEX_SKIM' ? 140 : 75;
        this.driftPts += bonus * this.combo;
        car.nitro = Math.min(100, car.nitro + 12);
        this.fx.ring(cone.x, cone.y, { color: '#38bdf8', maxRadius: 34, life: 0.3 });
        this.fx.floatText(cone.x, cone.y - 14, `SKIM +${Math.round(bonus * this.combo)}`, '#38bdf8', 13);
        this.sound?.coin?.();
      }
    }

    // Update AI Rivals & Boss
    this.tandemActive = false;
    for (const r of this.rivals) {
      const playerDist = Math.hypot(car.x - r.x, car.y - r.y);
      // Gentle rubber-banding for Boss
      let spd = r.speed;
      if (r.isBoss) {
        const scoreGap = this.driftPts - r.driftPts;
        if (scoreGap > 300) spd *= 1.12;
        else if (scoreGap < -400) spd *= 0.92;
      }
      r.u = (r.u + (spd / 1650) * dt) % 1;
      const idxFloat = r.u * this.trackPts.length;
      const i0 = Math.floor(idxFloat) % this.trackPts.length;
      const i1 = (i0 + 1) % this.trackPts.length;
      const frac = idxFloat - Math.floor(idxFloat);
      const p0 = this.trackPts[i0];
      const p1 = this.trackPts[i1];
      r.x = p0.x + (p1.x - p0.x) * frac;
      r.y = p0.y + (p1.y - p0.y) * frac;
      const targetAng = Math.atan2(p0.ty, p0.tx);
      let diff = targetAng - r.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      r.driftOffset = Math.max(-0.35, Math.min(0.35, diff * 2.5));
      r.angle += diff * Math.min(1, dt * 8);

      if (r.isBoss) {
        r.driftPts += (95 + this.level * 5.5) * dt;
      }
      if (playerDist < 95 && Math.abs(car.slipAngle) > 0.16 && car.speed > 110) {
        this.tandemActive = true;
      }
    }

    // Clipping zone cooldowns & anti-cheese progression
    let inActiveZone = false;
    for (const c of this.clips) {
      if (c.cooldown > 0) c.cooldown = Math.max(0, c.cooldown - dt);
      if (c.flash > 0) c.flash = Math.max(0, c.flash - dt);

      const d = Math.hypot(car.x - c.x, car.y - c.y);
      if (d < c.r + 16 && c.cooldown <= 0 && !offTrack) {
        inActiveZone = true;
        if (Math.abs(car.slipAngle) > 0.15 && car.speed > 105) {
          c.cooldown = 5.5;
          c.flash = 0.5;
          this.nextClipIdx = (c.id + 1) % this.clips.length;
          const zoneBonus = (this.cfg.mode.id === 'CLIP_RUSH' ? 220 : 140) * this.combo;
          this.driftPts += zoneBonus;
          car.nitro = Math.min(100, car.nitro + 18);
          this.combo = Math.min(this.cfg.comboCap, this.combo + 0.65);
          this.fx.ring(c.x, c.y, { color: '#f43f5e', maxRadius: 68, life: 0.42 });
          this.fx.floatText(c.x, c.y - 16, `APEX +${Math.round(zoneBonus)}`, '#fb7185', 16);
          this.sound?.score?.();
        }
      }
    }

    // Drift scoring, dual-tire skidmarks & combo-scaled smoke
    const isDrifting = !offTrack && car.speed > 105 && (Math.abs(car.slipAngle) > 0.16 || (driftHeld && Math.abs(steer) > 0));
    car.drifting = isDrifting;

    const wheels = this._rearWheelPositions(car);
    if (isDrifting) {
      this.comboDecay = 1;
      const comboGain = (inActiveZone ? 1.4 : 0.48) * (this.tandemActive ? 1.35 : 1);
      this.combo = Math.min(this.cfg.comboCap, this.combo + comboGain * dt);
      this.peakCombo = Math.max(this.peakCombo, this.combo);

      const baseRate = inActiveZone ? 210 : 105;
      const tandemMult = this.tandemActive ? 1.5 : 1;
      this.driftPts += baseRate * this.combo * tandemMult * dt;
      car.nitro = Math.min(100, car.nitro + 10 * dt);

      // Dual rear-tire continuous skidmarks
      if (car.prevRearL && car.prevRearR) {
        if (this.skids.length > 240) this.skids.shift();
        this.skids.push({
          lx1: car.prevRearL.x,
          ly1: car.prevRearL.y,
          lx2: wheels.lx,
          ly2: wheels.ly,
          rx1: car.prevRearR.x,
          ry1: car.prevRearR.y,
          rx2: wheels.rx,
          ry2: wheels.ry,
          wet: onWet,
        });
      }
      car.prevRearL = { x: wheels.lx, y: wheels.ly };
      car.prevRearR = { x: wheels.rx, y: wheels.ry };

      // Combo-scaled tire smoke from rear wheels
      const tierColor =
        this.combo >= 4.5 ? '244, 63, 94' :
        this.combo >= 3.0 ? '56, 189, 248' :
        '226, 232, 240';
      if (this.smoke.length < 140) {
        const useLeft = Math.random() < 0.5;
        this.smoke.push({
          x: useLeft ? wheels.lx : wheels.rx,
          y: useLeft ? wheels.ly : wheels.ry,
          life: 0.62,
          col: onWet ? '186, 230, 253' : tierColor,
        });
      }
      if (inActiveZone && Math.random() < 0.35) {
        this.fx.trail(wheels.lx, wheels.ly, { color: '#f43f5e', size: 4, life: 0.24 });
      }
    } else {
      car.prevRearL = null;
      car.prevRearR = null;
      this.comboDecay = Math.max(0, this.comboDecay - 0.55 * dt);
      if (this.comboDecay <= 0) {
        this.combo = Math.max(1, this.combo - 0.65 * dt);
      }
      if (offTrack && car.speed > 75 && Math.random() < 0.35 && this.smoke.length < 140) {
        this.smoke.push({ x: wheels.lx, y: wheels.ly, life: 0.4, col: '101, 163, 13' });
      }
    }

    for (let i = this.smoke.length - 1; i >= 0; i--) {
      this.smoke[i].life -= dt;
      if (this.smoke[i].life <= 0) this.smoke.splice(i, 1);
    }

    // Smooth camera tracking for CHASE mode
    if (this.cameraMode === 'CHASE') {
      const leadX = car.x + car.vx * 0.22;
      const leadY = car.y + car.vy * 0.22;
      this.camX += (leadX - this.camX) * Math.min(1, dt * 7);
      this.camY += (leadY - this.camY) * Math.min(1, dt * 7);
      this.camZoom += (1.42 - this.camZoom) * Math.min(1, dt * 6);
    } else {
      this.camX += (this.cx - this.camX) * Math.min(1, dt * 8);
      this.camY += (this.cy - this.camY) * Math.min(1, dt * 8);
      this.camZoom += (1 - this.camZoom) * Math.min(1, dt * 8);
    }

    // Timer & Win / Fail evaluation
    this.timeLeft -= dt;
    this.reportScore(this.driftPts);

    const bossCleared = !this.cfg.isBoss || this.driftPts > this.rivals[0].driftPts;
    if (this.driftPts >= this.targetPts && bossCleared) {
      const stars = this.timeLeft > this.cfg.timeLimit * 0.3 ? 3 : this.timeLeft > this.cfg.timeLimit * 0.12 ? 2 : 1;
      this.finishStage(stars);
    } else if (this.timeLeft <= 0 || (this.cfg.mode.id === 'SURVIVAL' && car.endurance <= 0)) {
      this.failGame();
    }
  }

  _drawCar(ctx, x, y, angle, steerVis, bodyTop, bodyBot, isPlayer, braking, boosting) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Directional drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.roundRect(-19, -9, 40, 22, 6);
    ctx.fill();

    // Warm headlight cones
    const beam = ctx.createLinearGradient(16, 0, 82, 0);
    beam.addColorStop(0, 'rgba(254, 240, 138, 0.32)');
    beam.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(16, -9);
    ctx.lineTo(82, -26);
    ctx.lineTo(82, 26);
    ctx.lineTo(16, 9);
    ctx.closePath();
    ctx.fill();

    // Four wheels (front steerable)
    ctx.fillStyle = '#090d16';
    ctx.fillRect(-15, -13, 9, 4);
    ctx.fillRect(-15, 9, 9, 4);
    for (const wy of [-11, 11]) {
      ctx.save();
      ctx.translate(10, wy);
      ctx.rotate(steerVis);
      ctx.fillRect(-4.5, -2, 9, 4);
      ctx.restore();
    }

    // Sculpted coupe chassis with two-tone livery
    const cg = ctx.createLinearGradient(-19, -11, -19, 11);
    cg.addColorStop(0, bodyTop);
    cg.addColorStop(1, bodyBot);
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.roundRect(-19, -10.5, 38, 21, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Racing stripe
    ctx.fillStyle = isPlayer ? 'rgba(248, 250, 252, 0.78)' : 'rgba(250, 204, 21, 0.75)';
    ctx.fillRect(-18, -2, 36, 4);

    // Tinted cockpit glass
    ctx.fillStyle = '#0b1120';
    ctx.beginPath();
    ctx.roundRect(-7, -8, 16, 16, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(148, 163, 184, 0.32)';
    ctx.fillRect(3, -6.5, 4, 13);

    // Headlights
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(15, -8.5, 3.5, 4.5);
    ctx.fillRect(15, 4, 3.5, 4.5);

    // Reactive brake / taillights
    ctx.fillStyle = braking ? '#ff2a55' : '#991b1b';
    ctx.fillRect(-19.5, -8.5, 2.5, 5);
    ctx.fillRect(-19.5, 3.5, 2.5, 5);

    // Twin-exhaust nitrous flame jets
    if (boosting) {
      const fl = 10 + Math.random() * 10;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(-19, -7); ctx.lineTo(-19 - fl, -5); ctx.lineTo(-19, -3);
      ctx.moveTo(-19, 3); ctx.lineTo(-19 - fl, 5); ctx.lineTo(-19, 7);
      ctx.fill();
    }

    ctx.restore();
  }

  draw(ctx) {
    const w = this.W;
    const h = this.H;

    ctx.save();
    if (this.camZoom !== 1) {
      ctx.translate(w / 2, h / 2);
      ctx.scale(this.camZoom, this.camZoom);
      ctx.translate(-this.camX, -this.camY);
    }

    // 1. Pre-rendered floodlit proving-ground track
    if (this._trackCanvas) {
      ctx.drawImage(this._trackCanvas, 0, 0);
    }

    // 2. Wet low-grip skidpad patches
    for (const wp of this.wetPatches) {
      ctx.save();
      ctx.translate(wp.x, wp.y);
      ctx.rotate(wp.rot);
      const wg = ctx.createRadialGradient(-8, -4, 4, 0, 0, wp.rx);
      wg.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
      wg.addColorStop(1, 'rgba(14, 116, 144, 0.08)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.ellipse(0, 0, wp.rx, wp.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Dual rear-tire continuous skidmark ribbons
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    const skLen = this.skids.length;
    for (let i = 0; i < skLen; i++) {
      const sk = this.skids[i];
      const alpha = ((i + 1) / skLen) * (sk.wet ? 0.24 : 0.45);
      ctx.strokeStyle = sk.wet ? `rgba(148, 163, 184, ${alpha})` : `rgba(8, 10, 14, ${alpha})`;
      ctx.beginPath();
      ctx.moveTo(sk.lx1, sk.ly1);
      ctx.lineTo(sk.lx2, sk.ly2);
      ctx.moveTo(sk.rx1, sk.ry1);
      ctx.lineTo(sk.rx2, sk.ry2);
      ctx.stroke();
    }

    // 4. Clipping zones with active pulse & cooldown state
    for (const c of this.clips) {
      const ready = c.cooldown <= 0;
      const isNext = c.id === this.nextClipIdx;
      const pulse = c.r + (ready ? Math.sin(this.time * 6 + c.id) * 3.5 : 0);
      ctx.fillStyle = ready
        ? (isNext ? 'rgba(244, 63, 94, 0.26)' : 'rgba(244, 63, 94, 0.14)')
        : 'rgba(100, 116, 139, 0.12)';
      ctx.beginPath();
      ctx.arc(c.x, c.y, pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = ready ? (isNext ? '#fb7185' : '#f43f5e88') : '#64748b66';
      ctx.lineWidth = isNext && ready ? 2.8 : 1.8;
      ctx.stroke();

      if (ready) {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(Math.atan2(c.ty, c.tx));
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-6, -7); ctx.lineTo(4, 0); ctx.lineTo(-6, 7);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 5. Apex cones
    for (const cone of this.cones) {
      ctx.save();
      ctx.translate(cone.x, cone.y);
      ctx.rotate(cone.rot);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.arc(1.5, 2, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = cone.knocked ? '#c2410c' : '#f97316';
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(0, 0, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 6. Combo-scaled tire smoke
    for (const s of this.smoke) {
      ctx.fillStyle = `rgba(${s.col},${(s.life * 0.55).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, (1 - s.life) * 18 + 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. AI Rivals / Boss
    for (const r of this.rivals) {
      this._drawCar(ctx, r.x, r.y, r.angle + r.driftOffset, 0, r.colorTop, r.colorBot, false, false, false);
      ctx.fillStyle = r.isBoss ? '#fda4af' : '#d8b4fe';
      ctx.font = '700 10px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(r.name, r.x, r.y - 20);
    }

    // 8. Player Drift Coupe + Next-Zone Directional Arrow
    const car = this.car;
    this._drawCar(ctx, car.x, car.y, car.angle, car.steerVis, '#38bdf8', '#0284c7', true, car.braking, car.boosting);

    const nextZone = this.clips[this.nextClipIdx];
    if (nextZone) {
      const ang = Math.atan2(nextZone.y - car.y, nextZone.x - car.x);
      const ax = car.x + Math.cos(ang) * 32;
      const ay = car.y + Math.sin(ang) * 32;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(ang);
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.moveTo(6, 0); ctx.lineTo(-4, -4); ctx.lineTo(-4, 4); ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();

    // 9. Top Glass HUD (cleanly spaced, no crowding)
    const stageTag = `S${this.level} • ${this.cfg.mode.label}`;
    drawGlassHud(ctx, w, stageTag, [
      { text: `${Math.round(this.driftPts)} / ${this.targetPts}`, color: '#f43f5e' },
      { text: `x${this.combo.toFixed(1)}`, color: '#facc15' },
      { text: `${Math.max(0, this.timeLeft).toFixed(1)}s`, color: '#38bdf8' },
    ], this.cfg.layoutName);

    // 10. Bottom-left Telemetry Cluster (Speed, Nitrous, Boss Gap / Endurance)
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.beginPath();
    ctx.roundRect(14, h - 68, 232, 54, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const kmh = Math.round(car.speed * 0.58);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 18px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${kmh}`, 26, h - 42);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 10px Inter, system-ui, sans-serif';
    ctx.fillText('KM/H', 26, h - 25);

    // Nitrous meter
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('NITRO', 88, h - 47);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath(); ctx.roundRect(88, h - 41, 142, 8, 4); ctx.fill();
    ctx.fillStyle = car.boosting ? '#facc15' : '#38bdf8';
    ctx.beginPath(); ctx.roundRect(88, h - 41, 142 * (car.nitro / 100), 8, 4); ctx.fill();

    // Boss score gap or Survival endurance bar
    if (this.cfg.isBoss && this.rivals[0]) {
      const gap = Math.round(this.driftPts - this.rivals[0].driftPts);
      ctx.fillStyle = gap >= 0 ? '#4ade80' : '#fb7185';
      ctx.font = '700 11px Inter, system-ui, sans-serif';
      ctx.fillText(`BOSS GAP: ${gap >= 0 ? '+' : ''}${gap}`, 88, h - 22);
    } else if (this.cfg.mode.id === 'SURVIVAL') {
      ctx.fillStyle = car.endurance > 35 ? '#4ade80' : '#ef4444';
      ctx.font = '700 11px Inter, system-ui, sans-serif';
      ctx.fillText(`ENDURANCE: ${Math.round(car.endurance)}%`, 88, h - 22);
    } else if (this.tandemActive) {
      ctx.fillStyle = '#facc15';
      ctx.font = '800 11px Inter, system-ui, sans-serif';
      ctx.fillText('TANDEM PROXIMITY x1.5!', 88, h - 22);
    } else {
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 10.5px Inter, system-ui, sans-serif';
      ctx.fillText(this.cfg.mode.hint, 88, h - 22);
    }

    // 11. On-canvas CAM & NITRO touch buttons (min 42px height, >= 44px width)
    for (const btn of this.uiButtons) {
      const active = btn.id === 'NITRO' ? car.boosting : this.cameraMode === 'CHASE';
      ctx.fillStyle = active ? 'rgba(56, 189, 248, 0.35)' : 'rgba(15, 23, 42, 0.82)';
      ctx.beginPath();
      ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 10);
      ctx.fill();
      ctx.strokeStyle = active ? '#38bdf8' : 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 12px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2);
    }

    ctx.restore();
  }
}

export default DriftCircuitX;
