import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import {
  createRoadTexture,
  createSurfaceTexture,
  createWeatherSystem
} from '../shared/v2/three-kit.js';
import {
  createSculptedRacingCar,
  animateVehicleRig
} from '../shared/v2/racing-assets.js';
import { SplineTrack } from '../shared/v2/racing-spline.js';
import { RacingHud } from '../shared/v2/racing-hud.js';
import { RacingAudioEngine } from '../shared/v2/racing-audio.js';

const CAREER_STORAGE_KEY = 'rac009_rally_career_v1';

const BIOMES = [
  {
    id: 'loire',
    name: 'LOIRE VINEYARDS',
    bg: 0xc26d1f,
    fogColor: 0xd97706,
    fogDensity: 0.0042,
    skyColor: 0xfef3c7,
    groundColor: 0x4d6b18,
    sunColor: 0xfde68a,
    sunIntensity: 1.75,
    terrainColor: 0x658a1e,
    foliageColors: [0xea580c, 0xd97706, 0xca8a04],
    weatherType: 'leaves',
    weatherColor: 0xf97316,
    surfaceRatios: { tarmac: 0.42, gravel: 0.36, cobble: 0.22, wet: 0.0 }
  },
  {
    id: 'stone_villages',
    name: 'OLD STONE VILLAGES',
    bg: 0x7c90a8,
    fogColor: 0x94a3b8,
    fogDensity: 0.0045,
    skyColor: 0xe2e8f0,
    groundColor: 0x3f5e24,
    sunColor: 0xfff7ed,
    sunIntensity: 1.6,
    terrainColor: 0x4d722c,
    foliageColors: [0x65a30d, 0xca8a04, 0xb45309],
    weatherType: null,
    weatherColor: 0xffffff,
    surfaceRatios: { tarmac: 0.28, gravel: 0.28, cobble: 0.44, wet: 0.0 }
  },
  {
    id: 'maple_woods',
    name: 'AUTUMN MAPLE WOODS',
    bg: 0x9a3412,
    fogColor: 0xc2410c,
    fogDensity: 0.0052,
    skyColor: 0xffedd5,
    groundColor: 0x422006,
    sunColor: 0xfdba74,
    sunIntensity: 1.65,
    terrainColor: 0x78350f,
    foliageColors: [0xdc2626, 0xea580c, 0xf59e0b],
    weatherType: 'leaves',
    weatherColor: 0xef4444,
    surfaceRatios: { tarmac: 0.26, gravel: 0.48, cobble: 0.16, wet: 0.10 }
  },
  {
    id: 'chalk_cliffs',
    name: 'CHALK COASTAL CLIFFS',
    bg: 0x38bdf8,
    fogColor: 0xbae6fd,
    fogDensity: 0.0038,
    skyColor: 0xf0f9ff,
    groundColor: 0x4d7c0f,
    sunColor: 0xffffff,
    sunIntensity: 1.85,
    terrainColor: 0x5c8a28,
    foliageColors: [0x65a30d, 0x84cc16, 0xd97706],
    weatherType: null,
    weatherColor: 0xffffff,
    surfaceRatios: { tarmac: 0.44, gravel: 0.34, cobble: 0.22, wet: 0.0 }
  },
  {
    id: 'rainy_creek',
    name: 'RAINY COBBLE & MILL CREEK',
    bg: 0x334155,
    fogColor: 0x475569,
    fogDensity: 0.0062,
    skyColor: 0x94a3b8,
    groundColor: 0x1e3a2f,
    sunColor: 0xcbd5e1,
    sunIntensity: 1.25,
    terrainColor: 0x2d4a36,
    foliageColors: [0x3f6212, 0x854d0e, 0x9a3412],
    weatherType: 'rain',
    weatherColor: 0x93c5fd,
    surfaceRatios: { tarmac: 0.22, gravel: 0.24, cobble: 0.26, wet: 0.28 }
  },
  {
    id: 'alpine_twilight',
    name: 'TWILIGHT ALPINE FOOTHILLS',
    bg: 0x1e1b4b,
    fogColor: 0x312e81,
    fogDensity: 0.0055,
    skyColor: 0xf59e0b,
    groundColor: 0x1e293b,
    sunColor: 0xfbbf24,
    sunIntensity: 1.35,
    terrainColor: 0x334155,
    foliageColors: [0x14532d, 0x166534, 0xd97706],
    weatherType: 'snow',
    weatherColor: 0xe2e8f0,
    surfaceRatios: { tarmac: 0.32, gravel: 0.30, cobble: 0.22, wet: 0.16 }
  }
];

const BOSS_ROSTER = {
  5: { name: 'CLAIRE MOREAU', color: 0xe11d48, accent: 0xfef08a, pace: 0.94 },
  10: { name: 'HENRIK LINDQVIST', color: 0x0ea5e9, accent: 0xffffff, pace: 0.97 },
  15: { name: 'MATTEO ROSSI', color: 0xdc2626, accent: 0x22c55e, pace: 1.00 },
  20: { name: 'EWAN MACLEOD', color: 0x16a34a, accent: 0xfacc15, pace: 1.03 },
  25: { name: 'LUKASZ NOWAK', color: 0x9333ea, accent: 0x38bdf8, pace: 1.06 },
  30: { name: 'TOMASZ KOWALSKI', color: 0xf59e0b, accent: 0x111827, pace: 1.09 }
};

const SURFACE_PROPS = {
  TARMAC: { id: 'TARMAC', label: 'VINEYARD TARMAC', grip: 1.00, brakeMult: 1.00, drag: 0.0, bumpAmp: 0.004, dustColor: '#94a3b8' },
  GRAVEL: { id: 'GRAVEL', label: 'LOOSE GRAVEL', grip: 0.78, brakeMult: 0.76, drag: 2.2, bumpAmp: 0.022, dustColor: '#d97706' },
  COBBLE: { id: 'COBBLE', label: 'COBBLESTONE VILLAGE', grip: 0.84, brakeMult: 0.85, drag: 1.0, bumpAmp: 0.042, dustColor: '#cbd5e1' },
  WET: { id: 'WET', label: 'WET COBBLE / FORD', grip: 0.66, brakeMult: 0.62, drag: 4.5, bumpAmp: 0.026, dustColor: '#7dd3fc' }
};

const UPGRADE_DEFS = [
  { key: 'turbo', label: 'TURBO', costBase: 250 },
  { key: 'gravelTires', label: 'TIRES', costBase: 220 },
  { key: 'suspension', label: 'SUSP', costBase: 200 },
  { key: 'chassis', label: 'CHASSIS', costBase: 200 }
];

const CAM_MODES = ['CHASE', 'HOOD', 'COCKPIT'];

function loadCareer() {
  try {
    const raw = localStorage.getItem(CAREER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        credits: Number(parsed.credits) || 0,
        upgrades: {
          turbo: Math.min(5, Number(parsed.upgrades?.turbo) || 0),
          gravelTires: Math.min(5, Number(parsed.upgrades?.gravelTires) || 0),
          suspension: Math.min(5, Number(parsed.upgrades?.suspension) || 0),
          chassis: Math.min(5, Number(parsed.upgrades?.chassis) || 0)
        }
      };
    }
  } catch (_) {}
  return { credits: 0, upgrades: { turbo: 0, gravelTires: 0, suspension: 0, chassis: 0 } };
}

function saveCareer(career) {
  try {
    localStorage.setItem(CAREER_STORAGE_KEY, JSON.stringify(career));
  } catch (_) {}
}

function getStageConfig(level) {
  const lvl = Math.max(1, Math.min(30, Math.round(level || 1)));
  const biomeIdx = Math.min(BIOMES.length - 1, Math.floor((lvl - 1) / 5));
  const biome = BIOMES[biomeIdx];
  const trackLength = 2100 + (lvl - 1) * 185;
  const isBoss = lvl % 5 === 0;
  const nonBossModes = ['SPRINT', 'DRIFT_TRIAL', 'TIME_ATTACK', 'NEAR_MISS', 'SURVIVAL'];
  const mode = isBoss ? 'BOSS_DUEL' : nonBossModes[(lvl - 1) % nonBossModes.length];

  // Generous yet tense time budget + checkpoint extensions so all 30 levels are winnable
  const avgTargetSpeed = 54 + Math.min(18, lvl * 0.55);
  const parTime = Math.round(trackLength / (avgTargetSpeed * 1.08));
  const baseTime = Math.round(trackLength / (avgTargetSpeed * 0.92)) + 16;
  const cpBonus = Math.round(8 + lvl * 0.25);

  return {
    level: lvl,
    biome,
    biomeIdx,
    trackLength,
    mode,
    isBoss,
    boss: isBoss ? BOSS_ROSTER[lvl] : null,
    parTime,
    baseTime,
    cpBonus,
    hairpinCount: Math.min(9, 2 + Math.floor(lvl / 3.4)),
    driftTarget: 500 + lvl * 90,
    nearMissTarget: 3 + Math.floor(lvl / 4),
    rivalCount: isBoss ? 3 : Math.min(5, 3 + Math.floor(lvl / 10)),
    trafficCount: Math.min(18, 5 + Math.floor(lvl * 0.45)),
    crosswind: mode === 'SURVIVAL' || biomeIdx === 3 || biomeIdx === 4 ? (3.2 + lvl * 0.18) : 0
  };
}

function seededRand(seed) {
  let s = (seed * 9301 + 49297) % 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function generateRallySplinePoints(cfg) {
  const { level, trackLength, hairpinCount, biomeIdx } = cfg;
  const rnd = seededRand(level * 137 + 19);
  const numPts = 46 + level * 2;
  const stepDist = trackLength / numPts;
  const points = [];
  const hairpins = [];

  let x = 0;
  let y = 0;
  let z = 0;
  let heading = 0; // 0 = -Z

  // Choose indices for sharp 90-170 deg hairpins spaced cleanly
  const hpIndices = new Set();
  const margin = 5;
  const usable = numPts - margin * 2;
  for (let h = 0; h < hairpinCount; h++) {
    const idx = Math.round(margin + ((h + 0.5) / hairpinCount) * usable + (rnd() - 0.5) * 2);
    if (idx > 3 && idx < numPts - 4) hpIndices.add(idx);
  }

  const curveScale = 0.08 + Math.min(0.16, level * 0.005);
  const elevAmp = biomeIdx === 5 ? 4.2 : (biomeIdx === 3 ? 3.2 : 2.1);

  for (let i = 0; i <= numPts; i++) {
    points.push(new THREE.Vector3(x, y, z));
    const u = i / numPts;

    if (hpIndices.has(i)) {
      const dir = (hairpins.length % 2 === 0 ? 1 : -1) * (rnd() > 0.25 ? 1 : -1);
      const turnAngle = dir * (1.35 + Math.min(0.85, level * 0.025)); // sharp 78-126 deg turn over 2 steps
      heading += turnAngle * 0.55;
      hairpins.push({
        u,
        dir: dir > 0 ? 'RIGHT' : 'LEFT',
        sharpness: Math.abs(turnAngle)
      });
    } else if (hpIndices.has(i - 1)) {
      const prevHp = hairpins[hairpins.length - 1];
      const dir = prevHp.dir === 'RIGHT' ? 1 : -1;
      heading += dir * prevHp.sharpness * 0.45;
    } else if (i > 2 && i < numPts - 3) {
      const sBend = Math.sin(u * Math.PI * (4 + (level % 5))) * curveScale;
      const wander = (rnd() - 0.5) * curveScale * 0.7;
      heading += sBend + wander;
    }

    // Keep heading within a forward-flowing cone (-1.45..1.45 rad) so track never self-intersects
    heading = Math.max(-1.42, Math.min(1.42, heading));

    x += Math.sin(heading) * stepDist;
    z -= Math.cos(heading) * stepDist;

    const targetY = i < 2 || i > numPts - 2
      ? 0
      : (Math.sin(u * Math.PI * 5 + level) * elevAmp + Math.cos(u * Math.PI * 2.5) * elevAmp * 0.5);
    y = y * 0.55 + targetY * 0.45;
  }

  return { points, hairpins };
}

function buildSurfaceZones(cfg, hairpins) {
  const { biome, level } = cfg;
  const r = biome.surfaceRatios;
  const zones = [];
  // Partition 0..1 into 9-12 varied zones driven by biome ratios
  const count = 9 + (level % 4);
  for (let i = 0; i < count; i++) {
    const startU = i / count;
    const endU = (i + 1) / count;
    const midU = (startU + endU) * 0.5;
    // Check if a hairpin falls inside this zone
    const hasHp = hairpins.some((hp) => hp.u >= startU && hp.u <= endU);
    let type = 'TARMAC';
    const roll = ((i * 37 + level * 13) % 100) / 100;
    if (i === 0) {
      type = 'TARMAC';
    } else if (r.wet > 0 && roll < r.wet) {
      type = 'WET';
    } else if (hasHp && r.cobble > 0.15) {
      type = 'COBBLE';
    } else if (roll < r.wet + r.cobble) {
      type = 'COBBLE';
    } else if (roll < r.wet + r.cobble + r.gravel) {
      type = 'GRAVEL';
    } else {
      type = 'TARMAC';
    }
    zones.push({ startU, endU, midU, type });
  }
  return zones;
}

function createSurfaceRoadTexture(type) {
  if (type === 'TARMAC') {
    return createRoadTexture({ asphalt: '#2b303a', edge: '#facc15', dash: '#e2e8f0', lanes: 2, repeatY: 4 });
  }
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 256;
  const ctx = cv.getContext('2d');
  if (ctx) {
    if (type === 'GRAVEL') {
      ctx.fillStyle = '#926239';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1600; i++) {
        const x = (i * 73) % 256;
        const y = (i * 137) % 256;
        ctx.fillStyle = i % 3 === 0 ? '#b47d4e' : (i % 3 === 1 ? '#784e2b' : '#d6a374');
        ctx.fillRect(x, y, 3, 3);
      }
      // Subtle tire ruts
      ctx.fillStyle = 'rgba(72,44,20,0.35)';
      ctx.fillRect(58, 0, 26, 256);
      ctx.fillRect(172, 0, 26, 256);
    } else {
      // COBBLE or WET
      const isWet = type === 'WET';
      ctx.fillStyle = isWet ? '#1e293b' : '#475569';
      ctx.fillRect(0, 0, 256, 256);
      const rows = 16;
      const cols = 12;
      const bh = 256 / rows;
      const bw = 256 / cols;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (bw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const shade = ((r * 17 + c * 31) % 28) - 14;
          const base = isWet ? 52 : 96;
          ctx.fillStyle = isWet
            ? `rgb(${base + shade - 6}, ${base + shade}, ${base + shade + 14})`
            : `rgb(${base + shade + 8}, ${base + shade + 4}, ${base + shade - 2})`;
          ctx.fillRect(c * bw + off + 1.5, r * bh + 1.5, bw - 3, bh - 3);
        }
      }
      if (isWet) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
        ctx.fillRect(24, 0, 208, 256);
      }
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 4);
  tex.anisotropy = 4;
  return tex;
}

function addRallyDetailKit(carGroup, tintHex, accentHex) {
  const rig = carGroup?.userData?.rig;
  const target = rig?.chassisPivot || carGroup;
  if (!target) return;

  const scoopMat = new THREE.MeshStandardMaterial({ color: tintHex, metalness: 0.4, roughness: 0.3 });
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5 });
  const mudMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.7 });
  const podLightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef08a, emissiveIntensity: 2.2 });

  // Roof air scoop
  const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.52), scoopMat);
  scoop.position.set(0, 1.33, -0.05);
  target.add(scoop);

  // Front rally spotlight pod
  const podBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.16), carbonMat);
  podBar.position.set(0, 0.66, 2.02);
  target.add(podBar);
  for (const lx of [-0.32, -0.11, 0.11, 0.32]) {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.08, 10), podLightMat);
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(lx, 0.68, 2.09);
    target.add(lamp);
  }

  // Rear mudflaps
  for (const mx of [-0.82, 0.82]) {
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.04), mudMat);
    flap.position.set(mx, 0.22, -1.86);
    flap.rotation.x = 0.18;
    target.add(flap);
  }
}

export class RallyMastersCountryside extends BaseThreeGame {
  constructor() {
    super();
    this.touchControls = {
      steerLeft: false,
      steerRight: false,
      gas: false,
      brake: false,
      drift: false,
      nitro: false
    };
    this.career = loadCareer();
    this.camModeIdx = 0;
  }

  getControls() {
    return 'W/Up: Gas • S/Down: Brake • A/D: Steer • Space: Handbrake • Shift: Nitro • C: Cam • G: Tune • P: Pause';
  }

  getSceneOptions() {
    const cfg = getStageConfig(this.level);
    return {
      bg: cfg.biome.bg,
      fogColor: cfg.biome.fogColor,
      fogDensity: cfg.biome.fogDensity,
      skyColor: cfg.biome.skyColor,
      groundColor: cfg.biome.groundColor,
      sunColor: cfg.biome.sunColor,
      sunIntensity: cfg.biome.sunIntensity,
      shadowSpan: 44
    };
  }

  setupWorld() {
    const { scene, camera, renderer } = this.ctx3d;
    this.cfg = getStageConfig(this.level);
    this.career = loadCareer();

    // Reset state
    this.trackLength = this.cfg.trackLength;
    this.dist = 0;
    this.lat = 0;
    this.speed = 0;
    this.latVel = 0;
    this.slipAngle = 0;
    this.yawRate = 0;
    this.wheelSpin = 0;
    this.elapsed = 0;
    this.timeLeft = this.cfg.baseTime;
    this.sector = 1;
    this.cp1Awarded = false;
    this.cp2Awarded = false;
    this.hp = 100;
    this.nitro = 100;
    this.driftScore = 0;
    this.totalDriftScore = 0;
    this.driftMult = 1;
    this.nearMisses = 0;
    this.camShake = 0;
    this.paceNoteText = 'READY ON STAGE START';
    this.paceNoteTimer = 3.0;
    this.lastGear = 1;
    this.lastPaceIdx = -1;
    this.bannerMsg = `${this.cfg.biome.name} • ${this.cfg.mode.replace('_', ' ')}`;
    this.bannerTimer = 3.2;

    // 1. Generate 3D Spline + Surface Zones + Pace Notes
    const { points, hairpins } = generateRallySplinePoints(this.cfg);
    const segments = Math.min(460, 220 + this.cfg.level * 8);
    this.spline = new SplineTrack(points, { roadWidth: 14.5, segments });
    this.trackLength = this.spline.totalLength;
    this.surfaceZones = buildSurfaceZones(this.cfg, hairpins);
    this.paceNotes = this._buildPaceNotes(hairpins);

    // 2. Build Multi-Surface Road, Curbs, Arches & Countryside Landmarks
    this._buildTerrainAndRoad(scene, hairpins);

    // 3. Weather System
    this.weather = null;
    if (this.cfg.biome.weatherType) {
      const wType = this.cfg.biome.weatherType === 'leaves' ? 'snow' : this.cfg.biome.weatherType;
      this.weather = createWeatherSystem(scene, { type: wType, count: 220, area: 60 });
      if (this.weather?.points?.material) {
        this.weather.points.material.color.setHex(this.cfg.biome.weatherColor);
      }
    }

    // 4. Player Rally Car Container + Async Sculpted Car
    this.playerContainer = new THREE.Group();
    const fallbackBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.85, 4.1),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.3, metalness: 0.6 })
    );
    fallbackBody.position.y = 0.65;
    this.playerContainer.add(fallbackBody);
    this.playerMesh = fallbackBody;
    scene.add(this.playerContainer);

    createSculptedRacingCar({
      variant: 'gt3',
      tintHex: 0x1d4ed8,
      bodyAccent: 0xfacc15,
      rimColor: 0xf8fafc,
      isHero: true
    }).then((mesh) => {
      if (!this.ctx3d || this.ended) return;
      if (this.playerMesh) this.playerContainer.remove(this.playerMesh);
      addRallyDetailKit(mesh, 0x1d4ed8, 0xfacc15);
      this.playerMesh = mesh;
      this.playerContainer.add(mesh);
    });

    // 5. AI Rally Rivals & Village Traffic/Chicanes
    this.rivals = [];
    this.traffic = [];
    this._spawnRivals(scene);
    this._spawnTraffic(scene);

    // 6. Pooled Tire Skidmarks
    this.skidMarks = [];
    this.skidIdx = 0;
    const skidGeo = new THREE.PlaneGeometry(0.42, 1.35);
    skidGeo.rotateX(-Math.PI / 2);
    const skidMat = new THREE.MeshBasicMaterial({
      color: 0x111827,
      transparent: true,
      opacity: 0.45,
      depthWrite: false
    });
    for (let i = 0; i < 110; i++) {
      const m = new THREE.Mesh(skidGeo, skidMat);
      m.visible = false;
      scene.add(m);
      this.skidMarks.push(m);
    }

    // 7. Audio & RacingHud
    this.racingAudio = new RacingAudioEngine(this.sound, { vehicleClass: 'hypercar' });
    this.racingAudio.start();

    this.racingHud = new RacingHud(this.canvas, {
      onCameraSwitch: () => {
        this.camModeIdx = (this.camModeIdx + 1) % CAM_MODES.length;
      },
      onToggleMute: () => {
        this.racingAudio?.toggleMute();
      },
      onGarage: () => this._tryUpgradeNext(),
      showMinimap: true
    });
    this.racingHud.setMinimapSpline(this.spline.getMinimapPoints(54));

    // Hide base overlay hud text so RacingHud owns the screen cleanly
    if (this.hud) {
      this.hud.update({ topLeft: '', topCenter: '', topRight: '', bottomLeft: '', bottomRight: '', bannerText: '' });
    }

    // Reusable scratch vectors
    this._tmpSample = {
      pos: new THREE.Vector3(),
      tangent: new THREE.Vector3(),
      right: new THREE.Vector3(),
      curvature: 0,
      progress: 0
    };
    this._tmpRivalSample = {
      pos: new THREE.Vector3(),
      tangent: new THREE.Vector3(),
      right: new THREE.Vector3(),
      curvature: 0,
      progress: 0
    };
    this._placePlayerAndCamera(camera, 0);
  }

  _tryUpgradeNext() {
    for (const upg of UPGRADE_DEFS) {
      const lv = this.career.upgrades[upg.key] || 0;
      if (lv >= 5) continue;
      const cost = upg.costBase * (lv + 1);
      if (this.career.credits >= cost) {
        this.career.credits -= cost;
        this.career.upgrades[upg.key] = lv + 1;
        saveCareer(this.career);
        this.bannerMsg = `UPGRADED ${upg.label} TO LV.${lv + 1}`;
        this.bannerTimer = 2.2;
        this.sound?.click?.();
        return;
      }
    }
    this.bannerMsg = `CREDITS: ${this.career.credits} CR (EARN MORE IN STAGES)`;
    this.bannerTimer = 2.0;
  }

  _getSurfaceAt(progress) {
    const u = Math.max(0, Math.min(1, progress));
    for (const z of this.surfaceZones) {
      if (u >= z.startU && u <= z.endU) return SURFACE_PROPS[z.type];
    }
    return SURFACE_PROPS.TARMAC;
  }

  _buildPaceNotes(hairpins) {
    const notes = [];
    for (const hp of hairpins) {
      const surf = this._getSurfaceAt(hp.u);
      notes.push({
        dist: hp.u * this.trackLength,
        text: `HAIRPIN ${hp.dir} • ${surf.id}`
      });
    }
    for (const z of this.surfaceZones) {
      if (z.type === 'WET') {
        notes.push({ dist: z.startU * this.trackLength, text: 'CREEK FORD • WET SLIP' });
      } else if (z.type === 'GRAVEL' && z.startU > 0.1) {
        notes.push({ dist: z.startU * this.trackLength, text: 'LOOSE GRAVEL AHEAD' });
      }
    }
    notes.push({ dist: this.trackLength * 0.96, text: 'FINISH ARCH SPRINT' });
    notes.sort((a, b) => a.dist - b.dist);
    return notes;
  }

  _buildTerrainAndRoad(scene, hairpins) {
    const { biome } = this.cfg;
    const turfTex = createSurfaceTexture('turf', 40, 40);
    const groundGeo = new THREE.PlaneGeometry(2400, this.trackLength + 1600);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      map: turfTex,
      color: biome.terrainColor,
      roughness: 0.94
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    const midPt = this.spline.sampleAt(this.trackLength * 0.5).pos;
    ground.position.set(midPt.x, -4.8, midPt.z);
    ground.receiveShadow = true;
    scene.add(ground);

    // Multi-surface spline road segments
    const texByType = {
      TARMAC: createSurfaceRoadTexture('TARMAC'),
      GRAVEL: createSurfaceRoadTexture('GRAVEL'),
      COBBLE: createSurfaceRoadTexture('COBBLE'),
      WET: createSurfaceRoadTexture('WET')
    };
    const matByType = {
      TARMAC: new THREE.MeshStandardMaterial({ map: texByType.TARMAC, roughness: 0.72 }),
      GRAVEL: new THREE.MeshStandardMaterial({ map: texByType.GRAVEL, roughness: 0.92 }),
      COBBLE: new THREE.MeshStandardMaterial({ map: texByType.COBBLE, roughness: 0.82 }),
      WET: new THREE.MeshStandardMaterial({ map: texByType.WET, roughness: 0.22, metalness: 0.25 })
    };

    const samples = this.spline.samples;
    const N = this.spline.segments;
    const hw = this.spline.roadWidth * 0.5;

    // Group contiguous segments by surface type
    const buckets = { TARMAC: [], GRAVEL: [], COBBLE: [], WET: [] };
    for (let i = 0; i < N; i++) {
      const s0 = samples[i];
      const s1 = samples[i + 1];
      const surf = this._getSurfaceAt((s0.u + s1.u) * 0.5);
      buckets[surf.id].push({ i, s0, s1 });
    }

    for (const [type, segs] of Object.entries(buckets)) {
      if (segs.length === 0) continue;
      const positions = [];
      const normals = [];
      const uvs = [];
      const indices = [];
      let vIdx = 0;
      for (const { i, s0, s1 } of segs) {
        const l0 = s0.pos.clone().addScaledVector(s0.right, -hw);
        const r0 = s0.pos.clone().addScaledVector(s0.right, hw);
        const l1 = s1.pos.clone().addScaledVector(s1.right, -hw);
        const r1 = s1.pos.clone().addScaledVector(s1.right, hw);

        positions.push(l0.x, l0.y + 0.02, l0.z, r0.x, r0.y + 0.02, r0.z, l1.x, l1.y + 0.02, l1.z, r1.x, r1.y + 0.02, r1.z);
        for (let k = 0; k < 4; k++) normals.push(0, 1, 0);
        const v0 = i * 0.5;
        const v1 = (i + 1) * 0.5;
        uvs.push(0, v0, 1, v0, 0, v1, 1, v1);
        indices.push(vIdx, vIdx + 1, vIdx + 2, vIdx + 1, vIdx + 3, vIdx + 2);
        vIdx += 4;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      const mesh = new THREE.Mesh(geo, matByType[type]);
      mesh.receiveShadow = true;
      scene.add(mesh);
    }

    // Road shoulder verge strip
    const shoulderPos = [];
    const shoulderIdx = [];
    for (let i = 0; i <= N; i++) {
      const s = samples[i];
      const sw = hw + 3.8;
      const l = s.pos.clone().addScaledVector(s.right, -sw);
      const r = s.pos.clone().addScaledVector(s.right, sw);
      shoulderPos.push(l.x, l.y - 0.08, l.z, r.x, r.y - 0.08, r.z);
      if (i < N) {
        const b = i * 2;
        shoulderIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const shGeo = new THREE.BufferGeometry();
    shGeo.setAttribute('position', new THREE.Float32BufferAttribute(shoulderPos, 3));
    shGeo.setIndex(shoulderIdx);
    shGeo.computeVertexNormals();
    const shMesh = new THREE.Mesh(shGeo, new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.95 }));
    shMesh.receiveShadow = true;
    scene.add(shMesh);

    // Start, Sector 1/2 Checkpoints, and Finish Gantry
    this._buildArch(scene, 0.015, 'START STAGE', 0x16a34a);
    this._buildArch(scene, 0.34, 'SECTOR 1 +TIME', 0x0284c7);
    this._buildArch(scene, 0.67, 'SECTOR 2 +TIME', 0xd97706);
    this._buildArch(scene, 0.992, 'FINISH', 0xdc2626);

    // Hairpin Chevron Signs
    const chevMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x713f12, emissiveIntensity: 0.35 });
    const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });
    for (const hp of hairpins) {
      const s = this.spline.sampleAt(hp.u * this.trackLength);
      const side = hp.dir === 'RIGHT' ? -1 : 1;
      for (const off of [-0.008, 0, 0.008]) {
        const sp = this.spline.sampleAt(Math.max(0, Math.min(1, hp.u + off)) * this.trackLength);
        const pos = sp.pos.clone().addScaledVector(sp.right, side * (hw + 1.8));
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.2, 6), postMat);
        post.position.set(pos.x, pos.y + 1.1, pos.z);
        const sign = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 0.12), chevMat);
        sign.position.set(pos.x, pos.y + 2.1, pos.z);
        sign.lookAt(s.pos.x, s.pos.y + 2.1, s.pos.z);
        scene.add(post, sign);
      }
    }

    // Countryside Landmarks: Cottages, Church Towers, Vineyard Trellises, Trees, Hay Bales
    this._buildRoadsideScenery(scene);
  }

  _buildArch(scene, u, _label, accentColor) {
    const s = this.spline.sampleAt(u * this.trackLength);
    const hw = this.spline.roadWidth * 0.5 + 1.2;
    const g = new THREE.Group();
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
    const bannerMat = new THREE.MeshStandardMaterial({ color: accentColor, emissive: accentColor, emissiveIntensity: 0.35 });

    const leftP = new THREE.Mesh(new THREE.BoxGeometry(0.9, 6.4, 0.9), pillarMat);
    leftP.position.set(-hw, 3.2, 0);
    const rightP = new THREE.Mesh(new THREE.BoxGeometry(0.9, 6.4, 0.9), pillarMat);
    rightP.position.set(hw, 3.2, 0);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 1.2, 1.35, 0.7), bannerMat);
    topBar.position.set(0, 6.0, 0);
    g.add(leftP, rightP, topBar);

    g.position.copy(s.pos);
    g.lookAt(s.pos.clone().add(s.tangent));
    scene.add(g);
  }

  _buildRoadsideScenery(scene) {
    const { biome, level } = this.cfg;
    const rnd = seededRand(level * 91 + 7);
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.88 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.75 });
    const winMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.8 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
    const hayMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.92 });
    const foliageMats = biome.foliageColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }));

    const step = 38;
    for (let d = 30; d < this.trackLength - 30; d += step) {
      const s = this.spline.sampleAt(d);
      for (const side of [-1, 1]) {
        const distOut = this.spline.roadWidth * 0.5 + 4.8 + rnd() * 7.5;
        const pos = s.pos.clone().addScaledVector(s.right, side * distOut);
        const roll = rnd();

        if (roll < 0.22) {
          // Stone Cottage with pitched roof & glowing windows
          const house = new THREE.Group();
          const body = new THREE.Mesh(new THREE.BoxGeometry(6.2, 4.4, 7.2), stoneMat);
          body.position.y = 2.2;
          const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.8, 4), roofMat);
          roof.position.y = 5.8;
          roof.rotation.y = Math.PI / 4;
          const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.2), winMat);
          win.position.set(0, 2.4, 3.65);
          house.add(body, roof, win);
          house.position.copy(pos);
          house.lookAt(s.pos);
          scene.add(house);
        } else if (roll < 0.28) {
          // Village Church Bell Tower
          const tower = new THREE.Group();
          const base = new THREE.Mesh(new THREE.BoxGeometry(4.6, 9.5, 4.6), stoneMat);
          base.position.y = 4.75;
          const spire = new THREE.Mesh(new THREE.ConeGeometry(3.4, 4.5, 4), roofMat);
          spire.position.y = 11.75;
          spire.rotation.y = Math.PI / 4;
          tower.add(base, spire);
          tower.position.copy(pos);
          scene.add(tower);
        } else if (roll < 0.44) {
          // Hay Bales or Vineyard Trellis
          const bale = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.5, 10), hayMat);
          bale.rotation.z = Math.PI / 2;
          bale.position.set(pos.x, pos.y + 0.95, pos.z);
          scene.add(bale);
        } else {
          // Multi-part Tree (trunk + 2-tier foliage)
          const tree = new THREE.Group();
          const fMat = foliageMats[Math.floor(rnd() * foliageMats.length)];
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 2.6, 6), trunkMat);
          trunk.position.y = 1.3;
          const crown1 = new THREE.Mesh(new THREE.SphereGeometry(2.1, 7, 6), fMat);
          crown1.position.y = 3.4;
          const crown2 = new THREE.Mesh(new THREE.SphereGeometry(1.5, 7, 5), fMat);
          crown2.position.set(0.5, 4.6, 0.2);
          tree.add(trunk, crown1, crown2);
          tree.position.copy(pos);
          const sc = 0.85 + rnd() * 0.55;
          tree.scale.set(sc, sc, sc);
          scene.add(tree);
        }
      }
    }
  }

  _spawnRivals(scene) {
    const colors = [0xe11d48, 0x16a34a, 0x9333ea, 0x0ea5e9, 0xf97316];
    for (let i = 0; i < this.cfg.rivalCount; i++) {
      const isBossCar = this.cfg.isBoss && i === 0;
      const color = isBossCar ? this.cfg.boss.color : colors[i % colors.length];
      const accent = isBossCar ? this.cfg.boss.accent : 0xffffff;
      const container = new THREE.Group();
      const placeholder = new THREE.Mesh(
        new THREE.BoxGeometry(1.85, 0.8, 4.0),
        new THREE.MeshStandardMaterial({ color, roughness: 0.4 })
      );
      placeholder.position.y = 0.6;
      container.add(placeholder);
      scene.add(container);

      const rival = {
        id: i,
        isBoss: isBossCar,
        name: isBossCar ? this.cfg.boss.name : `RIVAL ${i + 1}`,
        container,
        mesh: placeholder,
        dist: 16 + i * 18,
        lat: (i % 2 === 0 ? -1 : 1) * 2.6,
        targetLat: (i % 2 === 0 ? -1 : 1) * 2.6,
        speed: 44,
        basePace: isBossCar ? this.cfg.boss.pace : (0.82 + this.cfg.level * 0.008 + i * 0.025)
      };
      this.rivals.push(rival);

      createSculptedRacingCar({
        variant: 'gt3',
        tintHex: color,
        bodyAccent: accent,
        rimColor: 0xe2e8f0,
        isHero: false
      }).then((mesh) => {
        if (!this.ctx3d || this.ended) return;
        container.remove(placeholder);
        addRallyDetailKit(mesh, color, accent);
        rival.mesh = mesh;
        container.add(mesh);
      });
    }
  }

  _spawnTraffic(scene) {
    const rnd = seededRand(this.cfg.level * 313 + 5);
    const tractorMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65 });
    const vanMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
    const hayMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.9 });

    for (let i = 0; i < this.cfg.trafficCount; i++) {
      const dist = 140 + (i / this.cfg.trafficCount) * (this.trackLength - 260);
      const lat = (rnd() > 0.5 ? 1 : -1) * (1.8 + rnd() * 3.1);
      const isStatic = i % 3 === 0;
      const g = new THREE.Group();
      if (isStatic) {
        const bale = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 1.8, 10), hayMat);
        bale.rotation.z = Math.PI / 2;
        bale.position.y = 1.05;
        g.add(bale);
      } else {
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(1.9, 1.65, 3.6),
          i % 2 === 0 ? tractorMat : vanMat
        );
        body.position.y = 1.05;
        g.add(body);
      }
      scene.add(g);
      this.traffic.push({
        container: g,
        dist,
        lat,
        speed: isStatic ? 0 : (14 + rnd() * 10),
        nearMissed: false,
        hitCooldown: 0
      });
    }
  }

  update(dt) {
    this.elapsed += dt;
    if (this.bannerTimer > 0) this.bannerTimer = Math.max(0, this.bannerTimer - dt);
    if (this.paceNoteTimer > 0) this.paceNoteTimer = Math.max(0, this.paceNoteTimer - dt);

    if (this.input.consumePress('KeyC')) {
      this.camModeIdx = (this.camModeIdx + 1) % CAM_MODES.length;
    }
    if (this.input.consumePress('KeyG')) {
      this._tryUpgradeNext();
    }

    // Merge keyboard + RacingHud touch + portal touchControls
    const rt = this.racingHud?.touch || {};
    const pt = this.touchControls || {};
    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']) || rt.up || pt.gas;
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']) || rt.down || pt.brake;
    const handbrake = this.input.anyDown(['Space']) || rt.drift || pt.drift;
    const boostInput = this.input.anyDown(['ShiftLeft', 'ShiftRight']) || rt.nitro || pt.nitro;
    const steerLeft = this.input.anyDown(['KeyA', 'ArrowLeft']) || rt.left || pt.steerLeft;
    const steerRight = this.input.anyDown(['KeyD', 'ArrowRight']) || rt.right || pt.steerRight;
    const steer = (steerRight ? 1 : 0) - (steerLeft ? 1 : 0);

    const progress = Math.min(1, this.dist / this.trackLength);
    const surf = this._getSurfaceAt(progress);
    this.sector = Math.min(3, Math.floor(progress * 3) + 1);

    // Upgrades
    const u = this.career.upgrades;
    const topSpeed = 78 + u.turbo * 3.5;
    const gripBonus = 1 + u.gravelTires * 0.045;
    const suspBonus = 1 - u.suspension * 0.1;
    const hullArmor = 1 - u.chassis * 0.08;

    const boosting = Boolean(boostInput && this.nitro > 4 && this.speed > 12);
    if (boosting) {
      this.nitro = Math.max(0, this.nitro - 26 * dt);
    } else {
      this.nitro = Math.min(100, this.nitro + 3.5 * dt);
    }

    const effectiveMax = boosting ? topSpeed * 1.24 : topSpeed;

    // Longitudinal physics (handbrake never accelerates from rest!)
    if (handbrake) {
      if (this.speed > 4) {
        this.speed = Math.max(0, this.speed - 28 * surf.brakeMult * dt);
      } else {
        this.speed = Math.max(0, this.speed - 14 * dt);
      }
    } else if (throttle) {
      const accel = (boosting ? 56 : 36) * (0.78 + surf.grip * 0.22);
      this.speed = Math.min(effectiveMax, this.speed + accel * dt);
    } else if (brake) {
      this.speed = Math.max(-14, this.speed - 56 * surf.brakeMult * dt);
    } else {
      this.speed = Math.max(0, this.speed - (11 + surf.drag) * dt);
    }

    // Check sector checkpoint time bonuses
    if (!this.cp1Awarded && progress >= 0.34) {
      this.cp1Awarded = true;
      this.timeLeft += this.cfg.cpBonus;
      this.bannerMsg = `SECTOR 1 CLEAR +${this.cfg.cpBonus}s`;
      this.bannerTimer = 2.0;
    }
    if (!this.cp2Awarded && progress >= 0.67) {
      this.cp2Awarded = true;
      this.timeLeft += this.cfg.cpBonus;
      this.bannerMsg = `SECTOR 2 CLEAR +${this.cfg.cpBonus}s`;
      this.bannerTimer = 2.0;
    }

    // Spline sample & lateral slip-angle physics
    this.spline.sampleAt(this.dist, this._tmpSample);
    const effGrip = Math.min(1.05, surf.grip * gripBonus);
    const speedNorm = Math.min(1, Math.abs(this.speed) / 60);
    const targetLatVel = steer * (handbrake ? 23 : 16.5) * effGrip * (0.35 + 0.65 * speedNorm);
    const latResponse = handbrake ? 5.2 : 9.5 * effGrip;
    this.latVel += (targetLatVel - this.latVel) * Math.min(1, latResponse * dt);

    // Corner centrifugal push + survival crosswind
    const curvePush = this._tmpSample.curvature * (this.speed * this.speed) * 0.0028 * (1.25 - effGrip);
    const windPush = this.cfg.crosswind ? Math.sin(this.elapsed * 0.9) * this.cfg.crosswind * 0.45 : 0;
    this.lat += (this.latVel + curvePush + windPush) * dt;

    // Off-road shoulder penalty & wall bounce
    const halfRoad = this.spline.roadWidth * 0.5;
    if (Math.abs(this.lat) > halfRoad - 0.8) {
      this.speed = Math.max(10, this.speed - 22 * dt);
      if (Math.abs(this.lat) > halfRoad + 1.4) {
        this.lat = Math.sign(this.lat) * (halfRoad + 1.4);
        this.latVel *= -0.35;
        this.hp = Math.max(0, this.hp - 8 * hullArmor);
        this.camShake = Math.max(this.camShake, 0.35);
        this.racingAudio?.triggerCrash?.();
      }
    }

    // Slip angle & Drift scoring
    const targetSlip = handbrake && this.speed > 14
      ? -steer * 0.44
      : -steer * 0.11 * (1.2 - effGrip);
    this.slipAngle += (targetSlip - this.slipAngle) * Math.min(1, 8 * dt);

    const isDrifting = (handbrake || Math.abs(this.slipAngle) > 0.16) && this.speed > 16;
    if (isDrifting) {
      const pts = (28 + this.speed * 0.6) * dt * this.driftMult;
      this.driftScore += pts;
      this.totalDriftScore += pts;
      this.driftMult = Math.min(4.0, this.driftMult + 0.35 * dt);
      this.nitro = Math.min(100, this.nitro + 12 * dt);
      this._spawnSkidAndDust(surf);
    } else {
      if (this.driftScore > 5) {
        this.driftScore = 0;
        this.driftMult = 1;
      }
      if ((surf.id === 'GRAVEL' || surf.id === 'WET') && this.speed > 24 && Math.random() < 0.35) {
        this.fx3d?.spawn(
          this.playerContainer.position.x,
          this.playerContainer.position.y + 0.25,
          this.playerContainer.position.z,
          { count: 2, color: surf.dustColor, speed: 4.5, gravity: 4 }
        );
      }
    }

    this.dist += this.speed * dt;
    this.wheelSpin += (this.speed * dt) / 0.34;
    this.camShake = Math.max(0, this.camShake - dt * 1.4);

    // Co-driver Henri Laurent pace notes
    for (let i = this.lastPaceIdx + 1; i < this.paceNotes.length; i++) {
      if (this.dist >= this.paceNotes[i].dist - 105) {
        this.lastPaceIdx = i;
        this.paceNoteText = this.paceNotes[i].text;
        this.paceNoteTimer = 3.2;
      } else {
        break;
      }
    }

    // Update Rivals & Traffic
    this._updateRivals(dt);
    this._updateTraffic(dt, hullArmor);

    // Place Player & Camera
    const bumpY = Math.sin(this.elapsed * 42) * surf.bumpAmp * speedNorm * suspBonus;
    this._placePlayerAndCamera(this.ctx3d.camera, bumpY, boosting, dt);

    // Update Rig Animation
    const speedKmh = Math.round(Math.abs(this.speed) * 3.1);
    const gearNum = Math.min(6, Math.max(1, Math.floor(speedKmh / 42) + 1));
    if (gearNum !== this.lastGear) {
      this.lastGear = gearNum;
      this.racingAudio?.triggerGearPop?.();
    }
    const rpmRatio = Math.min(0.98, 0.22 + ((speedKmh % 42) / 42) * 0.72 + (boosting ? 0.15 : 0));

    animateVehicleRig(this.playerMesh, {
      wheelSpin: this.wheelSpin,
      steer,
      braking: brake || handbrake,
      boosting,
      roll: -steer * 0.055 * speedNorm,
      pitch: throttle ? -0.025 : (brake ? 0.045 : 0),
      bounceY: bumpY,
      showCockpit: CAM_MODES[this.camModeIdx] === 'COCKPIT',
      speedKmh,
      gear: String(gearNum),
      rpmRatio,
      nitro: this.nitro
    });

    // Weather & Sun follow
    if (this.weather) {
      this.weather.points.position.copy(this.playerContainer.position);
      this.weather.update(dt, this.elapsed);
    }
    if (this.ctx3d.sun) {
      const pPos = this.playerContainer.position;
      this.ctx3d.sun.position.set(pPos.x + 28, pPos.y + 48, pPos.z + 20);
      this.ctx3d.sun.target.position.copy(pPos);
      this.ctx3d.sun.target.updateMatrixWorld();
    }

    // Audio update
    this.racingAudio?.update({
      speedRatio: Math.min(1, Math.abs(this.speed) / topSpeed),
      rpmRatio,
      braking: brake,
      drifting: isDrifting,
      boosting,
      rain: this.cfg.biome.weatherType === 'rain'
    });

    // Countdown & Score
    this.timeLeft -= dt;
    this.reportScore(this.dist * 0.55 + this.totalDriftScore * 0.4 + this.nearMisses * 65);

    // Win / Fail checks
    if (this.hp <= 0) {
      this.failGame();
      return;
    }
    if (this.timeLeft <= 0) {
      this.failGame();
      return;
    }
    if (this.dist >= this.trackLength) {
      this._evaluateFinish();
    }
  }

  _spawnSkidAndDust(surf) {
    const p = this.playerContainer.position;
    const right = this._tmpSample.right;
    for (const side of [-0.72, 0.72]) {
      const m = this.skidMarks[this.skidIdx % this.skidMarks.length];
      this.skidIdx++;
      m.position.set(p.x + right.x * side, p.y + 0.045, p.z + right.z * side);
      m.rotation.y = this.playerContainer.rotation.y;
      m.visible = true;
    }
    if (Math.random() < 0.65) {
      this.fx3d?.spawn(p.x, p.y + 0.25, p.z, { count: 2, color: surf.dustColor, speed: 5.2, gravity: 4 });
    }
  }

  _updateRivals(dt) {
    for (const r of this.rivals) {
      this.spline.sampleAt(r.dist, this._tmpRivalSample);
      const curv = Math.abs(this._tmpRivalSample.curvature);
      const targetSpd = (58 * r.basePace) * Math.max(0.58, 1 - curv * 0.16);
      // Gentle rubber-banding
      const gap = this.dist - r.dist;
      const rb = Math.max(-6, Math.min(8, gap * 0.04));
      r.speed += (targetSpd + rb - r.speed) * Math.min(1, 2.5 * dt);
      r.dist = Math.min(this.trackLength + 20, r.dist + r.speed * dt);
      r.lat += (r.targetLat - r.lat) * dt * 1.5;

      const s = this.spline.sampleAt(r.dist, this._tmpRivalSample);
      r.container.position.copy(s.pos).addScaledVector(s.right, r.lat);
      r.container.lookAt(s.pos.clone().add(s.tangent).addScaledVector(s.right, r.lat));
    }
  }

  _updateTraffic(dt, hullArmor) {
    const pPos = this.playerContainer.position;
    for (const t of this.traffic) {
      if (t.hitCooldown > 0) t.hitCooldown -= dt;
      if (t.speed > 0) {
        t.dist = (t.dist + t.speed * dt) % (this.trackLength - 60);
      }
      const s = this.spline.sampleAt(t.dist, this._tmpRivalSample);
      t.container.position.copy(s.pos).addScaledVector(s.right, t.lat);
      t.container.lookAt(s.pos.clone().add(s.tangent).addScaledVector(s.right, t.lat));

      const dx = t.container.position.x - pPos.x;
      const dz = t.container.position.z - pPos.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < 6.2 && t.hitCooldown <= 0) {
        t.hitCooldown = 1.2;
        this.speed *= 0.52;
        this.hp = Math.max(0, this.hp - 18 * hullArmor);
        this.camShake = 0.55;
        this.racingAudio?.triggerCrash?.();
        this.fx3d?.spawn(pPos.x, pPos.y + 0.8, pPos.z, { count: 10, color: '#f97316', speed: 8, gravity: 9 });
      } else if (!t.nearMissed && dSq < 22 && this.speed > 32 && Math.abs(this.dist - t.dist) < 5) {
        t.nearMissed = true;
        this.nearMisses++;
        this.nitro = Math.min(100, this.nitro + 18);
        this.bannerMsg = `NEAR MISS! +18 NITRO`;
        this.bannerTimer = 1.2;
      }
    }
  }

  _placePlayerAndCamera(camera, bumpY, boosting = false, dt = 0.016) {
    const s = this.spline.sampleAt(this.dist, this._tmpSample);
    const pos = s.pos.clone().addScaledVector(s.right, this.lat);
    this.playerContainer.position.set(pos.x, pos.y, pos.z);

    const lookTarget = pos.clone().add(s.tangent);
    this.playerContainer.lookAt(lookTarget);
    this.playerContainer.rotateY(this.slipAngle);

    const mode = CAM_MODES[this.camModeIdx];
    const shakeX = (Math.random() - 0.5) * this.camShake * 0.45;
    const shakeY = (Math.random() - 0.5) * this.camShake * 0.35;

    if (mode === 'COCKPIT') {
      const camPos = pos.clone().addScaledVector(s.tangent, 0.22);
      camPos.y += 1.18 + bumpY * 0.5 + shakeY;
      camera.position.copy(camPos);
      const look = pos.clone().addScaledVector(s.tangent, 28);
      look.y += 1.05;
      camera.lookAt(look);
    } else if (mode === 'HOOD') {
      const camPos = pos.clone().addScaledVector(s.tangent, 1.45);
      camPos.y += 1.05 + bumpY + shakeY;
      camera.position.copy(camPos);
      const look = pos.clone().addScaledVector(s.tangent, 32);
      look.y += 0.9;
      camera.lookAt(look);
    } else {
      const camPos = pos.clone().addScaledVector(s.tangent, -8.4);
      camPos.y += 3.6 + shakeY;
      camPos.x += shakeX;
      camera.position.lerp(camPos, Math.min(1, 14 * dt + 0.15));
      const look = pos.clone().addScaledVector(s.tangent, 16);
      look.y += 1.25;
      camera.lookAt(look);
    }

    const targetFov = boosting ? 76 : (62 + Math.min(10, this.speed * 0.12));
    camera.fov += (targetFov - camera.fov) * Math.min(1, 7 * dt);
    camera.updateProjectionMatrix();
  }

  _evaluateFinish() {
    const rank = 1 + this.rivals.filter((r) => r.dist > this.dist).length;
    if (this.cfg.isBoss && rank > 1) {
      this.failGame();
      return;
    }
    if (this.cfg.mode === 'DRIFT_TRIAL' && this.totalDriftScore < this.cfg.driftTarget * 0.65) {
      this.failGame();
      return;
    }
    if (this.cfg.mode === 'NEAR_MISS' && this.nearMisses < Math.max(1, this.cfg.nearMissTarget - 1)) {
      this.failGame();
      return;
    }

    let stars = 1;
    if (rank <= 2 && this.timeLeft > 8) stars = 2;
    if (rank === 1 && this.timeLeft > 14 && this.elapsed <= this.cfg.parTime + 12) stars = 3;
    if (this.cfg.mode === 'DRIFT_TRIAL' && this.totalDriftScore >= this.cfg.driftTarget) stars = Math.max(stars, 3);

    // Award career credits
    const reward = 120 + this.level * 22 + stars * 60;
    this.career.credits += reward;
    saveCareer(this.career);

    this.finishStage(stars);
  }

  renderHud() {
    if (!this.racingHud) return;
    const progress = Math.min(1, this.dist / this.trackLength);
    const surf = this._getSurfaceAt(progress);
    const rank = 1 + this.rivals.filter((r) => r.dist > this.dist).length;
    const totalRacers = 1 + this.rivals.length;
    const speedKmh = Math.round(Math.abs(this.speed) * 3.1);
    const gear = String(Math.min(6, Math.max(1, Math.floor(speedKmh / 42) + 1)));
    const rpmRatio = Math.min(0.98, 0.22 + ((speedKmh % 42) / 42) * 0.72);

    const splitDelta = this.elapsed - this.cfg.parTime * progress;
    const deltaStr = `${splitDelta >= 0 ? '+' : ''}${splitDelta.toFixed(1)}s`;

    let objText = `PACE: ${deltaStr} • ${Math.round(progress * 100)}%`;
    if (this.cfg.mode === 'DRIFT_TRIAL') {
      objText = `DRIFT: ${Math.round(this.totalDriftScore)} / ${this.cfg.driftTarget}`;
    } else if (this.cfg.mode === 'NEAR_MISS') {
      objText = `NEAR MISS: ${this.nearMisses} / ${this.cfg.nearMissTarget}`;
    } else if (this.cfg.isBoss) {
      objText = `DUEL VS ${this.cfg.boss.name} • ${deltaStr}`;
    }

    const banner = this.paused
      ? 'PAUSED — PRESS P TO RESUME'
      : (this.bannerTimer > 0 ? this.bannerMsg : (this.paceNoteTimer > 0 ? `HENRI: ${this.paceNoteText}` : ''));

    this.racingHud.update({
      zone: `SEC ${this.sector}/3 • ${surf.label}`,
      stageLabel: `STAGE ${this.level}/30 • ${this.cfg.biome.name}`,
      posText: `${rank}${rank === 1 ? 'st' : (rank === 2 ? 'nd' : (rank === 3 ? 'rd' : 'th'))} / ${totalRacers}`,
      gapText: `SPLIT ${deltaStr}`,
      timeLeft: this.timeLeft,
      metaText: `${this.cfg.mode.replace('_', ' ')} • ${this.career.credits} CR [G]`,
      progress,
      objectiveText: objText,
      speedKmh,
      rpmRatio,
      gear,
      nitro: this.nitro,
      tokens: this.nearMisses,
      camName: CAM_MODES[this.camModeIdx],
      hp: this.hp,
      driftScore: this.driftScore,
      driftMult: this.driftMult,
      banner,
      playerXZ: { x: this.playerContainer.position.x, z: this.playerContainer.position.z },
      rivalXZs: this.rivals.map((r) => ({ x: r.container.position.x, z: r.container.position.z }))
    });
  }

  teardownScene() {
    this.racingAudio?.stop?.();
    this.racingAudio = null;
    this.racingHud?.destroy?.();
    this.racingHud = null;
    this.weather = null;
    super.teardownScene();
  }
}

export default RallyMastersCountryside;
