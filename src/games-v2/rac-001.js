import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createWeatherSystem } from '../shared/v2/three-kit.js';
import { createGltfVehicle, createSculptedRacingCar, animateVehicleRig, preloadGlbBatch } from '../shared/v2/racing-assets.js';
import { SplineTrack, createStageSplinePoints, buildSplineRoadMeshes, updateSplineOcean } from '../shared/v2/racing-spline.js';
import { RacingHud } from '../shared/v2/racing-hud.js';
import { RacingAudioEngine } from '../shared/v2/racing-audio.js';

// Golden-Hour Marine Promenade anchor + clean coastal/dusk/night/monsoon biomes
const STAGE_BIOMES = [
  {
    name: 'Marine Promenade',
    weather: 'GOLDEN HOUR',
    bg: 0x164176,
    skyColor: 0xffab76,
    fogColor: 0xdf9e78,
    groundColor: 0x261d1c,
    sunColor: 0xffd08a,
    sunIntensity: 2.35,
    rimColor: 0x7dd3fc,
    fogDensity: 0.0016,
    rain: false,
    bridge: [0.42, 0.56],
    tunnel: [0.76, 0.84],
    rivals: 4,
    traffic: 12
  },
  {
    name: 'Bandra Cable Bridge',
    weather: 'CRIMSON SUNSET',
    bg: 0x5c1d0c,
    skyColor: 0xfb923c,
    fogColor: 0xd97706,
    groundColor: 0x29150e,
    sunColor: 0xfde047,
    sunIntensity: 2.2,
    rimColor: 0xff8a65,
    fogDensity: 0.0023,
    rain: false,
    bridge: [0.24, 0.62],
    tunnel: [0.74, 0.82],
    rivals: 4,
    traffic: 16
  },
  {
    name: 'Dharavi Industrial Docks',
    weather: 'INDUSTRIAL DUSK',
    bg: 0x1c1917,
    skyColor: 0x9a6b4c,
    fogColor: 0x57483d,
    groundColor: 0x181412,
    sunColor: 0xffb36d,
    sunIntensity: 1.95,
    rimColor: 0xf97316,
    fogDensity: 0.0025,
    rain: false,
    bridge: [0.34, 0.48],
    tunnel: [0.68, 0.78],
    rivals: 4,
    traffic: 16
  },
  {
    name: 'BKC Neon Loop',
    weather: 'MIDNIGHT NEON',
    bg: 0x050816,
    skyColor: 0x1e293b,
    fogColor: 0x0f172a,
    groundColor: 0x090d16,
    sunColor: 0xa5f3fc,
    sunIntensity: 1.6,
    rimColor: 0x38bdf8,
    fogDensity: 0.0026,
    rain: false,
    bridge: [0.35, 0.48],
    tunnel: [0.58, 0.84],
    rivals: 5,
    traffic: 18
  },
  {
    name: 'Monsoon Harbor Tempest',
    weather: 'MONSOON STORM',
    bg: 0x0b1628,
    skyColor: 0x334155,
    fogColor: 0x1e293b,
    groundColor: 0x090d16,
    sunColor: 0x93c5fd,
    sunIntensity: 1.45,
    rimColor: 0x60a5fa,
    fogDensity: 0.0044,
    rain: true,
    bridge: [0.32, 0.55],
    tunnel: [0.68, 0.80],
    rivals: 5,
    traffic: 20
  },
  {
    name: 'Mumbai Expressway Finale',
    weather: 'TWILIGHT FINALE',
    bg: 0x090b1a,
    skyColor: 0x312e81,
    fogColor: 0x1e1b4b,
    groundColor: 0x090d16,
    sunColor: 0xffd29d,
    sunIntensity: 1.9,
    rimColor: 0xfbbf24,
    fogDensity: 0.0018,
    rain: false,
    bridge: [0.28, 0.54],
    tunnel: [0.64, 0.82],
    rivals: 6,
    traffic: 20
  }
];

const RIVAL_MODELS = [
  { variant: 'prototype', tint: 0xf97316, accent: 0xfacc15, rim: 0xfef3c7, name: 'Viper-X' },
  { variant: 'coupe', tint: 0xe11d48, accent: 0xfda4af, rim: 0xf1f5f9, name: 'Kuro-GT' },
  { variant: 'muscle', tint: 0x10b981, accent: 0x6ee7b7, rim: 0xe2e8f0, name: 'Apex-R' },
  { variant: 'prototype', tint: 0x8b5cf6, accent: 0x38bdf8, rim: 0xe0f2fe, name: 'Nova-7' },
  { variant: 'coupe', tint: 0xeab308, accent: 0xffffff, rim: 0x475569, name: 'Solaris' },
  { variant: 'muscle', tint: 0xef4444, accent: 0xfacc15, rim: 0xfde047, name: 'Syndicate King' }
];

const STAGE_SPECS = {
  1:  { mode: 'SPRINT',    title: 'COASTAL SPRINT',       rivals: 4, traffic: 12 },
  2:  { mode: 'DRIFT',     title: 'DRIFT TRIAL',          rivals: 4, traffic: 10, driftTarget: 1200 },
  3:  { mode: 'NEARMISS',  title: 'NEAR-MISS RUSH',       rivals: 4, traffic: 16, nearMissTarget: 5 },
  4:  { mode: 'TIME',      title: 'COASTAL TIME ATTACK',  rivals: 3, traffic: 14, timeLimit: 72 },
  5:  { mode: 'BOSS',      title: 'BOSS: ROHAN "APEX"',   rivals: 1, traffic: 10, isBoss: true, bossName: 'Rohan "Apex"', bossDef: { variant: 'coupe', tint: 0xdc2626, accent: 0xfacc15, rim: 0xfef3c7 } },
  6:  { mode: 'SPRINT',    title: 'SKYWAY SPRINT',        rivals: 4, traffic: 14, crosswind: true },
  7:  { mode: 'DRIFT',     title: 'CROSSWIND DRIFT',      rivals: 4, traffic: 12, driftTarget: 1500, crosswind: true },
  8:  { mode: 'NEARMISS',  title: 'SLIPSTREAM PASSING',   rivals: 4, traffic: 18, nearMissTarget: 6, crosswind: true },
  9:  { mode: 'TIME',      title: 'TOLL GAUNTLET',        rivals: 4, traffic: 20, timeLimit: 76, crosswind: true },
  10: { mode: 'BOSS',      title: 'BOSS: MAYA "WINDRUNNER"', rivals: 1, traffic: 12, isBoss: true, crosswind: true, bossName: 'Maya "Windrunner"', bossDef: { variant: 'prototype', tint: 0x7c3aed, accent: 0x38bdf8, rim: 0xfde047 } },
  11: { mode: 'SPRINT',    title: 'INDUSTRIAL DOCK SPRINT',  rivals: 4, traffic: 14, hazards: true },
  12: { mode: 'DRIFT',     title: 'CONTAINER YARD DRIFT',    rivals: 4, traffic: 12, driftTarget: 1600, hazards: true },
  13: { mode: 'NEARMISS',  title: 'FREIGHT NEAR-MISS RUSH',  rivals: 4, traffic: 20, nearMissTarget: 7, hazards: true },
  14: { mode: 'TIME',      title: 'INDUSTRIAL TIME ATTACK',  rivals: 3, traffic: 16, timeLimit: 78, hazards: true },
  15: { mode: 'BOSS',      title: 'BOSS: VIKRAM "TORQUE"',   rivals: 1, traffic: 12, isBoss: true, hazards: true, bossName: 'Vikram "Torque"', bossDef: { variant: 'muscle', tint: 0x18181b, accent: 0xf97316, rim: 0xfacc15 } },
  16: { mode: 'SPRINT',    title: 'MIDNIGHT NEON SPRINT',    rivals: 5, traffic: 18 },
  17: { mode: 'DRIFT',     title: 'UNDERGROUND TUNNEL DRIFT', rivals: 5, traffic: 14, driftTarget: 1800 },
  18: { mode: 'NEARMISS',  title: 'URBAN NEAR-MISS COMBO',   rivals: 5, traffic: 22, nearMissTarget: 8 },
  19: { mode: 'TIME',      title: 'FINANCIAL GAUNTLET',      rivals: 4, traffic: 20, timeLimit: 80 },
  20: { mode: 'BOSS',      title: 'BOSS: ZARA "NEON"',       rivals: 1, traffic: 14, isBoss: true, bossName: 'Zara "Neon"', bossDef: { variant: 'coupe', tint: 0xdb2777, accent: 0x38bdf8, rim: 0xf0abfc } },
  21: { mode: 'SPRINT',    title: 'STORM HARBOR SPRINT',     rivals: 5, traffic: 16, puddles: true, crosswind: true },
  22: { mode: 'DRIFT',     title: 'WET DRIFT TRIAL',         rivals: 5, traffic: 14, driftTarget: 1900, puddles: true, crosswind: true },
  23: { mode: 'SURVIVAL',  title: 'ZERO-CRASH SURVIVAL',     rivals: 4, traffic: 18, minHull: 65, puddles: true, crosswind: true },
  24: { mode: 'NEARMISS',  title: 'MONSOON GAUNTLET',        rivals: 5, traffic: 22, nearMissTarget: 9, puddles: true, crosswind: true },
  25: { mode: 'BOSS',      title: 'BOSS: KABIR "STORM"',     rivals: 1, traffic: 12, isBoss: true, puddles: true, crosswind: true, bossName: 'Kabir "Storm"', bossDef: { variant: 'prototype', tint: 0x0f766e, accent: 0x38bdf8, rim: 0xe0f2fe } },
  26: { mode: 'SPRINT',    title: 'EXPRESSWAY APEX SPRINT',  rivals: 6, traffic: 20 },
  27: { mode: 'DRIFT',     title: 'GHAT HAIRPIN DRIFT',      rivals: 5, traffic: 16, driftTarget: 2200 },
  28: { mode: 'NEARMISS',  title: 'HIGHWAY SLIPSTREAM',      rivals: 6, traffic: 24, nearMissTarget: 10 },
  29: { mode: 'SURVIVAL',  title: 'SYNDICATE GAUNTLET',      rivals: 5, traffic: 22, minHull: 70, hazards: true, crosswind: true },
  30: { mode: 'BOSS',      title: 'FINALE: ARJUN "SYNDICATE KING"', rivals: 1, traffic: 14, isBoss: true, bossName: 'Arjun "Syndicate King"', bossDef: { variant: 'prototype', tint: 0x09090b, accent: 0xfacc15, rim: 0xfde047 } }
};

const GARAGE_STORAGE_KEY = 'vortex_rac001_garage_v1';

const GARAGE_CARS = [
  { id: 'gt3_apex',        name: 'Apex GT3-R',        variant: 'gt3',       cost: 0,    unlockStage: 1,  topSpeed: 1.00, accel: 1.00, grip: 1.00, hullBonus: 0,  desc: 'Balanced GT3 aero & precision cornering' },
  { id: 'coupe_vortex',    name: 'Kuro Coupe RS',     variant: 'coupe',     cost: 800,  unlockStage: 5,  topSpeed: 1.04, accel: 1.06, grip: 1.08, hullBonus: 0,  desc: 'Lightweight drift-tuned street coupe' },
  { id: 'muscle_titan',    name: 'Torque Muscle V8',  variant: 'muscle',    cost: 1400, unlockStage: 15, topSpeed: 1.08, accel: 1.12, grip: 0.98, hullBonus: 20, desc: 'Heavy-torque V8 with reinforced chassis' },
  { id: 'proto_syndicate', name: 'Syndicate Hyper-X', variant: 'prototype', cost: 2200, unlockStage: 25, topSpeed: 1.14, accel: 1.15, grip: 1.14, hullBonus: 15, desc: 'Flagship prototype built for the Expressway' }
];

const GARAGE_LIVERIES = [
  { id: 'skyline_blue',  name: 'Skyline Blue',   tint: 0x0284c7, accent: 0x38bdf8, rim: 0xe2e8f0, css: '#0284c7', cost: 0 },
  { id: 'crimson_apex',  name: 'Crimson Apex',   tint: 0xdc2626, accent: 0xfacc15, rim: 0xfef3c7, css: '#dc2626', cost: 200 },
  { id: 'emerald_volt',  name: 'Emerald Volt',   tint: 0x059669, accent: 0x6ee7b7, rim: 0xe2e8f0, css: '#059669', cost: 250 },
  { id: 'midnight_gold', name: 'Midnight Gold',  tint: 0x18181b, accent: 0xfacc15, rim: 0xfde047, css: '#eab308', cost: 350 },
  { id: 'neon_magenta',  name: 'BKC Magenta',    tint: 0xdb2777, accent: 0x38bdf8, rim: 0xf0abfc, css: '#db2777', cost: 350 },
  { id: 'obsidian_pro',  name: 'Syndicate Noir', tint: 0x09090b, accent: 0xf97316, rim: 0xffffff, css: '#f97316', cost: 450 }
];

const UPGRADE_SPECS = [
  { key: 'engine',  label: 'Twin-Turbo Engine', desc: '+4% Top Speed & +6% Accel / lv', costs: [300, 650, 1200] },
  { key: 'aero',    label: 'Carbon Aero & Tyres', desc: '+7% Corner Grip & Stability / lv', costs: [250, 550, 1000] },
  { key: 'nitro',   label: 'Nitrous Injection', desc: '+15% Boost Power & Recharge / lv', costs: [250, 550, 1000] },
  { key: 'chassis', label: 'Roll-Cage Chassis', desc: '+12 Max Hull Integrity / lv', costs: [200, 450, 900] }
];

const TRAFFIC_MODELS = ['cars/taxi.glb', 'cars/suv-luxury.glb', 'cars/truck.glb', 'cars/sedan-sports.glb'];
const CAM_MODES = ['CHASE', 'SWIVEL', 'FAR', 'HOOD', 'BUMPER', 'COCKPIT'];

/**
 * Pooled zero-allocation spline-surface rubber skidmark ribbon painter.
 */
class SkidmarkPool {
  constructor(scene, maxQuads = 200) {
    this.maxQuads = maxQuads;
    this.cursor = 0;
    this.count = 0;
    this.positions = new Float32Array(maxQuads * 4 * 3);
    const indices = [];
    for (let q = 0; q < maxQuads; q++) {
      const b = q * 4;
      indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
    this.geo = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(this.positions, 3);
    this.posAttr.setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('position', this.posAttr);
    this.geo.setIndex(indices);
    this.mat = new THREE.MeshBasicMaterial({
      color: 0x090b10,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    this.mesh = new THREE.Mesh(this.geo, this.mat);
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
    this._wBase = new THREE.Vector3();
    this._back = new THREE.Vector3();
    this._fwd = new THREE.Vector3();
    this._p0 = new THREE.Vector3();
    this._p1 = new THREE.Vector3();
    this._p2 = new THREE.Vector3();
    this._p3 = new THREE.Vector3();
  }

  stampPair(pCenter, tangent, right, halfTrack = 0.85, len = 1.15, width = 0.24) {
    for (const side of [-1, 1]) {
      const q = this.cursor;
      const off = q * 12;
      this._wBase.copy(pCenter).addScaledVector(right, side * halfTrack);
      this._back.copy(this._wBase).addScaledVector(tangent, -len * 0.5);
      this._fwd.copy(this._wBase).addScaledVector(tangent, len * 0.5);

      this._p0.copy(this._back).addScaledVector(right, -width * 0.5);
      this._p1.copy(this._back).addScaledVector(right, width * 0.5);
      this._p2.copy(this._fwd).addScaledVector(right, -width * 0.5);
      this._p3.copy(this._fwd).addScaledVector(right, width * 0.5);

      this.positions[off + 0] = this._p0.x; this.positions[off + 1] = this._p0.y + 0.045; this.positions[off + 2] = this._p0.z;
      this.positions[off + 3] = this._p1.x; this.positions[off + 4] = this._p1.y + 0.045; this.positions[off + 5] = this._p1.z;
      this.positions[off + 6] = this._p2.x; this.positions[off + 7] = this._p2.y + 0.045; this.positions[off + 8] = this._p2.z;
      this.positions[off + 9] = this._p3.x; this.positions[off + 10] = this._p3.y + 0.045; this.positions[off + 11] = this._p3.z;

      this.cursor = (this.cursor + 1) % this.maxQuads;
      this.count = Math.min(this.maxQuads, this.count + 1);
    }
    this.geo.setDrawRange(0, this.count * 6);
    this.posAttr.needsUpdate = true;
  }
}

export class VelocityCityOfDreams extends BaseThreeGame {
  getControls() {
    return 'W/S: Gas/Brake • A/D: Steer • Space: Drift • Shift: Nitro • T: Tune Spec • G: Garage • C: 6 Cameras • P: Pause';
  }

  _defaultGarageState() {
    return {
      credits: 600,
      unlockedCars: ['gt3_apex'],
      unlockedLiveries: ['skyline_blue'],
      selectedCar: 'gt3_apex',
      selectedLivery: 'skyline_blue',
      upgrades: { engine: 0, aero: 0, nitro: 0, chassis: 0 },
      highestStage: 1,
      stageStars: {}
    };
  }

  _loadGarageState() {
    const def = this._defaultGarageState();
    try {
      const raw = window.localStorage.getItem(GARAGE_STORAGE_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return def;

      const validCarIds = new Set(GARAGE_CARS.map((c) => c.id));
      const validLivIds = new Set(GARAGE_LIVERIES.map((l) => l.id));
      const unlockedCars = Array.isArray(parsed.unlockedCars)
        ? [...new Set(['gt3_apex', ...parsed.unlockedCars.filter((id) => validCarIds.has(id))])]
        : def.unlockedCars;
      const unlockedLiveries = Array.isArray(parsed.unlockedLiveries)
        ? [...new Set(['skyline_blue', ...parsed.unlockedLiveries.filter((id) => validLivIds.has(id))])]
        : def.unlockedLiveries;

      const credits = (typeof parsed.credits === 'number' && Number.isFinite(parsed.credits) && parsed.credits >= 0)
        ? Math.floor(parsed.credits)
        : def.credits;
      const selectedCar = unlockedCars.includes(parsed.selectedCar) ? parsed.selectedCar : 'gt3_apex';
      const selectedLivery = unlockedLiveries.includes(parsed.selectedLivery) ? parsed.selectedLivery : 'skyline_blue';

      const upgRaw = (parsed.upgrades && typeof parsed.upgrades === 'object') ? parsed.upgrades : {};
      const clampLv = (v) => (typeof v === 'number' && Number.isFinite(v)) ? Math.max(0, Math.min(3, Math.floor(v))) : 0;
      const upgrades = {
        engine: clampLv(upgRaw.engine),
        aero: clampLv(upgRaw.aero),
        nitro: clampLv(upgRaw.nitro),
        chassis: clampLv(upgRaw.chassis)
      };

      const highestStage = (typeof parsed.highestStage === 'number' && Number.isFinite(parsed.highestStage))
        ? Math.max(1, Math.min(30, Math.floor(parsed.highestStage)))
        : 1;
      const stageStars = (parsed.stageStars && typeof parsed.stageStars === 'object' && !Array.isArray(parsed.stageStars))
        ? { ...parsed.stageStars }
        : {};

      return { credits, unlockedCars, unlockedLiveries, selectedCar, selectedLivery, upgrades, highestStage, stageStars };
    } catch (_) {
      return def;
    }
  }

  _getUnlockedStageCap() {
    let portalCap = 1;
    try {
      const raw = window.localStorage.getItem('vortex_levels_RAC-001');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.highestUnlocked === 'number' && Number.isFinite(parsed.highestUnlocked)) {
          portalCap = Math.max(1, Math.min(30, Math.floor(parsed.highestUnlocked)));
        }
      }
    } catch (_) {}
    return portalCap;
  }

  _saveGarageState() {
    try {
      if (this.garage) window.localStorage.setItem(GARAGE_STORAGE_KEY, JSON.stringify(this.garage));
    } catch (_) {}
  }

  _getCarSpec() {
    return GARAGE_CARS.find((c) => c.id === this.garage?.selectedCar) || GARAGE_CARS[0];
  }

  _getLiverySpec() {
    return GARAGE_LIVERIES.find((l) => l.id === this.garage?.selectedLivery) || GARAGE_LIVERIES[0];
  }

  _spawnPlayerCarMesh() {
    const car = this._getCarSpec();
    const liv = this._getLiverySpec();
    if (this.playerRig && this.playerContainer) {
      this.playerContainer.remove(this.playerRig);
      this.playerRig = null;
    }
    createSculptedRacingCar({
      variant: car.variant,
      tintHex: liv.tint,
      bodyAccent: liv.accent,
      rimColor: liv.rim,
      isHero: true
    }).then((mesh) => {
      if (!this.ctx3d || this.ended) return;
      if (this.playerRig && this.playerContainer) this.playerContainer.remove(this.playerRig);
      this.playerContainer.add(mesh);
      this.playerRig = mesh;
    });
  }

  _getActIndex() {
    return Math.min(STAGE_BIOMES.length - 1, Math.floor((Math.max(1, this.level) - 1) / 5));
  }

  _getBiome() {
    return STAGE_BIOMES[this._getActIndex()];
  }

  _getStageSpec() {
    const biome = this._getBiome();
    return STAGE_SPECS[this.level] || {
      mode: this.level % 5 === 0 ? 'BOSS' : 'SPRINT',
      title: this.level % 5 === 0 ? 'SYNDICATE BOSS DUEL' : biome.name.toUpperCase(),
      rivals: this.level % 5 === 0 ? 1 : biome.rivals,
      traffic: biome.traffic,
      isBoss: this.level % 5 === 0
    };
  }

  getSceneOptions() {
    const b = this._getBiome();
    return {
      bg: b.bg,
      fogColor: b.fogColor,
      fogDensity: b.fogDensity,
      skyColor: b.skyColor,
      groundColor: b.groundColor,
      sunColor: b.sunColor,
      sunIntensity: b.sunIntensity,
      rimColor: b.rimColor,
      rimIntensity: 0.72,
      sunX: -34,
      sunY: 22,
      sunZ: 24,
      envIntensity: 0.75,
      far: 245,
      bloom: false
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    const actIdx = this._getActIndex();
    const biome = this._getBiome();
    const stageSpec = this._getStageSpec();
    this.actIdx = actIdx;
    this.biome = biome;
    this.stageSpec = stageSpec;
    this.garage = this._loadGarageState();
    this.garageOpen = false;
    this._stageRewarded = false;
    this._sTmp1 = { pos: new THREE.Vector3(), tangent: new THREE.Vector3(), right: new THREE.Vector3(), curvature: 0, progress: 0 };
    this._sTmp2 = { pos: new THREE.Vector3(), tangent: new THREE.Vector3(), right: new THREE.Vector3(), curvature: 0, progress: 0 };
    this._sTmp3 = { pos: new THREE.Vector3(), tangent: new THREE.Vector3(), right: new THREE.Vector3(), curvature: 0, progress: 0 };
    if (this.garageEl) {
      this.garageEl.remove();
      this.garageEl = null;
    }

    if (this.hud) {
      this.hud.destroy();
      this.hud = null;
    }

    // Track geometry along 14.5m 4-lane undulating CatmullRomCurve3 spline
    this.trackLength = 2100 + this.level * 140;
    const pts = createStageSplinePoints(this.level, this.trackLength);
    this.spline = new SplineTrack(pts, { roadWidth: 14.5, segments: 240 });
    this.trackLength = this.spline.totalLength;
    this.roadEnv = buildSplineRoadMeshes(scene, this.spline, {
      isRain: biome.rain,
      bridgeStart: biome.bridge[0],
      bridgeEnd: biome.bridge[1],
      tunnelStart: biome.tunnel[0],
      tunnelEnd: biome.tunnel[1],
      districtLabel: biome.name.toUpperCase(),
      actIdx
    });

    // Pooled spline tyre skidmarks
    this.skids = new SkidmarkPool(scene, 200);
    this.lastSkidS = 0;

    // Vehicle Physics, Countdown & Telemetry State
    this.s = 12;
    this.lat = -1.8;
    this.vLat = 0;
    this.speed = 0;
    this.driftAngle = 0;
    this.driftTime = 0;
    this.driftScore = 0;
    this.totalDriftScore = 0;
    this.crosswindForce = 0;
    this.driftMult = 1;
    this.gear = 'N';
    this.rpm = 1200;
    this.nitro = 100;
    const carInit = this._getCarSpec();
    this.maxIntegrity = 100 + (carInit.hullBonus || 0) + (this.garage?.upgrades?.chassis || 0) * 12;
    this.integrity = this.maxIntegrity;
    this.tuneMode = 'BALANCED';
    this.camModeIdx = 0;
    this.camPos = new THREE.Vector3(0, 4, 16);
    this.camLook = new THREE.Vector3(0, 1.4, -20);
    this._v1 = new THREE.Vector3();
    this._v2 = new THREE.Vector3();
    this._v3 = new THREE.Vector3();
    this._pWorld = new THREE.Vector3();
    this._desCam = new THREE.Vector3();
    this._desLook = new THREE.Vector3();
    this.shake = 0;

    // Pre-compile WebGL shaders across ALL sceneryNodes once async GLB attachment finishes
    if (this.roadEnv?.readyPromise) {
      this.roadEnv.readyPromise.then(() => {
        if (!this.ctx3d || this.ended) return;
        try {
          const nodes = this.roadEnv?.sceneryNodes || [];
          const prevVis = nodes.map((sn) => sn.obj.visible);
          nodes.forEach((sn) => { sn.obj.visible = true; });
          this.ctx3d.renderer.compile(scene, camera);
          nodes.forEach((sn, idx) => { sn.obj.visible = prevVis[idx]; });
        } catch (_) {}
      });
    }
    this.wheelSpin = 0;
    this.tokensCollected = 0;
    this.nearMisses = 0;
    this.timeLeft = stageSpec.timeLimit || (92 + Math.min(24, this.level * 1.2));
    this.animTime = 0;

    // 3-2-1-GO Race Launch State (2.1s total countdown, zero delay for automated starts after green)
    this.countdownTimer = 2.1;
    this.lastBeepStep = 4;
    this.bannerMsg = '';
    this.bannerTimer = 0;
    this.drafting = false;

    this.perfFrames = 0;
    this.perfDtSum = 0;
    this.adaptiveScaled = false;
    this.audioStarted = false;

    preloadGlbBatch([
      'cars/sedan-sports.glb', 'cars/suv-luxury.glb', 'cars/taxi.glb', 'cars/truck.glb'
    ]);

    // Player Hero Vehicle (from Garage car + livery selection)
    this.playerContainer = new THREE.Group();
    scene.add(this.playerContainer);
    this.playerRig = null;
    this._spawnPlayerCarMesh();

    // Syndicate Competitive AI Pack / 1v1 Boss Rival
    this.rivals = [];
    const rivalCount = stageSpec.rivals ?? biome.rivals;
    for (let i = 0; i < rivalCount; i++) {
      const def = (stageSpec.isBoss && stageSpec.bossDef) ? stageSpec.bossDef : RIVAL_MODELS[i % RIVAL_MODELS.length];
      const container = new THREE.Group();
      scene.add(container);
      const laneTarget = stageSpec.isBoss ? 2.2 : [-4.2, 1.8, -1.6, 4.4, -4.6, 2.2][i % 6];
      const startS = stageSpec.isBoss ? 22 : (14 + i * 7);
      const entry = {
        container,
        rig: null,
        s: startS,
        lat: laneTarget,
        targetLat: laneTarget,
        speed: 0,
        baseMax: (stageSpec.isBoss ? 68 : 60) + this.level * 1.15 + i * 1.8,
        braking: false,
        boosting: false,
        boostTimer: 0,
        spin: 0,
        isBoss: Boolean(stageSpec.isBoss),
        name: stageSpec.isBoss ? (stageSpec.bossName || 'Boss') : def.name
      };
      this.rivals.push(entry);
      createSculptedRacingCar({
        variant: def.variant,
        tintHex: def.tint,
        bodyAccent: def.accent,
        rimColor: def.rim,
        isHero: false
      }).then((mesh) => {
        if (!this.ctx3d || this.ended) return;
        container.add(mesh);
        entry.rig = mesh;
      });
    }

    // Dynamic Multi-Class City Traffic (Mumbai Kaali-Peeli Taxis, Luxury SUVs, Box Trucks & Coupes)
    this.traffic = [];
    const trafficCount = stageSpec.traffic ?? biome.traffic;
    for (let i = 0; i < trafficCount; i++) {
      const container = new THREE.Group();
      scene.add(container);
      const laneX = [-5.1, -1.7, 1.7, 5.1][i % 4];
      const ts = 115 + i * ((this.trackLength - 180) / Math.max(1, trafficCount));
      const mPath = (actIdx === 2 && i % 2 === 0) ? 'cars/truck.glb' : TRAFFIC_MODELS[i % TRAFFIC_MODELS.length];
      const isTaxi = mPath.includes('taxi');
      const tr = {
        container,
        rig: null,
        s: ts,
        lat: laneX,
        speed: 20 + (i % 4) * 4.5,
        passed: false,
        spin: 0
      };
      this.traffic.push(tr);
      createGltfVehicle(mPath, {
        scale: mPath.includes('truck') ? 1.84 : 1.72,
        addLights: false,
        isHero: false,
        isRival: false,
        isTaxi,
        tintHex: isTaxi ? 0xfbbf24 : null
      }).then((mesh) => {
        if (!this.ctx3d || this.ended) return;
        container.add(mesh);
        tr.rig = mesh;
      });
    }

    // Functional Track Hazards (Act III: Destructible Construction Cones & Glossy Oil Slicks)
    this.hazards = [];
    this._railWarned = [false, false];
    if (stageSpec.hazards) {
      const coneGeo = new THREE.ConeGeometry(0.42, 0.95, 8);
      const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0x7c2d12, emissiveIntensity: 0.35, roughness: 0.45 });
      const oilGeo = new THREE.CircleGeometry(2.3, 14);
      oilGeo.rotateX(-Math.PI / 2);
      const oilMat = new THREE.MeshStandardMaterial({ color: 0x05070b, roughness: 0.08, metalness: 0.72, transparent: true, opacity: 0.86 });

      for (let h = 0; h < 6; h++) {
        const sPos = this.trackLength * (0.16 + h * 0.125);
        const hSample = this.spline.sampleAt(sPos);
        const lane = [-3.4, 3.4, -1.7, 1.7][h % 4];
        const isOil = h % 2 === 1;
        if (isOil) {
          const oil = new THREE.Mesh(oilGeo, oilMat);
          oil.position.copy(hSample.pos).addScaledVector(hSample.right, lane);
          oil.position.y += 0.04;
          scene.add(oil);
          this.hazards.push({ type: 'oil', s: sPos, lat: lane, mesh: oil, triggered: false });
        } else {
          const cluster = new THREE.Group();
          for (const ox of [-0.65, 0, 0.65]) {
            const c = new THREE.Mesh(coneGeo, coneMat);
            c.position.set(ox, 0.48, 0);
            cluster.add(c);
          }
          cluster.position.copy(hSample.pos).addScaledVector(hSample.right, lane);
          scene.add(cluster);
          this.hazards.push({ type: 'cones', s: sPos, lat: lane, mesh: cluster, triggered: false, vx: 0, vy: 0, vz: 0 });
        }
      }
    }

    // Monsoon Harbor Aquaplaning Puddles (Act V)
    if (stageSpec.puddles) {
      const pudGeo = new THREE.CircleGeometry(2.6, 14);
      pudGeo.rotateX(-Math.PI / 2);
      const pudMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.05, metalness: 0.85, transparent: true, opacity: 0.42 });
      for (let p = 0; p < 6; p++) {
        const sPos = this.trackLength * (0.14 + p * 0.13);
        const pSample = this.spline.sampleAt(sPos);
        const lane = [-3.6, 1.8, -1.8, 3.6][p % 4];
        const pud = new THREE.Mesh(pudGeo, pudMat);
        pud.position.copy(pSample.pos).addScaledVector(pSample.right, lane);
        pud.position.y += 0.04;
        scene.add(pud);
        this.hazards.push({ type: 'puddle', s: sPos, lat: lane, mesh: pud, triggered: false });
      }
    }

    // Nitro & Repair Checkpoints along the curved spline
    this.tokens = [];
    const tokGeo = new THREE.OctahedronGeometry(0.85, 0);
    const tokMat = new THREE.MeshPhysicalMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
      metalness: 0.6,
      roughness: 0.12,
      clearcoat: 1
    });
    for (let i = 1; i <= 18; i++) {
      const sDist = (i / 19) * this.trackLength;
      const sample = this.spline.sampleAt(sDist);
      const lat = [-4.4, 0, 4.4][i % 3];
      const mesh = new THREE.Mesh(tokGeo, tokMat);
      mesh.position.copy(sample.pos).addScaledVector(sample.right, lat);
      mesh.position.y += 1.25;
      scene.add(mesh);
      this.tokens.push({ s: sDist, lat, mesh, active: true });
    }

    this.weather = biome.rain ? createWeatherSystem(scene, { type: 'rain', count: 300, area: 44 }) : null;
    this.lightningTimer = 4.5;
    this.lightningFlash = 0;

    this.racingAudio = new RacingAudioEngine(this.sound, { vehicleClass: 'hypercar' });
    this.racingHud = new RacingHud(this.canvas, {
      onCameraSwitch: () => this._cycleCamera(),
      onToggleMute: () => this.racingAudio?.toggleMute?.(),
      onTuneSpec: () => this._cycleTune(),
      onGarage: () => this._toggleGarage()
    });
    this.racingHud.setMinimapSpline(this.spline.getMinimapPoints(54));

    // Place grid actors cleanly immediately so starting frame renders full populated starting grid!
    this._syncPositionsInitial();

    camera.fov = 66;
    camera.updateProjectionMatrix();
  }

  _syncPositionsInitial() {
    const cur = this.spline.sampleAt(this.s);
    const pw = cur.pos.clone().addScaledVector(cur.right, this.lat);
    this.playerContainer.position.copy(pw);
    this.playerContainer.lookAt(pw.clone().add(cur.tangent));
    this.camPos.copy(pw).addScaledVector(cur.tangent, -6.2).add(new THREE.Vector3(0, 2.3, 0));
    this.camLook.copy(pw).addScaledVector(cur.tangent, 22).add(new THREE.Vector3(0, 1.15, 0));
    this.ctx3d.camera.position.copy(this.camPos);
    this.ctx3d.camera.lookAt(this.camLook);

    for (const r of this.rivals) {
      const rs = this.spline.sampleAt(r.s);
      const rw = rs.pos.clone().addScaledVector(rs.right, r.lat);
      r.container.position.copy(rw);
      r.container.lookAt(rw.clone().add(rs.tangent));
    }
    for (const tr of this.traffic) {
      const ts = this.spline.sampleAt(tr.s, this._sTmp3);
      const tw = this._v1.copy(ts.pos).addScaledVector(ts.right, tr.lat);
      tr.container.position.copy(tw);
      tr.container.lookAt(this._v2.copy(tw).add(ts.tangent));
    }
  }

  _cycleCamera() {
    this.camModeIdx = (this.camModeIdx + 1) % CAM_MODES.length;
    this.racingAudio?.playTone?.(680, 840, 0.05);
  }

  _cycleTune() {
    const modes = ['BALANCED', 'GRIP', 'TOP SPEED'];
    this.tuneMode = modes[(modes.indexOf(this.tuneMode) + 1) % modes.length];
    this.racingAudio?.playTone?.(520, 740, 0.06);
  }

  _showBanner(text, sec = 1.4) {
    this.bannerMsg = text;
    this.bannerTimer = sec;
  }

  _pollGamepad() {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return null;
    const pads = navigator.getGamepads();
    const gp = pads && pads[0];
    if (!gp) return null;
    const axisX = Math.abs(gp.axes[0] || 0) > 0.15 ? gp.axes[0] : 0;
    return {
      steer: axisX,
      gas: gp.buttons[7]?.pressed || gp.buttons[0]?.pressed,
      brake: gp.buttons[6]?.pressed || gp.buttons[1]?.pressed,
      drift: gp.buttons[2]?.pressed,
      nitro: gp.buttons[3]?.pressed
    };
  }

  update(dt) {
    this.animTime += dt;
    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.bannerTimer <= 0) this.bannerMsg = '';
    }

    // Adaptive FPS guard after 2s warmup
    if (this.animTime > 2.0 && !this.adaptiveScaled) {
      this.perfFrames++;
      this.perfDtSum += dt;
      if (this.perfFrames >= 45) {
        const avgDt = this.perfDtSum / this.perfFrames;
        if (avgDt > 0.023 && this.quality === 'ULTRA') {
          this.adaptiveScaled = true;
          this.ctx3d?.setQuality('HIGH');
        }
        this.perfFrames = 0;
        this.perfDtSum = 0;
      }
    }


    if (this.input.consumePress('KeyT')) this._cycleTune();
    if (this.input.consumePress('KeyC')) this._cycleCamera();
    if (this.input.consumePress('KeyG')) {
      this._toggleGarage();
      return;
    }

    const t = this.racingHud?.touch || {};
    const gp = this._pollGamepad();

    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']) || t.up || gp?.gas;
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']) || t.down || gp?.brake;
    const boostingInput = (this.input.anyDown(['ShiftLeft', 'ShiftRight']) || t.nitro || gp?.nitro) && this.nitro > 4;
    const drifting = this.input.anyDown(['Space']) || t.drift || gp?.drift;
    const rawSteer = (this.input.anyDown(['KeyD', 'ArrowRight']) || t.right ? 1 : 0)
      - (this.input.anyDown(['KeyA', 'ArrowLeft']) || t.left ? 1 : 0)
      + (gp?.steer || 0);
    const steer = THREE.MathUtils.clamp(rawSteer, -1, 1);

    if (!this.audioStarted && (throttle || brake || steer !== 0 || boostingInput)) {
      this.audioStarted = true;
      this.racingAudio?.start();
    }

    // 3 - 2 - 1 - GO Countdown Phase (Launch rev + Perfect Launch nitro burst on green!)
    let countdownText = '';
    let countdownColor = '#ffc94a';
    const inCountdown = this.countdownTimer > 0;
    if (inCountdown) {
      this.countdownTimer = Math.max(0, this.countdownTimer - dt);
      const step = Math.ceil(this.countdownTimer / 0.7);
      if (step >= 1 && step <= 3) {
        countdownText = String(step);
        countdownColor = step === 1 ? '#facc15' : '#ef4444';
        if (step !== this.lastBeepStep) {
          this.lastBeepStep = step;
          this.racingAudio?.playTone?.(440, 440, 0.08);
        }
      }
      if (this.countdownTimer === 0) {
        countdownText = 'GO!';
        countdownColor = '#32c46a';
        this.racingAudio?.playTone?.(880, 1080, 0.14);
        if (throttle) {
          this.speed = 26;
          this.nitro = 100;
          this._showBanner('PERFECT LAUNCH! +BOOST', 1.3);
        } else {
          this._showBanner('GO! RACE TO P1', 0.9);
        }
      }
    }


    const carSpec = this._getCarSpec();
    const upg = this.garage?.upgrades || { engine: 0, aero: 0, nitro: 0, chassis: 0 };
    const dmgFactor = 0.74 + 0.26 * Math.min(1, this.integrity / Math.max(100, this.maxIntegrity || 100));
    const engineBoost = 1 + upg.engine * 0.04;
    const accelBoost = 1 + upg.engine * 0.06;
    const aeroBoost = 1 + upg.aero * 0.07;
    const nitroPower = 1 + upg.nitro * 0.15;
    const maxSpd = (this.tuneMode === 'TOP SPEED' ? 94 : (this.tuneMode === 'GRIP' ? 82 : 88)) * carSpec.topSpeed * engineBoost * dmgFactor;
    const grip = (this.tuneMode === 'GRIP' ? 23 : 18.5) * carSpec.grip * aeroBoost * (this.biome.rain ? 0.82 : 1);

    const boosting = !inCountdown && boostingInput;
    let pitch = 0;

    if (inCountdown) {
      this.rpm = throttle ? 4600 + Math.sin(this.animTime * 28) * 600 : 1200;
    } else if (boosting) {
      this.speed = Math.min(maxSpd * (1.22 + upg.nitro * 0.03), this.speed + 56 * carSpec.accel * nitroPower * dt);
      this.nitro = Math.max(0, this.nitro - (25 / nitroPower) * dt);
      pitch = -0.045;
    } else if (throttle) {
      this.speed = Math.min(maxSpd, this.speed + 38 * carSpec.accel * accelBoost * dt);
      this.nitro = Math.min(100, this.nitro + (this.drafting ? 12 : 4) * nitroPower * dt);
      pitch = -0.022;
    } else if (brake) {
      this.speed = Math.max(0, this.speed - 72 * dt);
      pitch = 0.055;
    } else {
      this.speed = Math.max(0, this.speed - 13 * dt);
      this.nitro = Math.min(100, this.nitro + 5.5 * nitroPower * dt);
    }

    // Slipstream Drafting bonus check behind nearest rival/traffic ahead
    this.drafting = false;
    if (!inCountdown && this.speed > 38) {
      for (const r of this.rivals) {
        const ds = r.s - this.s;
        if (ds > 5 && ds < 28 && Math.abs(r.lat - this.lat) < 1.9) {
          this.drafting = true;
          this.speed = Math.min(maxSpd * 1.12, this.speed + 14 * dt);
          break;
        }
      }
    }


    const curSample = this.spline.sampleAt(this.s, this._sTmp1);
    const halfTrackLimit = this.spline.roadWidth * 0.5 - 1.15; // Tight 6.1m lateral half-width inside 14.5m road

    if (!inCountdown) {
      const uProg = this.s / this.trackLength;
      const crosswindActive = this.stageSpec?.crosswind && uProg >= 0.22 && uProg <= 0.76;
      this.crosswindForce = crosswindActive ? Math.sin(this.animTime * 0.65) * 2.2 : 0;
      const steerFactor = 0.25 + 0.75 * Math.min(1, this.speed / maxSpd);
      const latAccel = steer * (drifting ? 1.22 : 1.0) * grip * steerFactor - curSample.curvature * (this.speed / maxSpd) * 5.0 + this.crosswindForce;
      this.vLat += (latAccel - this.vLat) * Math.min(1, dt * 8.0);
      this.lat += this.vLat * dt;

      // Concrete Jersey Barrier Collision + Sparks
      if (Math.abs(this.lat) > halfTrackLimit) {
        this.lat = Math.sign(this.lat) * halfTrackLimit;
        this.vLat *= -0.25;
        this.speed *= 0.93;
        this.integrity = Math.max(15, this.integrity - 9 * dt);
        this.shake = Math.max(this.shake, 0.26);
        const wp = this.playerContainer.position;
        this.fx3d?.spawn(wp.x, wp.y + 0.55, wp.z, { count: 5, color: '#f97316', speed: 9 });
      }

      this.s += this.speed * dt;
      this.wheelSpin += this.speed * dt * 0.92;
    }

    // Drift & Exit Turbo Release Mechanics
    const targetDrift = (!inCountdown && drifting && Math.abs(steer) > 0.1 && this.speed > 26) ? steer * 0.36 : 0;
    this.driftAngle += (targetDrift - this.driftAngle) * Math.min(1, dt * 8.5);
    const isSliding = Math.abs(this.driftAngle) > 0.13 && this.speed > 26;

    if (isSliding) {
      this.driftTime += dt;
      this.driftMult = Math.min(3.0, 1 + Math.floor(this.driftTime / 0.8) * 0.5);
      const dPts = Math.abs(this.driftAngle) * 195 * this.driftMult * dt;
      this.driftScore += dPts;
      this.totalDriftScore += dPts;
      const wp = this.playerContainer.position;
      this.fx3d?.spawn(wp.x, wp.y + 0.2, wp.z, { count: 2, color: '#e2e8f0', speed: 3, gravity: 1 });
    } else {
      if (this.driftTime > 1.05 && this.speed > 32) {
        this.nitro = Math.min(100, this.nitro + 18);
        this.speed = Math.min(maxSpd * 1.15, this.speed + 12);
        this._showBanner(`DRIFT BOOST +${Math.round(this.driftScore)}`, 1.0);
      }
      this.driftTime = 0;
      this.driftMult = 1;
      this.driftScore = Math.max(0, this.driftScore - 180 * dt);
    }

    // Paint Spline Tyre Skidmarks during drift or hard braking (zero per-frame Vector3 allocations)
    const carSample = this.spline.sampleAt(this.s, this._sTmp1);
    const pWorld = this._pWorld.copy(carSample.pos).addScaledVector(carSample.right, this.lat);
    if ((isSliding || (brake && this.speed > 28)) && this.s - this.lastSkidS > 0.85) {
      this.lastSkidS = this.s;
      const rearCenter = this._v1.copy(pWorld).addScaledVector(carSample.tangent, -1.6);
      this.skids?.stampPair(rearCenter, carSample.tangent, carSample.right, 0.82, 1.15, 0.24);
    }

    // Automatic 6-Speed Gearbox & RPM Calculation
    const prevGear = this.gear;
    const kmh = this.speed * 3.1;
    if (!inCountdown) {
      this.gear = kmh < 5 ? 'N' : (kmh < 52 ? 1 : (kmh < 98 ? 2 : (kmh < 146 ? 3 : (kmh < 194 ? 4 : (kmh < 245 ? 5 : 6)))));
      if (prevGear !== this.gear && typeof this.gear === 'number' && typeof prevGear === 'number' && this.gear > prevGear) {
        this.racingAudio?.playShift();
      }
    }

    const bandLo = typeof this.gear === 'number' ? (this.gear - 1) * 44 : 0;
    const rpmNorm = inCountdown
      ? (this.rpm - 1200) / 6800
      : (typeof this.gear === 'number' ? THREE.MathUtils.clamp((kmh - bandLo) / 56 + 0.26, 0.2, 0.98) : 0.16);
    if (!inCountdown) this.rpm = 1200 + rpmNorm * 6800;

    // Update Player 3D Transform + Suspension + Cockpit/Exterior Rig
    const camMode = CAM_MODES[this.camModeIdx];
    this.playerContainer.position.copy(pWorld);
    this.playerContainer.lookAt(this._v1.copy(pWorld).add(carSample.tangent));
    if (this.playerRig) {
      animateVehicleRig(this.playerRig, {
        wheelSpin: this.wheelSpin,
        steer: -steer,
        braking: brake,
        boosting,
        roll: -steer * 0.068,
        pitch,
        bounceY: Math.sin(this.animTime * 22) * 0.01 * (this.speed / maxSpd),
        showCockpit: camMode === 'COCKPIT',
        speedKmh: kmh,
        gear: String(this.gear),
        rpmRatio: rpmNorm,
        nitro: this.nitro
      });
      this.playerRig.rotation.y = -this.driftAngle;
    }

    // Track golden-hour sky dome, distance-culled scenery & animated ocean grid + Ferris wheel
    if (this.ctx3d?.skyDome) {
      this.ctx3d.skyDome.position.copy(pWorld);
    }
    if (this.roadEnv) {
      updateSplineOcean(this.roadEnv, this.animTime, pWorld);
    }
    if (this.roadEnv?.sceneryNodes) {
      const nodes = this.roadEnv.sceneryNodes;
      for (let i = 0; i < nodes.length; i++) {
        const sn = nodes[i];
        sn.obj.visible = sn.d > this.s - 25 && sn.d < this.s + 175;
      }
    }


    if (this.ctx3d?.sun) {
      this.ctx3d.sun.position.set(pWorld.x - 32, pWorld.y + 24, pWorld.z + 20);
      this.ctx3d.sun.target.position.copy(pWorld);
      this.ctx3d.sun.target.updateMatrixWorld();
    }

    if (this.integrity < 55 && Math.random() < 0.35) {
      this.fx3d?.spawn(pWorld.x, pWorld.y + 0.9, pWorld.z, { count: 1, color: '#64748b', speed: 3, gravity: -2 });
    }

    // Update Syndicate AI Pack (Drafting, Corner Braking, Nitro Surges, Traffic Overtaking)
    let aheadCount = 0;
    let closestGapMeters = Infinity;
    let leaderS = this.s;

    for (let i = 0; i < this.rivals.length; i++) {
      const r = this.rivals[i];
      if (!inCountdown) {
        const rs = this.spline.sampleAt(r.s, this._sTmp2);
        const sharpCorner = Math.abs(rs.curvature) > 0.38;
        r.braking = sharpCorner && r.speed > r.baseMax * 0.72;

        const gap = this.s - r.s;
        let targetSpd = r.baseMax + THREE.MathUtils.clamp(gap * 0.09, -6, 11);
        if (r.braking) targetSpd *= 0.77;

        // Straightaway nitro surge
        r.boostTimer -= dt;
        if (!sharpCorner && r.boostTimer <= 0 && Math.abs(gap) < 40 && Math.sin(this.animTime * 0.7 + i * 2) > 0.88) {
          r.boostTimer = 1.4;
        }
        r.boosting = r.boostTimer > 0 && !r.braking;
        if (r.boosting) targetSpd *= 1.15;

        // Overtake slower traffic AND weave around player cleanly
        for (const tr of this.traffic) {
          const ds = tr.s - r.s;
          if (ds > 4 && ds < 34 && Math.abs(tr.lat - r.lat) < 2.6) {
            r.targetLat = tr.lat > 0 ? Math.max(-halfTrackLimit + 0.8, tr.lat - 3.8) : Math.min(halfTrackLimit - 0.8, tr.lat + 3.8);
            targetSpd *= 0.9;
          }
        }
        if (r.isBoss && this.actIdx === 2 && r.s > this.s && r.s - this.s < 22) {
          // Vikram "Torque" aggressively blocks the player's racing line
          r.targetLat = THREE.MathUtils.clamp(this.lat, -halfTrackLimit + 0.9, halfTrackLimit - 0.9);
        } else if (Math.abs(this.s - r.s) < 16 && Math.abs(this.lat - r.lat) < 2.3) {
          r.targetLat = this.lat > 0 ? -3.8 : 3.8;
        }

        r.speed += (targetSpd - r.speed) * Math.min(1, dt * 3.8);
        r.lat += (r.targetLat - r.lat) * Math.min(1, dt * 2.8);
        r.s += r.speed * dt;
        r.spin += r.speed * dt * 0.9;

        // Car-to-car bump physics
        if (Math.abs(r.s - this.s) < 4.2 && Math.abs(r.lat - this.lat) < 2.0) {
          const push = Math.sign(this.lat - r.lat) || 1;
          this.lat = THREE.MathUtils.clamp(this.lat + push * 0.55, -halfTrackLimit, halfTrackLimit);
          r.lat = THREE.MathUtils.clamp(r.lat - push * 0.45, -halfTrackLimit, halfTrackLimit);
          this.speed *= 0.93;
          this.fx3d?.spawn(pWorld.x, pWorld.y + 0.7, pWorld.z, { count: 8, color: '#facc15', speed: 8 });
        }
      }

      const rsPos = this.spline.sampleAt(r.s, this._sTmp2);
      const rw = this._v1.copy(rsPos.pos).addScaledVector(rsPos.right, r.lat);
      r.container.position.copy(rw);
      r.container.lookAt(this._v2.copy(rw).add(rsPos.tangent));
      if (r.rig) {
        animateVehicleRig(r.rig, {
          wheelSpin: r.spin,
          braking: r.braking,
          boosting: r.boosting,
          steer: THREE.MathUtils.clamp((r.targetLat - r.lat) * 0.2, -0.45, 0.45)
        });
      }

      if (r.s > this.s) aheadCount++;
      if (r.s > leaderS) leaderS = r.s;
      closestGapMeters = Math.min(closestGapMeters, Math.abs(r.s - this.s));
    }

    // Update Multi-Class City Traffic + Near-Miss Nitrous
    for (const tr of this.traffic) {
      if (!inCountdown) {
        tr.s += tr.speed * dt;
        tr.spin += tr.speed * dt * 0.9;
        if (tr.s < this.s - 35) {
          tr.s += Math.min(this.trackLength - tr.s, 720 + Math.random() * 480);
          tr.passed = false;
        }
      }
      if (tr.s > this.trackLength) {
        tr.container.visible = false;
        continue;
      }
      tr.container.visible = (tr.s > this.s - 20 && tr.s < this.s + 265);
      if (!tr.container.visible) continue;

      const ts = this.spline.sampleAt(tr.s, this._sTmp3);
      const tw = this._v1.copy(ts.pos).addScaledVector(ts.right, tr.lat);
      tr.container.position.copy(tw);
      tr.container.lookAt(this._v2.copy(tw).add(ts.tangent));
      if (tr.rig) animateVehicleRig(tr.rig, { wheelSpin: tr.spin });

      if (!inCountdown) {
        const ds = Math.abs(tr.s - this.s);
        const dl = Math.abs(tr.lat - this.lat);
        if (ds < 4.1 && dl < 1.9) {
          this.speed *= 0.48;
          this.integrity = Math.max(15, this.integrity - 16);
          this.shake = 0.55;
          tr.s += 60;
          this.fx3d?.spawn(pWorld.x, pWorld.y + 0.85, pWorld.z, { count: 20, color: '#f97316', speed: 11 });
          this.racingAudio?.playCrash();
        } else if (!tr.passed && tr.s < this.s - 4 && dl < 3.4 && this.speed > 44) {
          tr.passed = true;
          this.nearMisses++;
          this.nitro = Math.min(100, this.nitro + 14);
        }
      }
    }


    // Functional Track Hazards & Railway Crossings (Act III)
    if (this.actIdx === 2) {
      const uProg = this.s / this.trackLength;
      [0.24, 0.60].forEach((ru, idx) => {
        if (!this._railWarned[idx] && Math.abs(uProg - ru) < 0.006) {
          this._railWarned[idx] = true;
          this.shake = Math.max(this.shake, 0.22);
          this.fx3d?.spawn(pWorld.x, pWorld.y + 0.25, pWorld.z, { count: 6, color: '#facc15', speed: 7 });
        }
      });
    }
    for (const hz of this.hazards) {
      if (!hz.triggered && !inCountdown && Math.abs(hz.s - this.s) < 3.4 && Math.abs(hz.lat - this.lat) < 2.1) {
        hz.triggered = true;
        if (hz.type === 'oil') {
          this.vLat += (this.lat >= 0 ? -4.8 : 4.8);
          this.driftAngle += 0.22;
          this._showBanner('OIL SLICK! COUNTER-STEER!', 1.0);
          this.fx3d?.spawn(pWorld.x, pWorld.y + 0.2, pWorld.z, { count: 8, color: '#64748b', speed: 4 });
        } else {
          this.speed *= 0.86;
          this.integrity = Math.max(15, this.integrity - 4);
          this.shake = Math.max(this.shake, 0.35);
          hz.vx = (Math.random() - 0.5) * 8;
          hz.vy = 9;
          hz.vz = -10;
          this._showBanner('BARRIER HIT! -4% HULL', 0.9);
          this.fx3d?.spawn(pWorld.x, pWorld.y + 0.6, pWorld.z, { count: 10, color: '#f97316', speed: 9 });
        }
      } else if (hz.type === 'puddle') {
        if (hz.triggered) continue;
        if (this.speed > 36) {
          hz.triggered = true;
          this.vLat += (this.lat >= 0 ? -5.2 : 5.2);
          this.driftAngle += 0.24;
          this._showBanner('AQUAPLANE! COUNTER-STEER!', 1.0);
          this.fx3d?.spawn(pWorld.x, pWorld.y + 0.25, pWorld.z, { count: 12, color: '#bae6fd', speed: 7 });
        }
      } else if (hz.triggered && hz.type === 'cones' && hz.mesh.visible) {
        hz.vy -= 22 * dt;
        hz.mesh.position.x += hz.vx * dt;
        hz.mesh.position.y += hz.vy * dt;
        hz.mesh.position.z += hz.vz * dt;
        hz.mesh.rotation.x += 6 * dt;
        if (hz.mesh.position.y < -3) hz.mesh.visible = false;
      }
    }


    // Nitro / Integrity Pickup Tokens
    for (const tok of this.tokens) {
      if (!tok.active) continue;
      tok.mesh.rotation.y += 2.6 * dt;
      if (Math.abs(tok.s - this.s) < 4.2 && Math.abs(tok.lat - this.lat) < 2.4) {
        tok.active = false;
        tok.mesh.visible = false;
        this.tokensCollected++;
        this.nitro = Math.min(100, this.nitro + 32);
        this.integrity = Math.min(100, this.integrity + 12);
        this.fx3d?.spawn(pWorld.x, pWorld.y + 1.2, pWorld.z, { count: 16, color: '#facc15', speed: 10 });
        this.racingAudio?.playPickup();
      }
    }


    if (this.weather) {
      if (this.weather.points) this.weather.points.position.set(pWorld.x, pWorld.y, pWorld.z - 12);
      this.weather.update(dt, this.animTime);

      // Rear-tyre water spray wakes & dynamic storm lightning flashes (zero allocations)
      if (!inCountdown && this.speed > 34 && Math.random() < 0.45) {
        this.fx3d?.spawn(pWorld.x, pWorld.y + 0.15, pWorld.z, { count: 1, color: '#bae6fd', speed: 4, gravity: 4 });
      }
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = 5.2 + Math.random() * 4.5;
        this.lightningFlash = 0.22;
      }
      if (this.ctx3d?.sun) {
        if (this.lightningFlash > 0) {
          this.lightningFlash = Math.max(0, this.lightningFlash - dt);
          this.ctx3d.sun.intensity = this.biome.sunIntensity + (this.lightningFlash > 0.1 ? 3.2 : 1.1);
          if (this.ctx3d.scene?.fog) this.ctx3d.scene.fog.color.setHex(0x93c5fd);
        } else {
          this.ctx3d.sun.intensity = this.biome.sunIntensity;
          if (this.ctx3d.scene?.fog) this.ctx3d.scene.fog.color.setHex(this.biome.fogColor);
        }
      }
    }

    // 6-Mode Tuned Hero Camera System (CHASE 6.2m/2.3m, SWIVEL, FAR, HOOD, BUMPER, COCKPIT)
    const cam = this.ctx3d.camera;
    const speedRatio = Math.min(1.25, this.speed / maxSpd);
    const baseFov = camMode === 'BUMPER' ? 78 : (camMode === 'COCKPIT' ? 72 : (camMode === 'HOOD' ? 74 : 64));
    const targetFov = baseFov + speedRatio * 14 + (boosting ? 5.5 : 0);
    cam.fov += (targetFov - cam.fov) * Math.min(1, dt * 6);
    cam.updateProjectionMatrix();

    const desiredCam = this._desCam;
    const desiredLook = this._desLook;
    if (camMode === 'COCKPIT') {
      desiredCam.copy(pWorld).addScaledVector(carSample.tangent, 0.05).y += 1.18;
      desiredLook.copy(pWorld).addScaledVector(carSample.tangent, 38).addScaledVector(carSample.right, -this.driftAngle * 6).y += 1.08;
    } else if (camMode === 'BUMPER') {
      desiredCam.copy(pWorld).addScaledVector(carSample.tangent, 2.35).y += 0.62;
      desiredLook.copy(pWorld).addScaledVector(carSample.tangent, 42).y += 0.68;
    } else if (camMode === 'HOOD') {
      desiredCam.copy(pWorld).addScaledVector(carSample.tangent, 1.4).y += 1.18;
      desiredLook.copy(pWorld).addScaledVector(carSample.tangent, 40).y += 1.0;
    } else if (camMode === 'FAR') {
      desiredCam.copy(pWorld).addScaledVector(carSample.tangent, -10.4).y += 4.1;
      desiredLook.copy(pWorld).addScaledVector(carSample.tangent, 24).y += 1.3;
    } else if (camMode === 'SWIVEL') {
      const swivelLat = -this.driftAngle * 4.8 - steer * 1.1;
      desiredCam.copy(pWorld).addScaledVector(carSample.tangent, -6.4).addScaledVector(carSample.right, swivelLat).y += 2.4;
      desiredLook.copy(pWorld).addScaledVector(carSample.tangent, 22).addScaledVector(carSample.right, steer * 1.4).y += 1.1;
    } else {
      // Flagship Hero CHASE (~6.2m back, ~2.3m height)
      desiredCam.copy(pWorld).addScaledVector(carSample.tangent, -6.2).y += 2.3;
      desiredLook.copy(pWorld).addScaledVector(carSample.tangent, 22).y += 1.12;
    }

    const immediateCam = camMode === 'COCKPIT' || camMode === 'BUMPER' || camMode === 'HOOD';
    this.camPos.lerp(desiredCam, immediateCam ? 1 : Math.min(1, dt * 11));
    this.camLook.lerp(desiredLook, immediateCam ? 1 : Math.min(1, dt * 13));
    cam.position.copy(this.camPos);
    if (this.shake > 0) {
      cam.position.x += (Math.random() - 0.5) * this.shake;
      cam.position.y += (Math.random() - 0.5) * this.shake * 0.55;
      this.shake = Math.max(0, this.shake - dt * 1.9);
    }
    cam.lookAt(this.camLook);

    // WebAudio engine + surface sound
    this.racingAudio?.update({
      speedRatio,
      rpmRatio: rpmNorm,
      braking: brake,
      drifting: isSliding,
      boosting,
      rain: this.biome.rain
    });

    if (!inCountdown) this.timeLeft -= dt;
    const position = aheadCount + 1;
    const totalRacers = this.rivals.length + 1;
    const progress = this.s / this.trackLength;
    const totalScore = Math.round(this.s * 0.55 + this.tokensCollected * 150 + this.nearMisses * 100 + (position === 1 ? 450 : 0));
    this.reportScore(totalScore);

    const gapMeters = Math.round(leaderS - this.s);
    const gapText = this.stageSpec?.isBoss
      ? (position === 1 ? 'BOSS LEAD' : `BOSS -${gapMeters}M`)
      : (position === 1 ? 'P1 LEAD' : `-${gapMeters}M`);
    const windTag = Math.abs(this.crosswindForce) > 0.4 ? ` • CROSSWIND ${this.crosswindForce > 0 ? '→' : '←'}` : '';
    let objText = `NEAR MISSES: ${this.nearMisses} • ${Math.round(progress * 100)}%`;
    if (this.stageSpec?.mode === 'DRIFT') {
      objText = `DRIFT: ${Math.round(this.totalDriftScore)} / ${this.stageSpec.driftTarget} • ${Math.round(progress * 100)}%`;
    } else if (this.stageSpec?.mode === 'NEARMISS') {
      objText = `NEAR MISSES: ${this.nearMisses} / ${this.stageSpec.nearMissTarget} • ${Math.round(progress * 100)}%`;
    } else if (this.stageSpec?.mode === 'SURVIVAL') {
      objText = `HULL: ${Math.round(this.integrity)}% (MIN ${this.stageSpec.minHull}%) • ${Math.round(progress * 100)}%`;
    } else if (this.stageSpec?.isBoss) {
      objText = `1V1 DUEL • ${(this.stageSpec.bossName || 'BOSS').toUpperCase()} • ${Math.round(progress * 100)}%`;
    }

    this._lastHudState = {
      zone: this.biome.name,
      stageLabel: `STAGE ${this.level} / 30 • ${this.stageSpec?.title || 'VELOCITY'}`,
      posText: `${position}${position === 1 ? 'st' : (position === 2 ? 'nd' : (position === 3 ? 'rd' : 'th'))} / ${totalRacers}`,
      gapText,
      timeLeft: this.timeLeft,
      metaText: `${this.tuneMode} • ${this.biome.weather}${this.drafting ? ' • DRAFT' : ''}${windTag}`,
      progress,
      objectiveText: objText,
      speedKmh: kmh,
      rpmRatio: rpmNorm,
      gear: String(this.gear),
      nitro: this.nitro,
      tokens: this.tokensCollected,
      camName: camMode,
      hp: this.integrity,
      driftScore: this.driftScore,
      driftMult: this.driftMult,
      countdownText,
      countdownColor,
      banner: this.paused ? 'PAUSED — PRESS P TO RESUME' : this.bannerMsg,
      playerXZ: { x: pWorld.x, z: pWorld.z },
      rivalXZs: this.rivals.map((r) => ({ x: r.container.position.x, z: r.container.position.z }))
    };

    if (this.s >= this.trackLength) {
      if ((this.stageSpec?.isBoss && position !== 1) || (this.stageSpec?.mode === 'SURVIVAL' && this.integrity < (this.stageSpec.minHull || 65))) {
        this.failGame();
      } else {
        this.racingAudio?.playVictory();
        const metBonus = (this.stageSpec?.mode === 'DRIFT' && this.totalDriftScore < (this.stageSpec.driftTarget || 0))
          || (this.stageSpec?.mode === 'NEARMISS' && this.nearMisses < (this.stageSpec.nearMissTarget || 0));
        const stars = position === 1 ? (metBonus ? 2 : 3) : (position <= 3 ? 2 : 1);
        this._awardStageProgression(stars);
        this.finishStage(stars);
      }
    } else if (this.timeLeft <= 0) {
      this.failGame();
    }
  }

  _awardStageProgression(stars = 3) {
    if (this._stageRewarded) return;
    this._stageRewarded = true;
    if (!this.garage) this.garage = this._loadGarageState();
    const reward = 250 + this.level * 25 + stars * 100 + (this.stageSpec?.isBoss ? 600 : 0);
    this.garage.credits += reward;
    this.garage.highestStage = Math.max(this.garage.highestStage || 1, Math.min(30, this.level + 1));
    const prevStars = this.garage.stageStars[this.level] || 0;
    this.garage.stageStars[this.level] = Math.max(prevStars, stars);
    for (const c of GARAGE_CARS) {
      if (this.level >= c.unlockStage && !this.garage.unlockedCars.includes(c.id)) {
        this.garage.unlockedCars.push(c.id);
      }
    }
    this._saveGarageState();
  }

  _toggleGarage() {
    if (this.ended) return;
    if (this.garageOpen) {
      this._closeGarage();
      return;
    }
    this.garageOpen = true;
    this.paused = true;
    this._silentPause = true;
    this._renderGarageModal();
  }

  _closeGarage() {
    this.garageOpen = false;
    this._silentPause = false;
    this.paused = false;
    this.lastTs = performance.now();
    if (this.garageEl) {
      this.garageEl.remove();
      this.garageEl = null;
    }
  }

  _renderGarageModal() {
    const parent = this.canvas?.parentElement || document.body;
    if (this.garageEl) this.garageEl.remove();
    const g = this.garage || this._loadGarageState();
    this.garage = g;
    const unlockedCap = this._getUnlockedStageCap();
    const compact = (parent.clientWidth || window.innerWidth) < 560;

    const modal = document.createElement('div');
    modal.className = 'va-rac001-garage';
    modal.style.cssText = `position:absolute;inset:0;z-index:40;background:rgba(7,10,18,0.94);display:flex;align-items:flex-start;justify-content:center;padding:${compact ? '10px' : '16px'};font-family:"Inter",system-ui,sans-serif;color:#f8fafc;overflow-y:auto;-webkit-overflow-scrolling:touch;`;

    const carCards = GARAGE_CARS.map((c) => {
      const owned = g.unlockedCars.includes(c.id);
      const eq = g.selectedCar === c.id;
      const canBuy = !owned && g.credits >= c.cost;
      const border = eq ? '#38bdf8' : (owned ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.1)');
      const btnText = eq ? 'EQUIPPED' : (owned ? 'EQUIP' : `BUY ${c.cost} CR`);
      return `<div style="background:rgba(15,23,42,0.9);border:1.5px solid ${border};border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:4px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span style="font-weight:800;font-size:13px;color:${eq ? '#38bdf8' : '#f8fafc'};">${c.name}</span>
          <span style="font-size:10px;color:#94a3b8;">${c.variant.toUpperCase()}</span>
        </div>
        <div style="font-size:10px;color:#cbd5e1;">${c.desc}</div>
        <div style="font-size:10px;color:#fbbf24;margin-top:2px;">SPD ${Math.round(c.topSpeed * 100)} • ACC ${Math.round(c.accel * 100)} • GRP ${Math.round(c.grip * 100)}</div>
        <button type="button" data-car="${c.id}" style="margin-top:4px;padding:5px 8px;border-radius:7px;border:none;font-size:11px;font-weight:800;cursor:${eq || (!owned && !canBuy) ? 'default' : 'pointer'};background:${eq ? '#0284c7' : (owned ? '#334155' : (canBuy ? '#f59e0b' : '#1e293b'))};color:${canBuy && !owned ? '#09090b' : '#f8fafc'};">${btnText}</button>
      </div>`;
    }).join('');

    const liveryBtns = GARAGE_LIVERIES.map((l) => {
      const owned = g.unlockedLiveries.includes(l.id);
      const eq = g.selectedLivery === l.id;
      return `<button type="button" data-livery="${l.id}" style="display:flex;align-items:center;gap:6px;padding:6px 10px;border-radius:8px;border:1.5px solid ${eq ? '#38bdf8' : 'rgba(255,255,255,0.16)'};background:rgba(15,23,42,0.9);color:#f8fafc;font-size:11px;font-weight:700;cursor:pointer;">
        <span style="width:12px;height:12px;border-radius:50%;background:${l.css};display:inline-block;"></span>
        <span>${l.name}${owned ? '' : ` (${l.cost} CR)`}</span>
      </button>`;
    }).join('');

    const upgRows = UPGRADE_SPECS.map((u) => {
      const lv = g.upgrades[u.key] || 0;
      const maxed = lv >= 3;
      const cost = maxed ? 0 : u.costs[lv];
      const canBuy = !maxed && g.credits >= cost;
      return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;background:rgba(15,23,42,0.85);border:1px solid rgba(255,255,255,0.12);border-radius:9px;padding:8px 10px;">
        <div>
          <div style="font-size:12px;font-weight:800;">${u.label} <span style="color:#38bdf8;">LV ${lv}/3</span></div>
          <div style="font-size:10px;color:#94a3b8;">${u.desc}</div>
        </div>
        <button type="button" data-upg="${u.key}" style="padding:5px 10px;border-radius:7px;border:none;font-size:11px;font-weight:800;cursor:${canBuy ? 'pointer' : 'default'};background:${maxed ? '#10b981' : (canBuy ? '#38bdf8' : '#1e293b')};color:${maxed || canBuy ? '#09090b' : '#64748b'};">${maxed ? 'MAX' : `${cost} CR`}</button>
      </div>`;
    }).join('');

    const stageBtns = Array.from({ length: 30 }, (_, idx) => {
      const st = idx + 1;
      const isBoss = st % 5 === 0;
      const active = st === this.level;
      const locked = st > unlockedCap;
      const label = isBoss ? `B${st}` : `${st}`;
      return `<button type="button" data-stage="${st}" ${locked ? 'disabled' : ''} style="min-height:36px;padding:6px 4px;border-radius:7px;border:1px solid ${active ? '#38bdf8' : (locked ? 'rgba(255,255,255,0.06)' : (isBoss ? 'rgba(250,204,21,0.5)' : 'rgba(255,255,255,0.14)'))};background:${active ? '#0284c7' : (locked ? 'rgba(15,23,42,0.4)' : (isBoss ? 'rgba(250,204,21,0.12)' : 'rgba(15,23,42,0.85)'))};color:${locked ? '#475569' : (isBoss ? '#facc15' : '#f8fafc')};font-size:${compact ? '11px' : '10px'};font-weight:800;cursor:${locked ? 'not-allowed' : 'pointer'};touch-action:manipulation;">${locked ? `${label} 🔒` : label}</button>`;
    }).join('');

    modal.innerHTML = `<div style="width:min(840px,100%);margin:auto;background:rgba(10,14,26,0.98);border:1.5px solid rgba(56,189,248,0.4);border-radius:16px;padding:${compact ? '14px' : '18px'};display:flex;flex-direction:column;gap:${compact ? '12px' : '14px'};">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <div>
          <div style="font-size:${compact ? '15px' : '18px'};font-weight:900;letter-spacing:0.04em;color:#38bdf8;">SYNDICATE GARAGE & STAGE SELECT</div>
          <div style="font-size:11px;color:#94a3b8;">Local Progression Saved • Unlocked Stages: 1–${unlockedCap}</div>
        </div>
        <div style="display:flex;align-items:center;gap:10px;">
          <div style="background:rgba(250,204,21,0.14);border:1px solid rgba(250,204,21,0.45);color:#facc15;padding:5px 12px;border-radius:99px;font-size:12px;font-weight:900;">${g.credits} CR</div>
          <button type="button" class="rg-close" style="min-height:36px;background:#38bdf8;color:#09090b;border:none;border-radius:8px;padding:7px 14px;font-size:12px;font-weight:900;cursor:pointer;touch-action:manipulation;">RACE NOW [G]</button>
        </div>
      </div>

      <div>
        <div style="font-size:11px;font-weight:800;color:#ffb36d;letter-spacing:0.06em;margin-bottom:6px;">VEHICLES</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(${compact ? '145px' : '175px'},1fr));gap:8px;">${carCards}</div>
      </div>

      <div>
        <div style="font-size:11px;font-weight:800;color:#ffb36d;letter-spacing:0.06em;margin-bottom:6px;">LIVERIES</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">${liveryBtns}</div>
      </div>

      <div>
        <div style="font-size:11px;font-weight:800;color:#ffb36d;letter-spacing:0.06em;margin-bottom:6px;">PERFORMANCE UPGRADES</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(${compact ? '210px' : '240px'},1fr));gap:8px;">${upgRows}</div>
      </div>

      <div>
        <div style="font-size:11px;font-weight:800;color:#ffb36d;letter-spacing:0.06em;margin-bottom:6px;">STAGE SELECT (ACTS I–VI • B = BOSS DUEL)</div>
        <div style="display:grid;grid-template-columns:repeat(${compact ? 5 : 10},minmax(0,1fr));gap:5px;">${stageBtns}</div>
      </div>
    </div>`;

    modal.querySelector('.rg-close')?.addEventListener('click', () => this._closeGarage());

    modal.querySelectorAll('[data-car]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-car');
        const spec = GARAGE_CARS.find((c) => c.id === id);
        if (!spec) return;
        if (g.unlockedCars.includes(id)) {
          g.selectedCar = id;
          this._saveGarageState();
          this._spawnPlayerCarMesh();
          this._renderGarageModal();
        } else if (g.credits >= spec.cost) {
          g.credits -= spec.cost;
          g.unlockedCars.push(id);
          g.selectedCar = id;
          this._saveGarageState();
          this._spawnPlayerCarMesh();
          this._renderGarageModal();
        }
      });
    });

    modal.querySelectorAll('[data-livery]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-livery');
        const liv = GARAGE_LIVERIES.find((l) => l.id === id);
        if (!liv) return;
        if (g.unlockedLiveries.includes(id)) {
          g.selectedLivery = id;
          this._saveGarageState();
          this._spawnPlayerCarMesh();
          this._renderGarageModal();
        } else if (g.credits >= liv.cost) {
          g.credits -= liv.cost;
          g.unlockedLiveries.push(id);
          g.selectedLivery = id;
          this._saveGarageState();
          this._spawnPlayerCarMesh();
          this._renderGarageModal();
        }
      });
    });

    modal.querySelectorAll('[data-upg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-upg');
        const spec = UPGRADE_SPECS.find((u) => u.key === key);
        if (!spec) return;
        const lv = g.upgrades[key] || 0;
        if (lv >= 3) return;
        const cost = spec.costs[lv];
        if (g.credits >= cost) {
          g.credits -= cost;
          g.upgrades[key] = lv + 1;
          this._saveGarageState();
          this._renderGarageModal();
        }
      });
    });

    modal.querySelectorAll('[data-stage]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const st = Number(btn.getAttribute('data-stage'));
        if (!Number.isFinite(st) || st < 1 || st > 30 || st > unlockedCap) return;
        this._closeGarage();
        this.setLevel(st, this.profile);
        this.restart();
      });
    });

    parent.appendChild(modal);
    this.garageEl = modal;
  }

  renderHud() {
    if (this.garageOpen && this.input?.consumePress('KeyG')) {
      this._closeGarage();
    }
    if (!this.racingHud) return;
    if (this.paused) this.racingAudio?.update({ speedRatio: 0, rpmRatio: 0.15 });
    this.racingHud.update({
      ...(this._lastHudState || { zone: this.biome?.name || 'MARINE PROMENADE', stageLabel: `STAGE ${this.level} / 30` }),
      banner: this._silentPause ? '' : (this.paused ? 'PAUSED — PRESS P TO RESUME' : (this.bannerMsg || ''))
    });
  }

  teardownScene() {
    if (this.garageEl) {
      this.garageEl.remove();
      this.garageEl = null;
    }
    this.garageOpen = false;
    this.racingAudio?.stop();
    this.racingAudio = null;
    this.racingHud?.destroy();
    this.racingHud = null;
    super.teardownScene();
  }
}
