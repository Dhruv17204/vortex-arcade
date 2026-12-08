import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

const DISTRICTS = [
  { name: 'Suburban Merge', shoulder: '#0b1322', road: '#1e293b', trim: '#f59e0b', lamp: '#fde68a', skyTint: 'rgba(56, 189, 248, 0.06)', semiRate: 0.20, changerRate: 0.12, ambRate: 0.05, grip: 1.0, rain: false, closedLane: -1 },
  { name: 'Freight Corridor', shoulder: '#12151e', road: '#1c2432', trim: '#fb923c', lamp: '#fdba74', skyTint: 'rgba(251, 146, 60, 0.07)', semiRate: 0.38, changerRate: 0.18, ambRate: 0.07, grip: 1.0, rain: false, closedLane: -1 },
  { name: 'Turn-Signal Rush', shoulder: '#0b1024', road: '#1a2236', trim: '#38bdf8', lamp: '#7dd3fc', skyTint: 'rgba(139, 92, 246, 0.08)', semiRate: 0.24, changerRate: 0.32, ambRate: 0.09, grip: 1.0, rain: false, closedLane: -1 },
  { name: 'Construction Zone', shoulder: '#17120c', road: '#222733', trim: '#f97316', lamp: '#fed7aa', skyTint: 'rgba(249, 115, 22, 0.08)', semiRate: 0.28, changerRate: 0.26, ambRate: 0.09, grip: 0.95, rain: false, closedLane: 0 },
  { name: 'Midnight Rain', shoulder: '#060c1a', road: '#141e30', trim: '#38bdf8', lamp: '#bae6fd', skyTint: 'rgba(14, 165, 233, 0.10)', semiRate: 0.26, changerRate: 0.30, ambRate: 0.11, grip: 0.72, rain: true, closedLane: -1 },
  { name: 'Gridlock Gauntlet', shoulder: '#13091a', road: '#1a1c2e', trim: '#f43f5e', lamp: '#fda4af', skyTint: 'rgba(244, 63, 94, 0.09)', semiRate: 0.32, changerRate: 0.38, ambRate: 0.13, grip: 0.92, rain: false, closedLane: -1 },
];

const OBJECTIVES = ['Sprint', 'Near-Miss Rush', 'Time Attack', 'Slipstream Trial', 'Survival'];

export class TrafficEscapeGridlock extends BaseCanvas2DGame {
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
    this._canvasTouchActive = {
      left: false,
      right: false,
      gas: false,
      brake: false,
      drift: false,
      nitro: false,
    };
    this._activePointers = new Map();
    this._pointerBound = false;
  }

  getControls() {
    return 'A/D or Arrows: Steer • W/S: Throttle/Brake • Space: Nitro • Shift: Drift/E-Brake • C: Camera • P: Pause';
  }

  _getDistrict(lvl) {
    const idx = Math.min(DISTRICTS.length - 1, Math.floor((lvl - 1) / 5));
    const base = DISTRICTS[idx];
    if (base.closedLane >= 0) {
      // Alternate left/right closed outer lane across construction stages 16-20
      return { ...base, closedLane: (lvl % 2 === 0) ? 0 : 4 };
    }
    return base;
  }

  _bindCanvasPointers() {
    if (this._pointerBound || !this.canvas) return;
    this._pointerBound = true;
    const isTouchEnv = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || window.innerWidth <= 920;
    this._showTouchPad = isTouchEnv;

    const getCanvasPos = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return { x: 0, y: 0 };
      return {
        x: ((e.clientX - rect.left) / rect.width) * this.W,
        y: ((e.clientY - rect.top) / rect.height) * this.H,
      };
    };

    const syncPointers = () => {
      for (const k of Object.keys(this._canvasTouchActive)) {
        this._canvasTouchActive[k] = false;
      }
      for (const pos of this._activePointers.values()) {
        for (const btn of this._touchButtons) {
          if (pos.x >= btn.x && pos.x <= btn.x + btn.w && pos.y >= btn.y && pos.y <= btn.y + btn.h) {
            this._canvasTouchActive[btn.id] = true;
          }
        }
      }
    };

    this._onPtrDown = (e) => {
      if (e.pointerType === 'touch') this._showTouchPad = true;
      const pos = getCanvasPos(e);
      this._activePointers.set(e.pointerId, pos);
      syncPointers();
    };
    this._onPtrMove = (e) => {
      if (!this._activePointers.has(e.pointerId)) return;
      this._activePointers.set(e.pointerId, getCanvasPos(e));
      syncPointers();
    };
    this._onPtrUp = (e) => {
      this._activePointers.delete(e.pointerId);
      syncPointers();
    };

    this.canvas.addEventListener('pointerdown', this._onPtrDown);
    window.addEventListener('pointermove', this._onPtrMove);
    window.addEventListener('pointerup', this._onPtrUp);
    window.addEventListener('pointercancel', this._onPtrUp);
  }

  teardown() {
    if (this._pointerBound && this.canvas) {
      this.canvas.removeEventListener('pointerdown', this._onPtrDown);
      window.removeEventListener('pointermove', this._onPtrMove);
      window.removeEventListener('pointerup', this._onPtrUp);
      window.removeEventListener('pointercancel', this._onPtrUp);
      this._pointerBound = false;
    }
    this._activePointers.clear();
    super.teardown();
  }

  setupWorld() {
    this.lvl = Math.max(1, Math.min(30, this.level || 1));
    this.district = this._getDistrict(this.lvl);
    this.isBossStage = (this.lvl % 5 === 0);
    this.objective = this.isBossStage ? 'Boss Duel' : OBJECTIVES[(this.lvl - 1) % OBJECTIVES.length];

    this.time = 0;
    this.laneX = [240, 360, 480, 600, 720];
    this.roadLeft = 186;
    this.roadRight = 774;
    this.roadWidth = 588;

    // Player physics state
    this.px = 480;
    this.py = 425;
    this.vx = 0;
    this.roll = 0;
    this.speed = 260;
    this.baseMinSpeed = 135;
    this.baseMaxSpeed = 450 + Math.min(50, this.lvl * 1.5);
    this.hull = 3;
    this.maxHull = 3;
    this.invulnTimer = 0;
    this.isBraking = false;
    this.isDrifting = false;
    this.drafting = false;
    this.draftTimer = 0;
    this.draftTimeTotal = 0;

    // Nitrous & Combo
    this.nitro = 45;
    this.nitroActive = false;
    this.nearMiss = 0;
    this.combo = 1;
    this.maxCombo = 1;
    this.comboTimer = 0;
    this.bonusScore = 0;

    // Distance & Stage Goals (1,200m - 5,800m range)
    this.dist = 0;
    this.targetDist = 1200 + this.lvl * 150;
    this.objectiveTarget = this.objective === 'Near-Miss Rush'
      ? 4 + Math.floor(this.lvl / 4)
      : (this.objective === 'Slipstream Trial' ? Math.round((3.0 + this.lvl * 0.25) * 10) / 10 : 0);

    // Time limit (tight for Time Attack, generous par for others)
    const parSpeedMps = 78;
    const baseTime = this.targetDist / parSpeedMps;
    this.timeLimit = this.objective === 'Time Attack'
      ? Math.round(baseTime * 0.95 + 6)
      : Math.round(baseTime * 1.55 + 14);
    this.timeLeft = this.timeLimit;

    // Camera framing
    this.camMode = 'CHASE'; // 'CHASE' | 'WIDE'
    this.camZoom = 1.0;

    // Boss Rival state on stages 5, 10, 15, 20, 25, 30
    this.boss = this.isBossStage ? {
      name: `APEX-${this.lvl}`,
      dist: 65,
      x: this.laneX[2],
      targetLane: 2,
      laneTimer: 1.5,
      spd: 295 + this.lvl * 2.2,
      color: '#dc2626',
    } : null;

    // Initial traffic (safe, non-overlapping, respecting closed lane)
    this.traffic = [];
    this._seedInitialTraffic();
    this.spawnTimer = 0.45;
    this.sirenCooldown = 0;

    // Visual pools
    this.skidmarks = [];
    this.rainDrops = Array.from({ length: this.district.rain ? 55 : 0 }, () => ({
      x: Math.random() * this.W,
      y: Math.random() * this.H,
      len: 14 + Math.random() * 14,
      spd: 560 + Math.random() * 240,
    }));
    this.scenery = [];
    for (let y = -60; y < this.H + 80; y += 110) {
      this.scenery.push({ y, kind: Math.random() < 0.3 ? 'gantry' : 'lamp' });
    }

    // Touch buttons (>= 48x48 tap targets)
    this._touchButtons = [
      { id: 'left', label: '◀', x: 18, y: 454, w: 58, h: 58, color: '#38bdf8' },
      { id: 'right', label: '▶', x: 86, y: 454, w: 58, h: 58, color: '#38bdf8' },
      { id: 'drift', label: 'DRIFT', x: 48, y: 386, w: 66, h: 52, color: '#f59e0b' },
      { id: 'brake', label: 'BRK', x: 752, y: 454, w: 58, h: 58, color: '#ef4444' },
      { id: 'gas', label: 'GAS', x: 820, y: 454, w: 58, h: 58, color: '#22c55e' },
      { id: 'nitro', label: 'NITRO', x: 886, y: 454, w: 58, h: 58, color: '#06b6d4' },
    ];
    this._bindCanvasPointers();
  }

  _seedInitialTraffic() {
    const openLanes = [0, 1, 2, 3, 4].filter((l) => l !== this.district.closedLane);
    const l1 = openLanes[0];
    const l2 = openLanes[Math.min(2, openLanes.length - 1)];
    const l3 = openLanes[openLanes.length - 1];
    this.traffic.push(
      this._createTrafficVehicle(l1, 70, 'sedan'),
      this._createTrafficVehicle(l2, 165, 'semi'),
      this._createTrafficVehicle(l3, 240, 'sedan')
    );
  }

  _createTrafficVehicle(laneIdx, y, forcedType = null) {
    const d = this.district;
    let type = forcedType;
    if (!type) {
      const r = Math.random();
      if (r < d.ambRate) type = 'ambulance';
      else if (r < d.ambRate + d.semiRate) type = 'semi';
      else if (r < d.ambRate + d.semiRate + d.changerRate) type = 'changer';
      else type = 'sedan';
    }

    const speedsByType = {
      sedan: 145 + Math.random() * (65 + this.lvl * 2.2),
      semi: 115 + Math.random() * (45 + this.lvl * 1.5),
      changer: 155 + Math.random() * (60 + this.lvl * 2.0),
      ambulance: 235 + Math.random() * (45 + this.lvl * 1.8),
    };
    const sedanColors = ['#94a3b8', '#cbd5e1', '#3b82f6', '#10b981', '#e11d48', '#a855f7'];
    const color = type === 'semi'
      ? '#f59e0b'
      : (type === 'ambulance' ? '#f8fafc' : (type === 'changer' ? '#38bdf8' : sedanColors[Math.floor(Math.random() * sedanColors.length)]));

    return {
      type,
      lane: laneIdx,
      x: this.laneX[laneIdx],
      y,
      w: type === 'semi' ? 36 : 32,
      h: type === 'semi' ? 92 : (type === 'ambulance' ? 62 : 52),
      spd: speedsByType[type],
      color,
      passed: false,
      // Lane-changer telegraphing
      signalDir: 0, // -1 left, +1 right
      signalTimer: 0,
      targetLane: laneIdx,
      shiftCooldown: 1.0 + Math.random() * 1.4,
      changing: false,
    };
  }

  _trySpawnTraffic() {
    const d = this.district;
    const validLanes = [0, 1, 2, 3, 4].filter((l) => l !== d.closedLane);

    // Anti-wall & anti-overlap check in top spawn zone (y < 145)
    const occupiedTop = new Set();
    const occupiedSpawn = new Set();
    for (const tr of this.traffic) {
      if (tr.y < 150) occupiedTop.add(tr.lane);
      if (tr.y < 95) occupiedSpawn.add(tr.lane);
    }

    // Must leave at least 1 passable open lane in the top band
    const candidates = validLanes.filter((l) => !occupiedSpawn.has(l));
    if (candidates.length === 0) return;

    const freeTopLanes = validLanes.filter((l) => !occupiedTop.has(l));
    // If only 1 free lane remains in the top band, do not spawn into that last open lane
    const safeCandidates = freeTopLanes.length <= 1
      ? candidates.filter((l) => occupiedTop.has(l))
      : candidates;

    if (safeCandidates.length === 0) return;
    const laneIdx = safeCandidates[Math.floor(Math.random() * safeCandidates.length)];
    const veh = this._createTrafficVehicle(laneIdx, -85);
    this.traffic.push(veh);

    if (veh.type === 'ambulance' && this.sirenCooldown <= 0) {
      this.sirenCooldown = 2.4;
      if (this.sound?.bounce) this.sound.bounce();
      this.fx.floatText(veh.x, 42, 'AMBULANCE!', '#f87171', 14);
    }
  }

  _triggerHit(tr, isNitroRam) {
    if (isNitroRam) {
      this.nitro = Math.max(0, this.nitro - 25);
      tr.y -= 90;
      tr.spd *= 0.6;
      this.fx.burst(tr.x, tr.y, { count: 16, colors: ['#38bdf8', '#facc15', '#ffffff'], speed: 220 });
      this.fx.shake(6, 0.16);
      this.fx.floatText(this.px, this.py - 42, 'NITRO RAM!', '#38bdf8', 15);
      if (this.sound?.hit) this.sound.hit();
      return false;
    }

    const dx = Math.abs(tr.x - this.px);
    const isGlancing = dx > (tr.w * 0.42);
    if (isGlancing && this.hull > 1) {
      this.hull -= 1;
      this.invulnTimer = 0.85;
      this.combo = 1;
      this.comboTimer = 0;
      this.speed = Math.max(150, this.speed * 0.72);
      // Push laterally away from obstacle
      this.vx += (this.px < tr.x ? -1 : 1) * 220;
      this.fx.burst((this.px + tr.x) * 0.5, (this.py + tr.y) * 0.5, { count: 18, colors: ['#f97316', '#facc15', '#fff'], speed: 210 });
      this.fx.shake(7, 0.22);
      this.fx.floatText(this.px, this.py - 40, 'SCRAPE! -1 HULL', '#fb923c', 15);
      if (this.sound?.hit) this.sound.hit();
      return false;
    }

    // Fatal wreck
    this.hull = 0;
    this.fx.burst(this.px, this.py, { count: 28, colors: ['#ef4444', '#facc15', '#ffffff'], speed: 260 });
    this.fx.shake(11, 0.30);
    if (this.sound?.explosion) this.sound.explosion();
    this.failGame();
    return true;
  }

  update(dt) {
    this.time += dt;
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.sirenCooldown > 0) this.sirenCooldown = Math.max(0, this.sirenCooldown - dt);

    if (this.input.consumePress('KeyC')) {
      this.camMode = this.camMode === 'CHASE' ? 'WIDE' : 'CHASE';
      this.fx.floatText(this.px, this.py - 56, `CAM: ${this.camMode}`, '#cbd5e1', 13);
      if (this.sound?.click) this.sound.click();
    }

    // Combine keyboard + portal touchControls + on-canvas touch buttons
    const tc = this.touchControls;
    const ct = this._canvasTouchActive;
    const left = this.input.anyDown(['KeyA', 'ArrowLeft']) || tc.steerLeft || ct.left;
    const right = this.input.anyDown(['KeyD', 'ArrowRight']) || tc.steerRight || ct.right;
    const gas = this.input.anyDown(['KeyW', 'ArrowUp']) || tc.gas || ct.gas;
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']) || tc.brake || ct.brake;
    const drift = this.input.anyDown(['ShiftLeft', 'ShiftRight']) || tc.drift || ct.drift;
    const nitroWant = this.input.isDown('Space') || tc.nitro || ct.nitro;

    const steerInput = (right ? 1 : 0) - (left ? 1 : 0);
    const accelInput = (gas ? 1 : 0) - (brake ? 1 : 0);

    this.isDrifting = drift;
    this.isBraking = brake || drift;

    // Nitrous ignition
    if (nitroWant && (this.nitroActive ? this.nitro > 0 : this.nitro >= 20)) {
      if (!this.nitroActive && this.sound?.launch) this.sound.launch();
      this.nitroActive = true;
      this.nitro = Math.max(0, this.nitro - 28 * dt);
      if (this.nitro <= 0) this.nitroActive = false;
    } else {
      this.nitroActive = false;
    }

    // Longitudinal speed physics
    const maxSpd = this.nitroActive ? this.baseMaxSpeed + 150 : this.baseMaxSpeed;
    const grip = this.district.grip;
    if (this.isDrifting) {
      this.speed = Math.max(this.baseMinSpeed, this.speed - 360 * grip * dt);
    } else if (this.nitroActive) {
      this.speed = Math.min(maxSpd, this.speed + 420 * dt);
    } else if (accelInput > 0) {
      this.speed = Math.min(maxSpd, this.speed + 235 * dt);
    } else if (accelInput < 0) {
      this.speed = Math.max(this.baseMinSpeed, this.speed - 310 * grip * dt);
    } else {
      // Gentle aerodynamic drag toward cruise 275
      this.speed += (275 - this.speed) * 0.45 * dt;
    }

    // Lateral steering physics with body roll & drift weave boost
    const steerAgility = this.isDrifting ? 1.45 : (0.85 + 0.25 * (this.speed / 400));
    const steerAccel = 2500 * steerAgility;
    this.vx += steerInput * steerAccel * dt;
    this.vx *= Math.pow(this.isDrifting ? 0.002 : 0.0008, dt); // smooth exponential damping
    this.vx = Math.max(-440, Math.min(440, this.vx));
    this.px += this.vx * dt;

    // Road bounds + closed construction lane rumble/barrier clamp
    let minX = 210;
    let maxX = 750;
    if (this.district.closedLane === 0) minX = 310;
    if (this.district.closedLane === 4) maxX = 650;
    if (this.px < minX) {
      this.px = minX;
      this.vx = Math.max(0, this.vx * -0.2);
    } else if (this.px > maxX) {
      this.px = maxX;
      this.vx = Math.min(0, this.vx * -0.2);
    }
    this.roll = this.vx * 0.00075;

    // Distance & timer
    this.dist += this.speed * dt * 0.25;
    this.timeLeft = Math.max(0, this.timeLeft - dt);

    // Camera zoom smoothing
    const targetZoom = (this.camMode === 'WIDE' ? 0.90 : 1.0) - (this.nitroActive ? 0.045 : 0) - ((this.speed - 260) / 3000);
    this.camZoom += (targetZoom - this.camZoom) * Math.min(1, dt * 6);

    // Exhaust & skidmark FX
    if (this.nitroActive) {
      this.fx.trail(this.px - 9, this.py + 28, { color: '#38bdf8', size: 5.2, life: 0.20, vy: 180 });
      this.fx.trail(this.px + 9, this.py + 28, { color: '#fb923c', size: 5.2, life: 0.20, vy: 180 });
    } else {
      const tailCol = this.isBraking ? '#ff2d55' : '#f43f5e';
      this.fx.trail(this.px - 9, this.py + 28, { color: tailCol, size: this.isBraking ? 4.2 : 3.2, life: 0.16, vy: 110 });
      this.fx.trail(this.px + 9, this.py + 28, { color: tailCol, size: this.isBraking ? 4.2 : 3.2, life: 0.16, vy: 110 });
    }

    if (this.isDrifting || (Math.abs(this.vx) > 250 && this.district.rain)) {
      if (this.skidmarks.length >= 140) this.skidmarks.shift();
      this.skidmarks.push({ x: this.px, y: this.py + 22, alpha: 0.45 });
      if (this.isDrifting && Math.random() < 0.65) {
        this.fx.trail(this.px - 12, this.py + 22, { color: 'rgba(203,213,225,0.55)', size: 5, life: 0.24, vy: 90 });
        this.fx.trail(this.px + 12, this.py + 22, { color: 'rgba(203,213,225,0.55)', size: 5, life: 0.24, vy: 90 });
      }
    }
    for (let i = this.skidmarks.length - 1; i >= 0; i--) {
      const s = this.skidmarks[i];
      s.y += this.speed * dt;
      s.alpha -= dt * 0.35;
      if (s.y > this.H + 30 || s.alpha <= 0) this.skidmarks.splice(i, 1);
    }

    // Scroll scenery & rain
    for (const sc of this.scenery) {
      sc.y += this.speed * dt;
      if (sc.y > this.H + 80) sc.y -= (this.H + 160);
    }
    for (const r of this.rainDrops) {
      r.y += r.spd * dt;
      r.x -= 95 * dt;
      if (r.y > this.H + 20) { r.y = -20; r.x = Math.random() * (this.W + 120); }
    }

    // Combo decay
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 1;
    }

    // Traffic spawning (scales smoothly across levels 1-30)
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const minGap = Math.max(0.24, 0.72 - this.lvl * 0.016);
      this.spawnTimer = minGap + Math.random() * 0.16;
      this._trySpawnTraffic();
    }

    // Slipstream detection + traffic update + collisions + near-miss
    this.drafting = false;
    for (const tr of this.traffic) {
      // Lane-changer AI with >= 0.8s amber turn signal telegraph
      if (tr.type === 'changer') {
        if (!tr.changing && tr.signalDir === 0) {
          tr.shiftCooldown -= dt;
          if (tr.shiftCooldown <= 0 && tr.y > 40 && tr.y < this.py - 90) {
            const dir = Math.random() < 0.5 ? -1 : 1;
            const nextLane = tr.lane + dir;
            if (nextLane >= 0 && nextLane <= 4 && nextLane !== this.district.closedLane) {
              const blocked = this.traffic.some((o) => o !== tr && o.lane === nextLane && Math.abs(o.y - tr.y) < 110);
              if (!blocked) {
                tr.signalDir = dir;
                tr.signalTimer = 0.85;
                tr.targetLane = nextLane;
              }
            }
            tr.shiftCooldown = 1.6;
          }
        } else if (tr.signalDir !== 0 && !tr.changing) {
          tr.signalTimer -= dt;
          if (tr.signalTimer <= 0) {
            tr.changing = true;
          }
        } else if (tr.changing) {
          const targetX = this.laneX[tr.targetLane];
          const diff = targetX - tr.x;
          const step = Math.sign(diff) * Math.min(Math.abs(diff), 135 * dt);
          tr.x += step;
          if (Math.abs(diff) <= 1.5) {
            tr.x = targetX;
            tr.lane = tr.targetLane;
            tr.changing = false;
            tr.signalDir = 0;
          }
        }
      }

      tr.y += (this.speed - tr.spd) * dt;

      // Slipstream wake check
      const wakeRange = tr.type === 'semi' ? 190 : 155;
      if (Math.abs(tr.x - this.px) < 28 && tr.y < this.py - 20 && tr.y > this.py - wakeRange) {
        this.drafting = true;
      }

      // Collision check
      const dx = Math.abs(tr.x - this.px);
      const dy = Math.abs(tr.y - this.py);
      const hitW = (tr.w * 0.5) + 13;
      const hitH = (tr.h * 0.5) + 21;
      if (dx < hitW && dy < hitH && this.invulnTimer <= 0) {
        if (this._triggerHit(tr, this.nitroActive)) return;
      }

      // Near-miss check (< 14px lateral edge gap)
      if (!tr.passed && tr.y > this.py + 24) {
        tr.passed = true;
        const edgeGap = dx - (tr.w * 0.5 + 15);
        if (edgeGap >= 0 && edgeGap < 18) {
          this.nearMiss++;
          this.combo = Math.min(8, this.combo + 1);
          this.maxCombo = Math.max(this.maxCombo, this.combo);
          this.comboTimer = 3.2;
          const pts = 150 * this.combo;
          this.bonusScore += pts;
          this.nitro = Math.min(100, this.nitro + 18);
          this.fx.ring(this.px, this.py - 10, { color: '#facc15', maxRadius: 58 });
          this.fx.floatText(this.px, this.py - 46, `NEAR MISS x${this.combo}! +${pts}`, '#facc15', 15);
          if (this.sound?.score) this.sound.score();
        }
      }
    }
    this.traffic = this.traffic.filter((t) => t.y > -160 && t.y < this.H + 130);

    // Apply slipstream boost & nitro recharge
    if (this.drafting) {
      this.draftTimeTotal += dt;
      this.nitro = Math.min(100, this.nitro + 28 * dt);
      this.speed = Math.min(this.baseMaxSpeed + 35, this.speed + 45 * dt);
      this.draftTimer += dt;
      if (this.draftTimer >= 0.45) {
        this.draftTimer = 0;
        this.bonusScore += 35;
      }
    }

    // Boss Rival AI update
    if (this.boss) {
      const gap = this.boss.dist - this.dist;
      const targetSpd = 275 + this.lvl * 2.1 + (gap < -40 ? 55 : (gap > 90 ? -40 : 0));
      this.boss.spd += (targetSpd - this.boss.spd) * Math.min(1, dt * 2.5);
      this.boss.dist += this.boss.spd * dt * 0.25;
      this.boss.laneTimer -= dt;
      if (this.boss.laneTimer <= 0) {
        this.boss.laneTimer = 1.4 + Math.random() * 1.2;
        const valid = [0, 1, 2, 3, 4].filter((l) => l !== this.district.closedLane);
        this.boss.targetLane = valid[Math.floor(Math.random() * valid.length)];
      }
      const bx = this.laneX[this.boss.targetLane];
      this.boss.x += (bx - this.boss.x) * Math.min(1, dt * 4);
    }

    this.reportScore(this.dist + this.bonusScore);

    // Fail on timer expiry
    if (this.timeLeft <= 0 && this.dist < this.targetDist) {
      this.fx.floatText(this.W * 0.5, this.H * 0.45, 'TIME EXPIRED!', '#ef4444', 22);
      this.failGame();
      return;
    }

    // Win / Objective check at Finish Line
    if (this.dist >= this.targetDist) {
      if (this.boss && this.boss.dist > this.dist + 5) {
        this.fx.floatText(this.W * 0.5, this.H * 0.45, 'RIVAL FINISHED FIRST!', '#ef4444', 20);
        this.failGame();
        return;
      }
      if (this.objective === 'Near-Miss Rush' && this.nearMiss < this.objectiveTarget) {
        this.fx.floatText(this.W * 0.5, this.H * 0.45, `NEED ${this.objectiveTarget} NEAR MISSES!`, '#ef4444', 18);
        this.failGame();
        return;
      }
      if (this.objective === 'Slipstream Trial' && this.draftTimeTotal < this.objectiveTarget) {
        this.fx.floatText(this.W * 0.5, this.H * 0.45, `NEED ${this.objectiveTarget}s DRAFTING!`, '#ef4444', 18);
        this.failGame();
        return;
      }

      // 1-3 star grading
      let stars = 1;
      const hullRatio = this.hull / this.maxHull;
      const timeRatio = this.timeLeft / this.timeLimit;
      if (hullRatio >= 0.66 && (this.nearMiss >= 4 || timeRatio >= 0.25)) stars = 2;
      if (this.hull === this.maxHull && (this.nearMiss >= 6 + Math.floor(this.lvl / 5) || this.maxCombo >= 4 || timeRatio >= 0.35)) stars = 3;
      this.finishStage(stars);
    }
  }

  _drawVehicle(ctx, x, y, opts) {
    const {
      w = 32, h = 52, col = '#94a3b8', type = 'sedan',
      isHero = false, roll = 0, braking = false, signalDir = 0, nitro = false,
    } = opts;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(roll);

    // Drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.roundRect(-w / 2 - 1, -h / 2 + 4, w + 4, h, 7);
    ctx.fill();

    // Rubber tyres + alloy rims
    ctx.fillStyle = '#090d16';
    const tyreY = [-h * 0.34, h * 0.22];
    for (const ty of tyreY) {
      ctx.fillRect(-w / 2 - 3, ty, 4, 11);
      ctx.fillRect(w / 2 - 1, ty, 4, 11);
    }

    if (type === 'semi') {
      // Articulated trailer + cab
      drawBevelBlock(ctx, -w / 2, -h / 2 + 26, w, h - 26, '#e2e8f0', '#475569', 5, 'rgba(255,255,255,0.35)');
      ctx.fillStyle = col;
      ctx.fillRect(-w / 2 + 5, -h / 2 + 30, 4, h - 34);
      ctx.fillRect(w / 2 - 9, -h / 2 + 30, 4, h - 34);
      // Cab
      drawBevelBlock(ctx, -w / 2 + 2, -h / 2, w - 4, 24, col, '#1e293b', 6, '#fde68a');
      ctx.fillStyle = '#090d16';
      ctx.beginPath(); ctx.roundRect(-w / 2 + 5, -h / 2 + 4, w - 10, 9, 3); ctx.fill();
    } else {
      // Sculpted chassis
      const rimCol = isHero ? '#7dd3fc' : (type === 'boss' ? '#fca5a5' : 'rgba(255,255,255,0.24)');
      drawBevelBlock(ctx, -w / 2, -h / 2, w, h, col, '#0f172a', 8, rimCol);

      // Racing stripes for Hero or Boss
      if (isHero || type === 'boss') {
        ctx.fillStyle = isHero ? 'rgba(224,242,254,0.45)' : 'rgba(250,204,21,0.55)';
        ctx.fillRect(-4, -h / 2 + 2, 3, h - 4);
        ctx.fillRect(2, -h / 2 + 2, 3, h - 4);
      }

      // Cabin glass + specular sheen
      ctx.fillStyle = '#090d16';
      ctx.beginPath(); ctx.roundRect(-w * 0.36, -h * 0.22, w * 0.72, h * 0.42, 4); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath(); ctx.roundRect(-w * 0.30, -h * 0.20, w * 0.24, h * 0.16, 2); ctx.fill();

      // Ambulance red cross + flashing red/blue lightbar
      if (type === 'ambulance') {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-2, 4, 4, 12);
        ctx.fillRect(-6, 8, 12, 4);
        const flash = Math.floor(this.time * 10) % 2 === 0;
        ctx.fillStyle = flash ? '#ef4444' : '#3b82f6';
        ctx.fillRect(-w * 0.35, -h * 0.32, w * 0.35, 5);
        ctx.fillStyle = flash ? '#3b82f6' : '#ef4444';
        ctx.fillRect(0, -h * 0.32, w * 0.35, 5);
      }
    }

    // Headlights / Brake lights
    if (isHero) {
      ctx.fillStyle = nitro ? '#38bdf8' : '#fef08a';
      ctx.fillRect(-w / 2 + 3, -h / 2, 7, 4);
      ctx.fillRect(w / 2 - 10, -h / 2, 7, 4);
      ctx.fillStyle = braking ? '#ff1e42' : '#991b1b';
      ctx.fillRect(-w / 2 + 3, h / 2 - 4, 8, 4);
      ctx.fillRect(w / 2 - 11, h / 2 - 4, 8, 4);
    } else {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-w / 2 + 3, h / 2 - 4, 7, 4);
      ctx.fillRect(w / 2 - 10, h / 2 - 4, 7, 4);
    }

    // Blinking amber turn signal LEDs for lane-changers
    if (signalDir !== 0 && Math.floor(this.time * 8) % 2 === 0) {
      ctx.fillStyle = '#facc15';
      const sx = signalDir < 0 ? -w / 2 - 2 : w / 2 - 3;
      ctx.fillRect(sx, -h / 2 + 4, 5, 7);
      ctx.fillRect(sx, h / 2 - 11, 5, 7);
    }

    ctx.restore();
  }

  _drawEnvironment(ctx, w, h) {
    const d = this.district;
    ctx.fillStyle = d.shoulder;
    ctx.fillRect(0, 0, w, h);

    // Subtle biome sky/ambient glow
    ctx.fillStyle = d.skyTint;
    ctx.fillRect(0, 0, w, h);

    // Tarmac
    drawBevelBlock(ctx, this.roadLeft, -10, this.roadWidth, h + 20, d.road, '#0f172a', 0, d.trim);

    // Rumble strips on outer shoulders
    const rumbleOffset = (this.dist * 10) % 28;
    for (let y = -28 + rumbleOffset; y < h + 28; y += 28) {
      ctx.fillStyle = (Math.floor((y - rumbleOffset) / 28) % 2 === 0) ? d.trim : '#e2e8f0';
      ctx.fillRect(this.roadLeft, y, 6, 14);
      ctx.fillRect(this.roadRight - 6, y, 6, 14);
    }

    // Lane dividers
    const scroll = (this.dist * 10) % 44;
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.36)';
    ctx.lineWidth = 3;
    ctx.setLineDash([22, 22]);
    ctx.lineDashOffset = -scroll;
    for (let x = 300; x <= 660; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;

    // Closed construction lane cones & hatching (Stages 16-20)
    if (d.closedLane >= 0) {
      const cx = this.laneX[d.closedLane];
      ctx.fillStyle = 'rgba(249, 115, 22, 0.14)';
      ctx.fillRect(cx - 56, 0, 112, h);
      const coneOff = (this.dist * 10) % 90;
      for (let y = -90 + coneOff; y < h + 40; y += 90) {
        ctx.fillStyle = '#f97316';
        ctx.beginPath(); ctx.arc(cx, y, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(cx, y, 4, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Skidmarks
    for (const s of this.skidmarks) {
      ctx.fillStyle = `rgba(10, 12, 18, ${Math.max(0, s.alpha)})`;
      ctx.fillRect(s.x - 13, s.y, 4, 14);
      ctx.fillRect(s.x + 9, s.y, 4, 14);
    }

    // Roadside streetlights & overhead gantries
    for (const sc of this.scenery) {
      // Streetlamps on both shoulders
      ctx.fillStyle = '#334155';
      ctx.fillRect(156, sc.y, 26, 4);
      ctx.fillRect(778, sc.y, 26, 4);
      ctx.fillStyle = d.lamp;
      ctx.beginPath(); ctx.arc(178, sc.y + 2, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(782, sc.y + 2, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(253, 230, 138, 0.08)';
      ctx.beginPath(); ctx.arc(185, sc.y + 2, 34, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(775, sc.y + 2, 34, 0, Math.PI * 2); ctx.fill();

      if (sc.kind === 'gantry') {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.fillRect(this.roadLeft - 10, sc.y - 3, this.roadWidth + 20, 6);
      }
    }

    // Physical 5-lane Checkered Finish Line Gantry
    const distRemainingPx = (this.targetDist - this.dist) * 4;
    if (distRemainingPx < h + 80 && distRemainingPx > -100) {
      const fy = this.py - distRemainingPx;
      const sq = 21;
      const cols = Math.ceil(this.roadWidth / sq);
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#0f172a';
          ctx.fillRect(this.roadLeft + c * sq, fy + r * sq, sq, sq);
        }
      }
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fillRect(this.W / 2 - 70, fy - 24, 140, 22);
      ctx.fillStyle = '#facc15';
      ctx.font = '800 12px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FINISH LINE', this.W / 2, fy - 9);
    }
  }

  _drawHudAndTouch(ctx, w, h) {
    // Top glassmorphic HUD
    const kmh = Math.round(this.speed * 0.45);
    const pills = [
      { text: `STG ${this.lvl} • ${this.district.name}`, color: this.district.trim },
      { text: `${Math.round(this.dist)}/${this.targetDist}m`, color: '#38bdf8' },
    ];
    if (this.objective === 'Near-Miss Rush') {
      pills.push({ text: `Near Miss ${this.nearMiss}/${this.objectiveTarget}`, color: '#facc15' });
    } else if (this.objective === 'Slipstream Trial') {
      pills.push({ text: `Draft ${this.draftTimeTotal.toFixed(1)}/${this.objectiveTarget}s`, color: '#22d3ee' });
    } else if (this.boss) {
      const gap = Math.round(this.dist - this.boss.dist);
      pills.push({ text: `Rival ${gap >= 0 ? '+' : ''}${gap}m`, color: gap >= 0 ? '#4ade80' : '#f87171' });
    } else {
      pills.push({ text: `${Math.ceil(this.timeLeft)}s`, color: this.timeLeft < 10 ? '#ef4444' : '#e2e8f0' });
    }

    drawGlassHud(ctx, w, 'Traffic Escape', pills, `Hull: ${'♦'.repeat(this.hull)}${'◇'.repeat(this.maxHull - this.hull)}`);

    // Combo badge
    if (this.combo > 1) {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.beginPath(); ctx.roundRect(w / 2 - 64, 56, 128, 28, 12); ctx.fill();
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.font = '800 13px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`COMBO ${this.combo}x`, w / 2, 74);
      ctx.restore();
    }

    // Bottom telemetry: Speedometer & Nitro bar (positioned cleanly above touch row)
    ctx.save();
    ctx.fillStyle = 'rgba(10, 15, 30, 0.80)';
    ctx.beginPath(); ctx.roundRect(16, 62, 148, 58, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 22px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${kmh} km/h`, 28, 88);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 10px Inter, system-ui, sans-serif';
    ctx.fillText(`NITRO ${Math.round(this.nitro)}%${this.drafting ? ' • DRAFT!' : ''}`, 28, 104);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(28, 109, 124, 5);
    ctx.fillStyle = this.nitroActive ? '#f97316' : '#06b6d4';
    ctx.fillRect(28, 109, 1.24 * this.nitro, 5);
    ctx.restore();

    // On-canvas touch buttons when touch/mobile is active
    if (this._showTouchPad) {
      ctx.save();
      for (const btn of this._touchButtons) {
        const pressed = this._canvasTouchActive[btn.id];
        ctx.fillStyle = pressed ? btn.color : 'rgba(15, 23, 42, 0.72)';
        ctx.beginPath(); ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 12); ctx.fill();
        ctx.strokeStyle = btn.color; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.fillStyle = pressed ? '#0f172a' : '#f8fafc';
        ctx.font = '800 12px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2);
      }
      ctx.restore();
    }
  }

  draw(ctx) {
    const w = this.W;
    const h = this.H;

    ctx.save();
    ctx.translate(w / 2, h * 0.65);
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-w / 2, -h * 0.65);

    this._drawEnvironment(ctx, w, h);

    // Slipstream airflow ribbons
    if (this.drafting) {
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 2;
      const off = (this.time * 280) % 30;
      for (let i = -1; i <= 1; i += 2) {
        ctx.beginPath();
        ctx.moveTo(this.px + i * 16, this.py - 120 + off);
        ctx.lineTo(this.px + i * 12, this.py - 28);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Draw traffic
    for (const tr of this.traffic) {
      this._drawVehicle(ctx, tr.x, tr.y, {
        w: tr.w,
        h: tr.h,
        col: tr.color,
        type: tr.type,
        signalDir: tr.signalDir,
      });
    }

    // Draw Boss Rival when within visible viewport range
    if (this.boss) {
      const dyPx = (this.boss.dist - this.dist) * 4;
      const by = this.py - dyPx;
      if (by > -90 && by < h + 90) {
        this._drawVehicle(ctx, this.boss.x, by, {
          w: 34,
          h: 56,
          col: this.boss.color,
          type: 'boss',
        });
      }
    }

    // Headlight cone
    const beam = ctx.createLinearGradient(this.px, this.py - 26, this.px, this.py - 165);
    beam.addColorStop(0, this.nitroActive ? 'rgba(56, 189, 248, 0.28)' : 'rgba(254, 240, 138, 0.24)');
    beam.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(this.px - 14, this.py - 26);
    ctx.lineTo(this.px - 46, this.py - 165);
    ctx.lineTo(this.px + 46, this.py - 165);
    ctx.lineTo(this.px + 14, this.py - 26);
    ctx.fill();

    // Player car (blink when invulnerable after scrape)
    if (this.invulnTimer <= 0 || Math.floor(this.time * 16) % 2 === 0) {
      this._drawVehicle(ctx, this.px, this.py, {
        w: 34,
        h: 54,
        col: '#0ea5e9',
        type: 'hero',
        isHero: true,
        roll: this.roll,
        braking: this.isBraking,
        nitro: this.nitroActive,
      });
    }

    // Rain overlay in Midnight Rain district
    if (this.district.rain) {
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (const r of this.rainDrops) {
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x - 4, r.y + r.len);
      }
      ctx.stroke();
    }

    ctx.restore();

    this._drawHudAndTouch(ctx, w, h);
  }
}

export default TrafficEscapeGridlock;
