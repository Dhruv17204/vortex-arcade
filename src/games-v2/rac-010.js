import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import {
  SplineTrack,
  createStageSplinePoints,
  buildSplineRoadMeshes,
  updateSplineOcean
} from '../shared/v2/racing-spline.js';
import {
  createGltfVehicle,
  createCockpitRig,
  animateVehicleRig,
  loadCachedGLTF,
  loadCachedTexture,
  preloadGlbBatch
} from '../shared/v2/racing-assets.js';
import { RacingHud } from '../shared/v2/racing-hud.js';
import { RacingAudioEngine } from '../shared/v2/racing-audio.js';
import { createWeatherSystem } from '../shared/v2/aaa-3d-assets.js';

const DISTRICTS = [
  {
    name: 'MORNING MIDTOWN',
    bg: 0x1e3a5f,
    fogColor: 0x7dd3fc,
    fogDensity: 0.0028,
    skyColor: 0xbae6fd,
    groundColor: 0x334155,
    sunColor: 0xfef08a,
    rain: false,
    neon: false
  },
  {
    name: 'RAIL PLAZA',
    bg: 0x1e293b,
    fogColor: 0x64748b,
    fogDensity: 0.0034,
    skyColor: 0x94a3b8,
    groundColor: 0x1e293b,
    sunColor: 0xe2e8f0,
    rain: false,
    neon: false
  },
  {
    name: 'RIVERFRONT DRAWBRIDGE',
    bg: 0x2c1b2e,
    fogColor: 0xfb923c,
    fogDensity: 0.0032,
    skyColor: 0xfdba74,
    groundColor: 0x1e293b,
    sunColor: 0xfde047,
    rain: false,
    neon: false
  },
  {
    name: 'OLD MARKET ALLEYS',
    bg: 0x1f2436,
    fogColor: 0x475569,
    fogDensity: 0.0038,
    skyColor: 0x64748b,
    groundColor: 0x27272a,
    sunColor: 0xfbbf24,
    rain: false,
    neon: true
  },
  {
    name: 'RAINY DOWNTOWN',
    bg: 0x0f172a,
    fogColor: 0x1e293b,
    fogDensity: 0.0046,
    skyColor: 0x334155,
    groundColor: 0x0f172a,
    sunColor: 0x93c5fd,
    rain: true,
    neon: true
  },
  {
    name: 'NEON OPERA DISTRICT',
    bg: 0x070914,
    fogColor: 0x1e1b4b,
    fogDensity: 0.0042,
    skyColor: 0x312e81,
    groundColor: 0x090d16,
    sunColor: 0x38bdf8,
    rain: false,
    neon: true
  }
];

const STAGE_MODES = [
  { id: 'dispatch', label: 'STANDARD DISPATCH', patienceMult: 1.0, trafficMult: 1.0, alleyCount: 2, bridgeCount: 1 },
  { id: 'vip', label: 'VIP PATIENCE SPRINT', patienceMult: 1.38, trafficMult: 1.05, alleyCount: 2, bridgeCount: 1 },
  { id: 'drift', label: 'DRIFT FARE TRIAL', patienceMult: 1.05, trafficMult: 0.95, alleyCount: 2, bridgeCount: 1 },
  { id: 'nearmiss', label: 'NEAR-MISS RUSH', patienceMult: 1.1, trafficMult: 1.3, alleyCount: 2, bridgeCount: 1 },
  { id: 'alley', label: 'ALLEY TIME ATTACK', patienceMult: 1.15, trafficMult: 1.1, alleyCount: 3, bridgeCount: 1 },
  { id: 'drawbridge', label: 'DRAWBRIDGE SURVIVAL', patienceMult: 1.12, trafficMult: 1.1, alleyCount: 2, bridgeCount: 2 }
];

const BOSS_NAMES = [
  "REX 'APEX' VANCE",
  "KAI 'DRIFT' SATO",
  "NOVA 'TURBO' CRUZ",
  "DANTE 'METRO' COLE",
  "VALKYRIE 'NIGHT' ZHAO",
  "TITAN 'CROWN' MERCER"
];

const TRAFFIC_CLASSES = [
  { kind: 'sedan', model: 'cars/sedan-sports.glb', scale: 1.68, colors: [0x94a3b8, 0x3b82f6, 0x10b981, 0xe2e8f0], speedMul: 1.0, halfLen: 2.3 },
  { kind: 'suv', model: 'cars/suv-luxury.glb', scale: 1.72, colors: [0x475569, 0x1e293b, 0x78350f, 0x64748b], speedMul: 0.92, halfLen: 2.5 },
  { kind: 'hatch', model: 'cars/hatchback-sports.glb', scale: 1.66, colors: [0xef4444, 0xf97316, 0x06b6d4, 0xa855f7], speedMul: 1.05, halfLen: 2.1 },
  { kind: 'cab', model: 'cars/taxi.glb', scale: 1.68, colors: [0xfacc15], speedMul: 1.04, halfLen: 2.3 },
  { kind: 'bus', model: 'cars/truck.glb', scale: 1.85, colors: [0xdc2626, 0x0284c7, 0x059669], speedMul: 1.26, halfLen: 3.3 }
];

const CAM_MODES = ['CHASE', 'HOOD', 'COCKPIT'];

export class MetroDriverRushDispatch extends BaseThreeGame {
  getControls() {
    return 'W/S or Up/Down: Drive/Brake • A/D or Left/Right: Steer • Space: Drift • Shift: Nitro • C: Camera • P: Pause • R: Restart';
  }

  getSceneOptions() {
    const lvl = Math.max(1, Math.min(30, this.level || 1));
    const d = DISTRICTS[(lvl - 1) % DISTRICTS.length];
    return {
      bg: d.bg,
      fogColor: d.fogColor,
      fogDensity: d.fogDensity,
      skyColor: d.skyColor,
      groundColor: d.groundColor,
      sunColor: d.sunColor
    };
  }

  _buildStageConfig() {
    const lvl = Math.max(1, Math.min(30, this.level || 1));
    const districtIdx = (lvl - 1) % DISTRICTS.length;
    const district = DISTRICTS[districtIdx];
    const mode = STAGE_MODES[(lvl - 1) % STAGE_MODES.length];
    const isBossStage = lvl % 5 === 0;
    const bossIndex = Math.floor(lvl / 5) - 1;
    const bossName = isBossStage ? BOSS_NAMES[bossIndex % BOSS_NAMES.length] : null;

    const trackLength = 1600 + (lvl - 1) * 90; // 1600m (lvl 1) -> 4210m (lvl 30)
    const targetFares = 3 + Math.floor((lvl - 1) * 0.28); // 3 (lvl 1) -> 11 (lvl 30)
    const trafficCount = Math.round((14 + Math.floor(lvl * 0.82)) * mode.trafficMult);
    const maxSpeed = 62 + lvl * 0.65; // ~62.6 -> 81.5 m/s
    const patienceDrain = (2.8 + lvl * 0.15) * mode.patienceMult;
    const shiftTime = Math.round(78 + targetFares * 8.5 - lvl * 0.25);
    const bridgeCount = lvl >= 18 ? Math.max(2, mode.bridgeCount) : mode.bridgeCount;
    const bridgePeriod = Math.max(7.5, 13.5 - lvl * 0.16);
    const alleyCount = lvl >= 12 ? Math.max(3, mode.alleyCount) : mode.alleyCount;

    return {
      lvl,
      districtIdx,
      district,
      mode,
      isBossStage,
      bossName,
      trackLength,
      targetFares,
      trafficCount,
      maxSpeed,
      patienceDrain,
      shiftTime,
      bridgeCount,
      bridgePeriod,
      alleyCount
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this._disposed = false;
    this.cfg = this._buildStageConfig();

    // Replace BaseThreeGame default overlay HUD with RacingHud
    if (this.hud) {
      this.hud.destroy();
      this.hud = null;
    }

    // Driving & dispatch state
    this.s = 28;
    this.lat = 0;
    this.speed = 0;
    this.vy = 0;
    this.airY = 0;
    this.steerAngle = 0;
    this.slipAngle = 0;
    this.wheelSpin = 0;
    this.drifting = false;
    this.driftTime = 0;
    this.driftScore = 0;
    this.driftMult = 1;
    this.nitro = 100;
    this.boosting = false;
    this.hull = 100;
    this.camIdx = 0;
    this.shakeTime = 0;
    this.hitCooldown = 0;
    this.plungeDepth = 0;

    // Fare & dispatch state
    this.faresDelivered = 0;
    this.targetFares = this.cfg.targetFares;
    this.hasPassenger = false;
    this.patience = 100;
    this.combo = 1;
    this.timeLeft = this.cfg.shiftTime;
    this.nearMissCount = 0;
    this.tokens = 0;
    this.animTime = 0;
    this.bannerText = '';
    this.bannerTimer = 0;

    // Preload CC0 textures & models in background
    preloadGlbBatch([
      'cars/taxi.glb',
      'cars/sedan-sports.glb',
      'cars/suv-luxury.glb',
      'cars/hatchback-sports.glb',
      'cars/truck.glb',
      'city/skyscraper-a.glb',
      'city/skyscraper-b.glb',
      'city/skyscraper-c.glb',
      'city/skyscraper-d.glb',
      'city/building-a.glb',
      'city/bridge-pillar-wide.glb',
      'city/light-curved.glb',
      'racing/lightPostModern.glb',
      'racing/billboard.glb',
      'racing/overhead.glb'
    ]);
    loadCachedTexture('asphalt_diff_1k.jpg', { isColor: true, repeatX: 2, repeatY: 60 });
    loadCachedTexture('asphalt_nor_1k.jpg', { isColor: false, repeatX: 2, repeatY: 60 });
    loadCachedTexture('asphalt_rough_1k.jpg', { isColor: false, repeatX: 2, repeatY: 60 });

    // Build curved spline track
    const pts = createStageSplinePoints(this.cfg.lvl, this.cfg.trackLength);
    this.roadWidth = 16.0;
    this.halfWidth = this.roadWidth * 0.5;
    this.spline = new SplineTrack(pts, { roadWidth: this.roadWidth, segments: 340 });

    const bridgeStart = 0.42;
    const bridgeEnd = 0.54;
    this.roadEnv = buildSplineRoadMeshes(scene, this.spline, {
      isRain: this.cfg.district.rain,
      bridgeStart,
      bridgeEnd,
      tunnelStart: 0.78,
      tunnelEnd: 0.85,
      districtLabel: `${this.cfg.district.name} • STAGE ${this.cfg.lvl}`,
      actIdx: this.cfg.districtIdx
    });

    // Dedicated painted red/amber Bus Lane along right edge
    this._buildBusLaneOverlay(scene);

    // Shortcut Alleys
    this._buildShortcutAlleys(scene);

    // Timed Riverfront Drawbridges
    this._buildDrawbridges(scene);

    // Rush-Hour Intersections with traffic lights
    this._buildIntersections(scene);

    // Weather system for Rainy Downtown or night embers/mist
    this.weather = null;
    if (this.cfg.district.rain) {
      this.weather = createWeatherSystem(scene, { type: 'rain', count: 280, area: 60 });
    }

    // Active pickup / drop-off beacon + directional ground chevrons
    this._buildZoneMarkers(scene);
    this.spawnNextZone();

    // Player Taxi rig (CC0 taxi.glb + cockpit + medallion + nitro flames)
    this.player = new THREE.Group();
    scene.add(this.player);
    this._initPlayerTaxi();

    // Multi-class Traffic & AI Rivals
    this.traffic = [];
    this._initTraffic(scene);

    this.rivals = [];
    this._initRivals(scene);

    // Populate CC0 city skyline & roadside props asynchronously
    this._populateCityProps(scene);

    // Audio & RacingHud
    this.audio = new RacingAudioEngine(this.sound, { vehicleClass: 'hypercar' });
    this.racingHud = new RacingHud(this.canvas, {
      onCameraSwitch: () => this._cycleCamera(),
      onToggleMute: () => {
        if (this.sound?.toggleMute) return this.sound.toggleMute();
        if (this.audio) {
          this.audio.muted = !this.audio.muted;
          return this.audio.muted;
        }
        return false;
      },
      showMinimap: true
    });
    this.racingHud.setMinimapSpline(this.spline.getMinimapPoints(56));

    // Initial camera placement
    const s0 = this.spline.sampleAt(this.s);
    camera.position.copy(s0.pos).addScaledVector(s0.tangent, -10).add(new THREE.Vector3(0, 5.2, 0));
    camera.lookAt(s0.pos.clone().addScaledVector(s0.tangent, 18));

    this._showBanner(`STAGE ${this.cfg.lvl}: ${this.cfg.mode.label}`, 2.6);
  }

  _buildBusLaneOverlay(scene) {
    const N = this.spline.segments;
    const pos = [];
    const idx = [];
    const inner = this.halfWidth - 3.6;
    const outer = this.halfWidth - 0.35;
    let v = 0;
    for (let i = 0; i < N; i++) {
      const s0 = this.spline.samples[i];
      const s1 = this.spline.samples[i + 1];
      const p0L = s0.pos.clone().addScaledVector(s0.right, inner);
      const p0R = s0.pos.clone().addScaledVector(s0.right, outer);
      const p1L = s1.pos.clone().addScaledVector(s1.right, inner);
      const p1R = s1.pos.clone().addScaledVector(s1.right, outer);
      pos.push(
        p0L.x, p0L.y + 0.028, p0L.z,
        p0R.x, p0R.y + 0.028, p0R.z,
        p1L.x, p1L.y + 0.028, p1L.z,
        p1R.x, p1R.y + 0.028, p1R.z
      );
      idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
      v += 4;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mat = new THREE.MeshBasicMaterial({
      color: 0xb91c1c,
      transparent: true,
      opacity: 0.42,
      depthWrite: false
    });
    scene.add(new THREE.Mesh(geo, mat));
  }

  _buildShortcutAlleys(scene) {
    this.alleys = [];
    const count = this.cfg.alleyCount;
    const span = this.spline.totalLength;
    for (let i = 0; i < count; i++) {
      const t = 0.16 + (i / count) * 0.64;
      const startS = span * t;
      const side = i % 2 === 0 ? -1 : 1;
      const cutMeters = 155 + (i % 2) * 55 + Math.min(40, this.cfg.lvl * 1.5);
      const sample = this.spline.sampleAt(startS);

      const gate = new THREE.Group();
      gate.position.copy(sample.pos).addScaledVector(sample.right, side * (this.halfWidth + 2.2));
      const yaw = Math.atan2(sample.tangent.x, sample.tangent.z);
      gate.rotation.y = yaw;

      const archMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        emissive: 0x84cc16,
        emissiveIntensity: 0.9
      });
      const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.2, 0.45), archMat);
      pillarL.position.set(-2.1, 2.1, 0);
      const pillarR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.2, 0.45), archMat);
      pillarR.position.set(2.1, 2.1, 0);
      const header = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.7, 0.5), archMat);
      header.position.set(0, 4.3, 0);
      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(4.6, 26),
        new THREE.MeshBasicMaterial({ color: 0x84cc16, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(0, 0.08, 10);
      gate.add(pillarL, pillarR, header, floor);
      scene.add(gate);

      this.alleys.push({
        startS,
        side,
        cutMeters,
        triggered: false,
        gate
      });
    }
  }

  _buildDrawbridges(scene) {
    this.drawbridges = [];
    const count = this.cfg.bridgeCount;
    const span = this.spline.totalLength;
    for (let i = 0; i < count; i++) {
      const frac = count === 1 ? 0.48 : (i === 0 ? 0.36 : 0.68);
      const centerS = span * frac;
      const sample = this.spline.sampleAt(centerS);
      const yaw = Math.atan2(sample.tangent.x, sample.tangent.z);

      const bridgeGroup = new THREE.Group();
      bridgeGroup.position.copy(sample.pos);
      bridgeGroup.rotation.y = yaw;

      const deckMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.45, roughness: 0.55 });
      const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });

      // Near & far hinged leaves
      const nearPivot = new THREE.Group();
      nearPivot.position.set(0, 0.12, -11);
      const nearLeaf = new THREE.Mesh(new THREE.BoxGeometry(this.roadWidth * 0.92, 0.45, 11), deckMat);
      nearLeaf.position.set(0, 0, 5.5);
      const nearStripe = new THREE.Mesh(new THREE.BoxGeometry(this.roadWidth * 0.92, 0.48, 0.6), stripeMat);
      nearStripe.position.set(0, 0.02, 10.6);
      nearPivot.add(nearLeaf, nearStripe);

      const farPivot = new THREE.Group();
      farPivot.position.set(0, 0.12, 11);
      const farLeaf = new THREE.Mesh(new THREE.BoxGeometry(this.roadWidth * 0.92, 0.45, 11), deckMat);
      farLeaf.position.set(0, 0, -5.5);
      const farStripe = new THREE.Mesh(new THREE.BoxGeometry(this.roadWidth * 0.92, 0.48, 0.6), stripeMat);
      farStripe.position.set(0, 0.02, -10.6);
      farPivot.add(farLeaf, farStripe);

      // Amber warning beacons on bridge towers
      const beaconMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
      const beacons = [];
      for (const sx of [-this.halfWidth - 0.6, this.halfWidth + 0.6]) {
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.6, 5.2, 0.6),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.4 })
        );
        post.position.set(sx, 2.6, -11);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), beaconMat.clone());
        bulb.position.set(sx, 5.4, -11);
        bridgeGroup.add(post, bulb);
        beacons.push(bulb);
      }

      bridgeGroup.add(nearPivot, farPivot);
      scene.add(bridgeGroup);

      this.drawbridges.push({
        centerS,
        halfGap: 11,
        nearPivot,
        farPivot,
        beacons,
        phaseOffset: i * 3.1,
        openRatio: 0,
        jumped: false
      });
    }
  }

  _buildIntersections(scene) {
    this.intersections = [];
    const count = 4 + Math.min(3, Math.floor(this.cfg.lvl / 8));
    const span = this.spline.totalLength;
    for (let i = 0; i < count; i++) {
      const s = span * (0.14 + (i / count) * 0.72);
      const sample = this.spline.sampleAt(s);
      const yaw = Math.atan2(sample.tangent.x, sample.tangent.z);

      const g = new THREE.Group();
      g.position.copy(sample.pos);
      g.rotation.y = yaw;

      // Cross-road & crosswalk stripes
      const crossRoad = new THREE.Mesh(
        new THREE.PlaneGeometry(54, 10),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 })
      );
      crossRoad.rotation.x = -Math.PI / 2;
      crossRoad.position.y = 0.015;
      g.add(crossRoad);

      const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.85 });
      for (let x = -6; x <= 6; x += 2) {
        const st = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.4), stripeMat);
        st.rotation.x = -Math.PI / 2;
        st.position.set(x, 0.04, -5.5);
        g.add(st);
      }

      // Signal gantry & glowing light bulb
      const gantryMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.35 });
      const bar = new THREE.Mesh(new THREE.BoxGeometry(this.roadWidth + 1.5, 0.35, 0.35), gantryMat);
      bar.position.set(0, 5.6, -5.5);
      const lightBulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0x22c55e })
      );
      lightBulb.position.set(0, 5.3, -5.2);
      g.add(bar, lightBulb);
      scene.add(g);

      this.intersections.push({
        s,
        lightBulb,
        phaseOffset: i * 2.4,
        state: 'GREEN',
        scored: false
      });
    }
  }

  _buildZoneMarkers(scene) {
    this.zoneGroup = new THREE.Group();
    const ringGeo = new THREE.RingGeometry(2.7, 3.6, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88
    });
    this.zoneRing = new THREE.Mesh(ringGeo, ringMat);
    this.zoneRing.rotation.x = -Math.PI / 2;
    this.zoneRing.position.y = 0.08;

    const beamGeo = new THREE.CylinderGeometry(2.6, 2.6, 16, 20, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.zoneBeam = new THREE.Mesh(beamGeo, beamMat);
    this.zoneBeam.position.y = 8;

    this.zoneGroup.add(this.zoneRing, this.zoneBeam);
    scene.add(this.zoneGroup);

    // Directional ground chevrons guiding toward active zone
    this.chevrons = [];
    const chevMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide
    });
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.5, 3), chevMat);
      m.rotation.x = Math.PI / 2;
      scene.add(m);
      this.chevrons.push(m);
    }
  }

  async _initPlayerTaxi() {
    const vehicle = await createGltfVehicle('cars/taxi.glb', {
      scale: 1.72,
      tintHex: 0xfacc15,
      bodyAccent: 0x111827,
      addLights: true,
      isTaxi: true
    });
    if (this._disposed) return;

    // Orient GLTF forward (+Z in model -> align with tangent)
    const rig = vehicle.userData.rig;
    if (rig?.chassisPivot) {
      // State-reactive roof medallion (green=available, cyan=fare onboard)
      const medMat = new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x22c55e,
        emissiveIntensity: 1.8
      });
      const medallion = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.16, 0.24), medMat);
      medallion.position.set(0, 1.56, 0.12);
      rig.chassisPivot.add(medallion);
      this.medallionMat = medMat;

      // Twin exhaust nitro flames
      const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 });
      for (const sx of [-0.42, 0.42]) {
        const fl = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.95, 8), flameMat);
        fl.rotation.x = -Math.PI / 2;
        fl.position.set(sx, 0.34, -2.15);
        fl.visible = false;
        rig.chassisPivot.add(fl);
        rig.nitroFlames.push(fl);
      }

      // Cockpit rig for C-key Cockpit view
      const cockpit = createCockpitRig(0xfacc15);
      cockpit.visible = false;
      vehicle.add(cockpit);
      rig.cockpitRig = cockpit;
      rig.exteriorHideInCockpit = [rig.chassisPivot];
    }

    this.playerVehicle = vehicle;
    this.player.add(vehicle);
  }

  async _initTraffic(scene) {
    const count = this.cfg.trafficCount;
    const span = this.spline.totalLength;
    for (let i = 0; i < count; i++) {
      const isBus = i % 5 === 4;
      const cls = isBus ? TRAFFIC_CLASSES[4] : TRAFFIC_CLASSES[i % 4];
      const color = cls.colors[i % cls.colors.length];
      const sPos = 90 + (i / count) * (span - 180);
      const laneLat = isBus
        ? this.halfWidth - 1.95
        : [-5.4, -1.8, 1.8][i % 3];

      const holder = new THREE.Group();
      scene.add(holder);
      const tr = {
        holder,
        vehicle: null,
        cls,
        s: sPos,
        lat: laneLat,
        targetLat: laneLat,
        baseSpeed: (18 + (i % 4) * 3.5 + this.cfg.lvl * 0.42) * cls.speedMul,
        speed: 20,
        wheelSpin: 0,
        laneTimer: 2 + (i % 5) * 1.4,
        nearMissed: false
      };
      this.traffic.push(tr);

      createGltfVehicle(cls.model, {
        scale: cls.scale,
        tintHex: color,
        isTaxi: cls.kind === 'cab'
      }).then((v) => {
        if (this._disposed) return;
        tr.vehicle = v;
        holder.add(v);
      });
    }
  }

  async _initRivals(scene) {
    const rivalCount = this.cfg.isBossStage ? 2 : 1;
    for (let i = 0; i < rivalCount; i++) {
      const isBoss = this.cfg.isBossStage && i === 0;
      const holder = new THREE.Group();
      scene.add(holder);
      const rv = {
        holder,
        vehicle: null,
        isBoss,
        name: isBoss ? this.cfg.bossName : 'CITY RIVAL CAB',
        s: 36 + i * 18,
        lat: i === 0 ? -2.2 : 2.2,
        baseSpeed: (isBoss ? 48 : 42) + this.cfg.lvl * 0.85,
        speed: 35,
        wheelSpin: 0
      };
      this.rivals.push(rv);

      createGltfVehicle('cars/taxi.glb', {
        scale: isBoss ? 1.82 : 1.7,
        tintHex: isBoss ? 0xe11d48 : 0xf97316,
        bodyAccent: 0x0f172a,
        isTaxi: true
      }).then((v) => {
        if (this._disposed) return;
        rv.vehicle = v;
        holder.add(v);
      });
    }
  }

  async _populateCityProps(scene) {
    const bldgModels = [
      'city/skyscraper-a.glb',
      'city/skyscraper-b.glb',
      'city/skyscraper-c.glb',
      'city/skyscraper-d.glb',
      'city/building-a.glb'
    ];
    const [loadedBldgs, lightGlb, overheadGlb, billboardGlb] = await Promise.all([
      Promise.all(bldgModels.map((m) => loadCachedGLTF(m))),
      loadCachedGLTF('racing/lightPostModern.glb'),
      loadCachedGLTF('racing/overhead.glb'),
      loadCachedGLTF('racing/billboard.glb')
    ]);
    if (this._disposed) return;

    const validBldgs = loadedBldgs.filter(Boolean);
    const step = 56;
    for (let s = 30; s < this.spline.totalLength - 30; s += step) {
      const sample = this.spline.sampleAt(s);
      const yaw = Math.atan2(sample.tangent.x, sample.tangent.z);

      for (const side of [-1, 1]) {
        if (validBldgs.length > 0) {
          const src = validBldgs[(Math.floor(s / step) + (side > 0 ? 2 : 0)) % validBldgs.length];
          const b = src.clone(true);
          const sc = 4.2 + ((Math.floor(s) % 3) * 1.1);
          b.scale.setScalar(sc);
          b.position.copy(sample.pos).addScaledVector(sample.right, side * (this.halfWidth + 11.5));
          b.rotation.y = yaw + (side > 0 ? Math.PI / 2 : -Math.PI / 2);
          scene.add(b);
        }

        if (lightGlb && Math.floor(s / step) % 2 === 0) {
          const lp = lightGlb.clone(true);
          lp.scale.setScalar(1.65);
          lp.position.copy(sample.pos).addScaledVector(sample.right, side * (this.halfWidth + 1.4));
          lp.rotation.y = yaw + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
          scene.add(lp);
        }
      }

      if (overheadGlb && Math.floor(s / (step * 6)) !== Math.floor((s - step) / (step * 6))) {
        const oh = overheadGlb.clone(true);
        oh.scale.setScalar(2.4);
        oh.position.copy(sample.pos);
        oh.rotation.y = yaw;
        scene.add(oh);
      } else if (billboardGlb && Math.floor(s / (step * 4)) !== Math.floor((s - step) / (step * 4))) {
        const bb = billboardGlb.clone(true);
        bb.scale.setScalar(2.2);
        bb.position.copy(sample.pos).addScaledVector(sample.right, -this.halfWidth - 4.8);
        bb.rotation.y = yaw + 0.35;
        scene.add(bb);
      }
    }
  }

  spawnNextZone() {
    const gap = 155 + Math.random() * 95;
    let nextS = this.s + gap;
    const maxS = this.spline.totalLength - 90;
    if (nextS > maxS) {
      // Loop back cleanly to early avenue if shift fares exceed single pass
      this.s = 40;
      nextS = 40 + gap;
    }
    this.zoneS = nextS;
    this.zoneLat = Math.random() < 0.5 ? -5.0 : 4.2;

    const sample = this.spline.sampleAt(this.zoneS);
    const pos = sample.pos.clone().addScaledVector(sample.right, this.zoneLat);
    this.zoneGroup.position.copy(pos);

    const colorHex = this.hasPassenger ? 0x38bdf8 : 0x22c55e;
    this.zoneRing.material.color.setHex(colorHex);
    this.zoneBeam.material.color.setHex(colorHex);
    for (const c of this.chevrons) {
      c.material.color.setHex(colorHex);
    }
    if (this.medallionMat) {
      this.medallionMat.color.setHex(colorHex);
      this.medallionMat.emissive.setHex(colorHex);
    }
  }

  _cycleCamera() {
    this.camIdx = (this.camIdx + 1) % CAM_MODES.length;
    this._showBanner(`CAMERA: ${CAM_MODES[this.camIdx]}`, 1.1);
  }

  _showBanner(text, dur = 1.6) {
    this.bannerText = text;
    this.bannerTimer = dur;
  }

  update(dt) {
    this.animTime += dt;
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerText = '';
    }
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.hitCooldown > 0) this.hitCooldown = Math.max(0, this.hitCooldown - dt);

    if (this.input.consumePress('KeyC')) {
      this._cycleCamera();
    }

    // Read keyboard + RacingHud touch inputs
    const t = this.racingHud?.touch || {};
    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']) || !!t.up;
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']) || !!t.down;
    const steerIn =
      ((this.input.anyDown(['KeyD', 'ArrowRight']) || !!t.right) ? 1 : 0) -
      ((this.input.anyDown(['KeyA', 'ArrowLeft']) || !!t.left) ? 1 : 0);
    const wantDrift = this.input.anyDown(['Space']) || !!t.drift;
    const wantNitro = this.input.anyDown(['ShiftLeft', 'ShiftRight']) || !!t.nitro;

    // Start WebAudio on first driving input
    if ((throttle || brake || steerIn !== 0 || wantNitro) && this.audio && !this.audio.started) {
      this.audio.start();
    }

    // Nitrous boost
    this.boosting = wantNitro && this.nitro > 4 && this.speed > 10 && this.plungeDepth <= 0;
    if (this.boosting) {
      this.nitro = Math.max(0, this.nitro - 26 * dt);
    } else {
      this.nitro = Math.min(100, this.nitro + 2.2 * dt);
    }

    const topSpeed = this.cfg.maxSpeed * (this.boosting ? 1.28 : 1.0);
    const accel = this.boosting ? 56 : 34;

    if (this.plungeDepth > 0) {
      // Unrecovered plunge off drawbridge
      this.plungeDepth += 16 * dt;
      this.speed = Math.max(0, this.speed - 45 * dt);
      if (this.plungeDepth > 8) {
        this.failGame();
        return;
      }
    } else {
      if (throttle) {
        this.speed = Math.min(topSpeed, this.speed + accel * dt);
      } else if (brake) {
        this.speed = Math.max(-14, this.speed - 62 * dt);
      } else {
        this.speed = this.speed > 0
          ? Math.max(0, this.speed - 14 * dt)
          : Math.min(0, this.speed + 18 * dt);
      }
    }

    // Drift physics & lateral slip
    this.drifting = wantDrift && Math.abs(this.speed) > 18 && Math.abs(steerIn) > 0.1 && this.airY <= 0.05;
    const steerRate = this.drifting ? 1.42 : 1.0;
    const speedFactor = THREE.MathUtils.clamp(Math.abs(this.speed) / 22, 0.25, 1.15);
    this.steerAngle = THREE.MathUtils.lerp(this.steerAngle, steerIn, Math.min(1, 10 * dt));

    const targetSlip = this.drifting ? -steerIn * 0.42 : 0;
    this.slipAngle = THREE.MathUtils.lerp(this.slipAngle, targetSlip, Math.min(1, 8 * dt));

    if (this.drifting) {
      this.driftTime += dt;
      this.driftMult = Math.min(4.0, 1.0 + Math.floor(this.driftTime * 1.4) * 0.5);
      this.driftScore += Math.abs(this.speed) * 0.45 * this.driftMult * dt;
      this.nitro = Math.min(100, this.nitro + 14 * dt);
      if (Math.random() < 0.45) {
        const sp = this.player.position;
        this.fx3d?.spawn(sp.x, sp.y + 0.15, sp.z, { count: 2, color: '#cbd5e1', speed: 3 });
      }
    } else if (this.driftScore > 5) {
      this.reportScore(this.score + Math.round(this.driftScore));
      this.driftScore = 0;
      this.driftTime = 0;
      this.driftMult = 1;
    }

    // Longitudinal & lateral spline movement
    this.s += this.speed * dt;
    this.lat += this.steerAngle * steerRate * speedFactor * 18.5 * dt;

    // Boundary curb clamp (allow wider lateral near active alley gates)
    const nearAlley = this.alleys.some((a) => Math.abs(this.s - a.startS) < 18);
    const maxLat = nearAlley ? this.halfWidth + 3.2 : this.halfWidth - 1.15;
    if (Math.abs(this.lat) > maxLat) {
      this.lat = Math.sign(this.lat) * maxLat;
      this.speed *= 0.96;
    }

    // Wrap spline cleanly if player reaches end without finishing fares
    if (this.s >= this.spline.totalLength - 15) {
      this.s = 30;
    } else if (this.s < 5) {
      this.s = 5;
      this.speed = Math.max(0, this.speed);
    }

    // Vertical airtime physics (drawbridge jumps)
    if (this.airY > 0 || this.vy !== 0) {
      this.airY += this.vy * dt;
      this.vy -= 26 * dt;
      if (this.airY <= 0) {
        this.airY = 0;
        this.vy = 0;
      }
    }

    // Shortcut Alleys check
    for (const al of this.alleys) {
      if (!al.triggered && Math.abs(this.s - al.startS) < 12 && Math.sign(this.lat) === al.side && Math.abs(this.lat) > this.halfWidth - 0.8) {
        al.triggered = true;
        this.s = Math.min(this.spline.totalLength - 40, this.s + al.cutMeters);
        this.lat = al.side * (this.halfWidth - 2.4);
        this.nitro = Math.min(100, this.nitro + 22);
        this.reportScore(this.score + 200);
        this._showBanner(`SHORTCUT ALLEY! -${Math.round(al.cutMeters)}M`, 1.8);
        if (this.sound?.score) this.sound.score();
      }
    }

    // Drawbridges animation & gap physics
    for (const db of this.drawbridges) {
      const cycle = ((this.animTime + db.phaseOffset) % this.cfg.bridgePeriod) / this.cfg.bridgePeriod;
      // Open smoothly for middle 35% of cycle
      let openRatio = 0;
      if (cycle > 0.35 && cycle < 0.72) {
        openRatio = Math.sin(((cycle - 0.35) / 0.37) * Math.PI);
      }
      db.openRatio = openRatio;
      const liftAngle = openRatio * 0.62;
      db.nearPivot.rotation.x = -liftAngle;
      db.farPivot.rotation.x = liftAngle;

      const warnFlash = cycle > 0.2 && cycle < 0.75 && Math.sin(this.animTime * 14) > 0;
      for (const b of db.beacons) {
        b.material.color.setHex(warnFlash ? 0xef4444 : 0xf59e0b);
      }

      if (Math.abs(this.s - db.centerS) < 28 && openRatio > 0.12) {
        this._showBanner('WARNING: DRAWBRIDGE RISING!', 0.4);
      }
      if (openRatio > 0.28 && Math.abs(this.s - db.centerS) < 4.5 && this.airY <= 0.1 && this.plungeDepth <= 0) {
        if (this.speed > 36) {
          if (!db.jumped) {
            db.jumped = true;
            this.vy = 11.5 + this.speed * 0.12;
            this.airY = 0.2;
            this.reportScore(this.score + 250);
            this._showBanner('BRIDGE STUNT JUMP +250!', 1.6);
            this.audio?.playCheckpoint();
          }
        } else {
          this.plungeDepth = 0.5;
          this.audio?.playCrash();
          this._showBanner('DRAWBRIDGE PLUNGE!', 1.5);
        }
      }
    }

    // Rush-hour intersection traffic light updates
    for (const inter of this.intersections) {
      const cyc = (this.animTime + inter.phaseOffset) % 12;
      inter.state = cyc < 6.5 ? 'GREEN' : (cyc < 8.2 ? 'AMBER' : 'RED');
      const col = inter.state === 'GREEN' ? 0x22c55e : (inter.state === 'AMBER' ? 0xfacc15 : 0xef4444);
      inter.lightBulb.material.color.setHex(col);

      if (!inter.scored && Math.abs(this.s - inter.s) < 4.5) {
        inter.scored = true;
        if (inter.state === 'GREEN') {
          this.reportScore(this.score + 75);
          this.tokens += 1;
          this._showBanner('GREEN LIGHT CLEAN PASS +75', 1.1);
        }
      }
    }

    // Sample spline for player world transform
    const pSample = this.spline.sampleAt(this.s);
    const playerWorldPos = pSample.pos
      .clone()
      .addScaledVector(pSample.right, this.lat)
      .add(new THREE.Vector3(0, this.airY - this.plungeDepth, 0));
    const trackYaw = Math.atan2(pSample.tangent.x, pSample.tangent.z);
    this.player.position.copy(playerWorldPos);
    this.player.rotation.set(0, trackYaw + this.slipAngle, 0);

    this.wheelSpin += this.speed * dt * 1.4;
    const speedKmh = Math.abs(this.speed) * 2.7;
    const gear = this.speed < -0.5 ? 'R' : (speedKmh < 5 ? 'N' : String(Math.min(6, Math.max(1, Math.ceil(speedKmh / 38)))));
    const rpmRatio = Math.min(1, 0.18 + ((speedKmh % 38) / 38) * 0.72 + (this.boosting ? 0.2 : 0));

    if (this.playerVehicle) {
      animateVehicleRig(this.playerVehicle, {
        wheelSpin: this.wheelSpin,
        steer: this.steerAngle,
        braking: brake,
        boosting: this.boosting,
        roll: -this.steerAngle * 0.06 * Math.min(1, this.speed / 45),
        pitch: brake ? 0.03 : (this.boosting ? -0.025 : 0),
        showCockpit: CAM_MODES[this.camIdx] === 'COCKPIT',
        speedKmh,
        gear,
        rpmRatio,
        nitro: this.nitro
      });
    }

    // Passenger patience drain
    if (this.hasPassenger) {
      this.patience = Math.max(0, this.patience - this.cfg.patienceDrain * dt);
      if (this.patience <= 0) {
        this._showBanner('PASSENGER PATIENCE EXHAUSTED!', 1.5);
        this.failGame();
        return;
      }
    }

    // Multi-class Traffic AI & collision / drafting / near-miss
    this._updateTraffic(dt, playerWorldPos);

    // Rival & Boss Cab AI
    this._updateRivals(dt);

    // Pickup / Drop-off Zone check (requires controlled speed or braking)
    this._updateZones(dt);

    // Weather & Ocean updates
    if (this.weather) {
      this.weather.points.position.set(playerWorldPos.x, 0, playerWorldPos.z);
      this.weather.update(dt, this.animTime);
    }
    if (this.roadEnv) {
      updateSplineOcean(this.roadEnv, this.animTime, playerWorldPos);
    }

    // Audio & Camera update
    this.audio?.update({
      speedRatio: Math.min(1, Math.abs(this.speed) / this.cfg.maxSpeed),
      rpmRatio,
      braking: brake,
      drifting: this.drifting,
      boosting: this.boosting,
      rain: this.cfg.district.rain
    });

    this._updateCamera(pSample, playerWorldPos, trackYaw);

    // Shift timer
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.failGame();
    }
  }

  _updateTraffic(dt, playerWorldPos) {
    const span = this.spline.totalLength;
    let drafting = false;

    for (const tr of this.traffic) {
      // Corner braking & red-light stopping
      const samp = this.spline.sampleAt(tr.s);
      const curveFactor = Math.max(0.55, 1 - Math.abs(samp.curvature) * 0.45);
      let targetSpd = tr.baseSpeed * curveFactor;

      for (const inter of this.intersections) {
        if (inter.state === 'RED' && tr.s < inter.s - 3 && tr.s > inter.s - 22) {
          targetSpd = 0;
          break;
        }
      }

      tr.speed = THREE.MathUtils.lerp(tr.speed, targetSpd, Math.min(1, 4 * dt));
      tr.s += tr.speed * dt;
      if (tr.s > span - 20) tr.s -= span - 40;

      // Occasional lane changes for non-bus traffic
      if (tr.cls.kind !== 'bus') {
        tr.laneTimer -= dt;
        if (tr.laneTimer <= 0) {
          tr.laneTimer = 3.5 + Math.random() * 4.5;
          tr.targetLat = [-5.4, -1.8, 1.8][Math.floor(Math.random() * 3)];
        }
        tr.lat = THREE.MathUtils.lerp(tr.lat, tr.targetLat, Math.min(1, 2.5 * dt));
      }

      const ts = this.spline.sampleAt(tr.s);
      const tPos = ts.pos.clone().addScaledVector(ts.right, tr.lat);
      tr.holder.position.copy(tPos);
      tr.holder.rotation.set(0, Math.atan2(ts.tangent.x, ts.tangent.z), 0);
      tr.wheelSpin += tr.speed * dt * 1.3;
      if (tr.vehicle) {
        animateVehicleRig(tr.vehicle, { wheelSpin: tr.wheelSpin, braking: targetSpd < 5 });
      }

      // Drafting check
      const ds = tr.s - this.s;
      const dLat = Math.abs(tr.lat - this.lat);
      if (ds > 5 && ds < 22 && dLat < 1.8 && this.speed > 25) {
        drafting = true;
      }

      // Collision vs Near-Miss
      const absDs = Math.abs(ds);
      if (absDs < tr.cls.halfLen + 2.0 && dLat < 1.85 && this.airY < 1.2) {
        if (this.hitCooldown <= 0) {
          this.hitCooldown = 0.65;
          this.shakeTime = 0.35;
          this.speed *= 0.45;
          this.hull = Math.max(0, this.hull - 12);
          this.patience = Math.max(0, this.patience - (this.hasPassenger ? 15 : 5));
          // Push apart cleanly instead of overlapping
          this.s -= Math.sign(ds || 1) * 4.5;
          tr.s += Math.sign(ds || 1) * 5.0;
          this.fx3d?.spawn(playerWorldPos.x, playerWorldPos.y + 0.8, playerWorldPos.z, { count: 16, color: '#f97316', speed: 11 });
          if (this.sound?.hit) this.sound.hit();
          this.audio?.playCrash();
          this._showBanner('TRAFFIC COLLISION! -15% PATIENCE', 1.2);
          if (this.hasPassenger && this.patience <= 0) {
            this.failGame();
            return;
          }
        }
      } else if (!tr.nearMissed && absDs < 4.0 && dLat < 3.1 && this.speed > 34) {
        tr.nearMissed = true;
        this.nearMissCount++;
        this.nitro = Math.min(100, this.nitro + 12);
        this.reportScore(this.score + 100);
        this.fx3d?.spawn(playerWorldPos.x, playerWorldPos.y + 0.6, playerWorldPos.z, { count: 8, color: '#38bdf8', speed: 8 });
        this._showBanner('NEAR MISS! +100 & NITRO', 0.9);
      } else if (absDs > 18) {
        tr.nearMissed = false;
      }
    }

    if (drafting) {
      this.nitro = Math.min(100, this.nitro + 8 * dt);
    }
  }

  _updateRivals(dt) {
    const span = this.spline.totalLength;
    for (const rv of this.rivals) {
      const samp = this.spline.sampleAt(rv.s);
      const curveFactor = Math.max(0.62, 1 - Math.abs(samp.curvature) * 0.4);
      // Rubber-banding relative to player
      const gap = this.s - rv.s;
      const rubber = THREE.MathUtils.clamp(gap * 0.08, -8, 12);
      const targetSpd = (rv.baseSpeed + rubber) * curveFactor;
      rv.speed = THREE.MathUtils.lerp(rv.speed, targetSpd, Math.min(1, 3.5 * dt));
      rv.s += rv.speed * dt;
      if (rv.s > span - 20) rv.s -= span - 40;

      const rs = this.spline.sampleAt(rv.s);
      rv.holder.position.copy(rs.pos).addScaledVector(rs.right, rv.lat);
      rv.holder.rotation.set(0, Math.atan2(rs.tangent.x, rs.tangent.z), 0);
      rv.wheelSpin += rv.speed * dt * 1.4;
      if (rv.vehicle) {
        animateVehicleRig(rv.vehicle, { wheelSpin: rv.wheelSpin });
      }
    }
  }

  _updateZones(dt) {
    // Animate zone pulse & directional ground chevrons
    const pulse = 1 + Math.sin(this.animTime * 5) * 0.12;
    this.zoneRing.scale.set(pulse, pulse, 1);

    for (let i = 0; i < this.chevrons.length; i++) {
      const cs = this.s + 14 + i * 16;
      const cSamp = this.spline.sampleAt(Math.min(this.zoneS, cs));
      const lerpLat = THREE.MathUtils.lerp(this.lat, this.zoneLat, (i + 1) / (this.chevrons.length + 1));
      const m = this.chevrons[i];
      m.position.copy(cSamp.pos).addScaledVector(cSamp.right, lerpLat).add(new THREE.Vector3(0, 0.25, 0));
      m.rotation.y = Math.atan2(cSamp.tangent.x, cSamp.tangent.z);
      m.visible = cs < this.zoneS - 6;
    }

    const distS = this.zoneS - this.s;
    const dLat = Math.abs(this.lat - this.zoneLat);
    if (Math.abs(distS) < 10.5 && dLat < 4.4) {
      const t = this.racingHud?.touch || {};
      const braking = this.input.anyDown(['KeyS', 'ArrowDown', 'Space']) || !!t.down || !!t.drift;
      const cleanEntry = Math.abs(this.speed) < 34 || (braking && Math.abs(this.speed) < 48);

      if (!cleanEntry) {
        this._showBanner('BRAKE / SLOW DOWN IN ZONE!', 0.6);
        return;
      }

      if (!this.hasPassenger) {
        this.hasPassenger = true;
        this.patience = 100;
        const zp = this.zoneGroup.position;
        this.fx3d?.spawn(zp.x, zp.y + 1.2, zp.z, { count: 18, color: '#4ade80', speed: 10 });
        this.audio?.playPickup();
        if (this.sound?.score) this.sound.score();
        this._showBanner('PASSENGER ONBOARD! DRIVE TO CYAN DROP-OFF', 1.6);
        this.spawnNextZone();
      } else {
        this.hasPassenger = false;
        this.faresDelivered++;
        this.combo = Math.min(5, this.combo + 1);
        this.timeLeft += 8;
        this.tokens += 2;
        const tip = Math.round(280 * this.combo * (0.5 + this.patience / 200));
        this.reportScore(this.score + tip);
        const zp = this.zoneGroup.position;
        this.fx3d?.spawn(zp.x, zp.y + 1.4, zp.z, { count: 24, color: '#38bdf8', speed: 12 });
        this.audio?.playCheckpoint();
        if (this.sound?.score) this.sound.score();
        this._showBanner(`FARE DELIVERED! +${tip} (+8s)`, 1.6);

        if (this.faresDelivered >= this.targetFares) {
          // On boss stages (5, 10, 15, 20, 25, 30), require beating the Boss Rival Cab!
          if (this.cfg.isBossStage && this.rivals[0] && this.rivals[0].s > this.s + 18) {
            this._showBanner(`OVERTAKE ${this.cfg.bossName} TO WIN DUEL!`, 2.0);
            this.spawnNextZone();
            return;
          }
          const stars = this.patience >= 65 ? 3 : (this.patience >= 35 ? 2 : 1);
          this.finishStage(stars);
          return;
        }
        this.spawnNextZone();
      }
    } else if (distS < -24) {
      // Missed zone -> reset combo & spawn next zone ahead
      this.combo = 1;
      this._showBanner('MISSED ZONE! COMBO RESET', 1.2);
      this.spawnNextZone();
    }
  }

  _updateCamera(pSample, playerWorldPos, trackYaw) {
    const cam = this.ctx3d.camera;
    const mode = CAM_MODES[this.camIdx];
    const shakeX = this.shakeTime > 0 ? (Math.random() - 0.5) * 0.45 : 0;
    const shakeY = this.shakeTime > 0 ? (Math.random() - 0.5) * 0.35 : 0;

    if (mode === 'COCKPIT') {
      const eye = playerWorldPos
        .clone()
        .addScaledVector(pSample.tangent, 0.35)
        .add(new THREE.Vector3(shakeX * 0.3, 1.24 + shakeY * 0.3, 0));
      const look = playerWorldPos
        .clone()
        .addScaledVector(pSample.tangent, 26)
        .add(new THREE.Vector3(0, 1.05, 0));
      cam.position.copy(eye);
      cam.lookAt(look);
      cam.fov = this.boosting ? 76 : 68;
    } else if (mode === 'HOOD') {
      const eye = playerWorldPos
        .clone()
        .addScaledVector(pSample.tangent, 1.25)
        .add(new THREE.Vector3(shakeX * 0.4, 1.32 + shakeY * 0.4, 0));
      const look = playerWorldPos
        .clone()
        .addScaledVector(pSample.tangent, 28)
        .add(new THREE.Vector3(0, 0.9, 0));
      cam.position.copy(eye);
      cam.lookAt(look);
      cam.fov = this.boosting ? 78 : 70;
    } else {
      const chaseDist = this.boosting ? 11.2 : 9.8;
      const desired = playerWorldPos
        .clone()
        .addScaledVector(pSample.tangent, -chaseDist)
        .add(new THREE.Vector3(shakeX, 4.4 + shakeY, 0));
      cam.position.lerp(desired, 0.18);
      const look = playerWorldPos
        .clone()
        .addScaledVector(pSample.tangent, 18)
        .add(new THREE.Vector3(0, 1.3, 0));
      cam.lookAt(look);
      cam.fov = this.boosting ? 72 : 62;
    }
    cam.updateProjectionMatrix();
  }

  renderHud() {
    if (!this.racingHud) return;
    const distToZone = Math.max(0, Math.round(this.zoneS - this.s));
    const speedKmh = Math.abs(this.speed) * 2.7;
    const gear = this.speed < -0.5 ? 'R' : (speedKmh < 5 ? 'N' : String(Math.min(6, Math.max(1, Math.ceil(speedKmh / 38)))));
    const rpmRatio = Math.min(1, 0.18 + ((speedKmh % 38) / 38) * 0.72 + (this.boosting ? 0.2 : 0));

    const pSample = this.spline.sampleAt(this.s);
    const pXZ = pSample.pos.clone().addScaledVector(pSample.right, this.lat);
    const zSample = this.spline.sampleAt(this.zoneS);
    const zXZ = zSample.pos.clone().addScaledVector(zSample.right, this.zoneLat);

    const rivalXZs = this.rivals.map((rv) => {
      const rs = this.spline.sampleAt(rv.s);
      return rs.pos.clone().addScaledVector(rs.right, rv.lat);
    });
    rivalXZs.push({ x: zXZ.x, z: zXZ.z });

    let gapText = this.hasPassenger ? `DROP ${distToZone}M` : `PICK ${distToZone}M`;
    if (this.cfg.isBossStage && this.rivals[0]) {
      const duelGap = Math.round(this.s - this.rivals[0].s);
      gapText = duelGap >= 0 ? `BOSS +${duelGap}M` : `BOSS ${duelGap}M`;
    }

    const banner = this.paused
      ? 'PAUSED — PRESS P TO RESUME'
      : (this.bannerTimer > 0 ? this.bannerText : '');

    this.racingHud.update({
      zone: this.cfg.district.name,
      stageLabel: `STAGE ${this.cfg.lvl} / 30 • ${this.cfg.mode.label}`,
      posText: `FARES ${this.faresDelivered}/${this.targetFares}`,
      gapText,
      timeLeft: this.timeLeft,
      metaText: `COMBO x${this.combo} • NEAR MISS ${this.nearMissCount}${this.cfg.isBossStage ? ` • VS ${this.cfg.bossName}` : ''}`,
      progress: this.faresDelivered / Math.max(1, this.targetFares),
      objectiveText: `${this.hasPassenger ? 'CYAN DROP-OFF' : 'GREEN PICK-UP'} IN ${distToZone}M • BRAKE TO BOARD`,
      speedKmh,
      rpmRatio,
      gear,
      nitro: this.nitro,
      tokens: this.tokens,
      camName: CAM_MODES[this.camIdx],
      hp: this.hasPassenger ? this.patience : this.hull,
      driftScore: this.driftScore,
      driftMult: this.driftMult,
      banner,
      playerXZ: { x: pXZ.x, z: pXZ.z },
      rivalXZs
    });
  }

  teardownScene() {
    this._disposed = true;
    if (this.racingHud) {
      this.racingHud.destroy();
      this.racingHud = null;
    }
    if (this.audio) {
      this.audio.stop?.();
      this.audio = null;
    }
    super.teardownScene();
  }
}

export default MetroDriverRushDispatch;
