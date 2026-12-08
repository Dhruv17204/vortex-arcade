import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createRoadTexture, createSurfaceTexture } from '../shared/v2/three-kit.js';
import { SplineTrack } from '../shared/v2/racing-spline.js';
import { RacingHud } from '../shared/v2/racing-hud.js';
import { RacingAudioEngine } from '../shared/v2/racing-audio.js';

const CAMERA_MODES = ['CHASE', 'COCKPIT', 'CARGO'];

const BIOMES = [
  {
    id: 'LOGGING',
    name: 'LOGGING SWITCHBACKS',
    weather: 'CRISP ALPINE',
    bg: 0x3b5978,
    fogColor: 0x64748b,
    fogDensity: 0.0042,
    skyColor: 0xdbeafe,
    groundColor: 0x3f2e21,
    sunColor: 0xfef3c7,
    sunIntensity: 1.75,
    rimColor: 0xfdba74,
    turfColor: 0x365314,
    cliffColor: 0x57534e,
    asphalt: '#44403c',
    edge: '#f59e0b',
    crosswind: 0.04,
    isNight: false,
    isRain: false,
    isSnow: false
  },
  {
    id: 'GORGE',
    name: 'TIMBER GORGE SPANS',
    weather: 'GORGE CROSSWINDS',
    bg: 0x7c2d12,
    fogColor: 0xc2410c,
    fogDensity: 0.0048,
    skyColor: 0xfed7aa,
    groundColor: 0x451a03,
    sunColor: 0xfdba74,
    sunIntensity: 1.65,
    rimColor: 0xfef08a,
    turfColor: 0x78350f,
    cliffColor: 0x7c2d12,
    asphalt: '#3f3f46',
    edge: '#fb923c',
    crosswind: 0.16,
    isNight: false,
    isRain: false,
    isSnow: false
  },
  {
    id: 'QUARRY',
    name: 'MUD QUARRY ASCENT',
    weather: 'MONSOON MUD',
    bg: 0x334155,
    fogColor: 0x475569,
    fogDensity: 0.0058,
    skyColor: 0x94a3b8,
    groundColor: 0x292524,
    sunColor: 0xcbd5e1,
    sunIntensity: 1.25,
    rimColor: 0x38bdf8,
    turfColor: 0x3f3f26,
    cliffColor: 0x44403c,
    asphalt: '#292524',
    edge: '#eab308',
    crosswind: 0.08,
    isNight: false,
    isRain: true,
    isSnow: false
  },
  {
    id: 'ROCKSLIDE',
    name: 'ROCKSLIDE PASS',
    weather: 'SEISMIC CANYON',
    bg: 0x78350f,
    fogColor: 0xa16207,
    fogDensity: 0.0046,
    skyColor: 0xfef08a,
    groundColor: 0x451a03,
    sunColor: 0xfef9c3,
    sunIntensity: 1.8,
    rimColor: 0xf97316,
    turfColor: 0x654321,
    cliffColor: 0x78350f,
    asphalt: '#3b3733',
    edge: '#facc15',
    crosswind: 0.1,
    isNight: false,
    isRain: false,
    isSnow: false
  },
  {
    id: 'NIGHT',
    name: 'FOGGY NIGHT RIDGE',
    weather: 'NIGHT HEADLIGHTS',
    bg: 0x090d1f,
    fogColor: 0x0f172a,
    fogDensity: 0.0085,
    skyColor: 0x1e293b,
    groundColor: 0x0f172a,
    sunColor: 0x93c5fd,
    sunIntensity: 0.72,
    rimColor: 0x38bdf8,
    turfColor: 0x1e293b,
    cliffColor: 0x1e293b,
    asphalt: '#1c1917',
    edge: '#f59e0b',
    crosswind: 0.12,
    isNight: true,
    isRain: false,
    isSnow: false
  },
  {
    id: 'GLACIER',
    name: 'GLACIER SUMMIT CONVOY',
    weather: 'BLIZZARD ICE',
    bg: 0xbae6fd,
    fogColor: 0xe0f2fe,
    fogDensity: 0.0062,
    skyColor: 0xf0f9ff,
    groundColor: 0x64748b,
    sunColor: 0xffffff,
    sunIntensity: 1.6,
    rimColor: 0x38bdf8,
    turfColor: 0xcbd5e1,
    cliffColor: 0x64748b,
    asphalt: '#334155',
    edge: '#38bdf8',
    crosswind: 0.2,
    isNight: false,
    isRain: false,
    isSnow: true
  }
];

const STAGE_MODES = [
  { id: 'FRAGILE', label: 'FRAGILE HAUL', hint: 'Keep cargo >= 80% intact' },
  { id: 'TIME', label: 'TIME ATTACK', hint: 'Beat summit par time' },
  { id: 'SURVIVAL', label: 'ROCKSLIDE RUN', hint: 'Dodge boulders & mud' },
  { id: 'NEARMISS', label: 'NEAR-MISS RUSH', hint: 'Weave traffic for Nitro' }
];

const CARGO_TYPES = [
  { id: 'logs', name: 'TIMBER LOGS', color: 0x78350f, fragility: 0.9 },
  { id: 'fuel', name: 'HAZARD DRUMS', color: 0xdc2626, fragility: 1.15 },
  { id: 'steel', name: 'STEEL I-BEAMS', color: 0x64748b, fragility: 0.85 },
  { id: 'solar', name: 'SOLAR PANELS', color: 0x1d4ed8, fragility: 1.25 },
  { id: 'medical', name: 'MEDICAL CRATES', color: 0xf8fafc, fragility: 1.2 },
  { id: 'generator', name: 'TURBINE GEN', color: 0xeab308, fragility: 1.05 },
  { id: 'radar', name: 'SUMMIT RADAR', color: 0x38bdf8, fragility: 1.3 }
];

export class CargoKingsSummitHaul extends BaseThreeGame {
  constructor() {
    super();
    this.touchControls = { gas: false, brake: false, steerLeft: false, steerRight: false, drift: false };
    this.camIdx = 0;
  }

  _getBiome(lvl = this.level) {
    const idx = Math.floor((Math.max(1, lvl) - 1) / 5) % BIOMES.length;
    return BIOMES[idx];
  }

  getControls() {
    return 'W/S or ↑/↓: Throttle/Brake • A/D or ←/→: Steer • E/Shift: Low-Gear & Winch • Space: Drift • X/N: Overboost • C: Cam • P: Pause';
  }

  getSceneOptions() {
    const b = this._getBiome(this.level);
    return {
      bg: b.bg,
      fogColor: b.fogColor,
      fogDensity: b.fogDensity,
      skyColor: b.skyColor,
      groundColor: b.groundColor,
      sunColor: b.sunColor,
      sunIntensity: b.sunIntensity,
      rimColor: b.rimColor,
      far: 680
    };
  }

  setupWorld() {
    const { scene, camera, sun } = this.ctx3d;
    const lvl = Math.max(1, this.level || 1);
    const prof = this.profile || {};

    this.biome = this._getBiome(lvl);
    this.isBossStage = lvl % 5 === 0;
    this.stageMode = this.isBossStage
      ? { id: 'BOSS', label: 'BOSS CONVOY DUEL', hint: 'Beat the Titan Hauler to Summit' }
      : STAGE_MODES[(lvl - 1) % STAGE_MODES.length];
    this.cargoType = CARGO_TYPES[(lvl - 1) % CARGO_TYPES.length];

    // Calibrated 1-30 progression
    this.trackLength = 1900 + lvl * 180;
    this.climbGrade = 0.06 + (lvl - 1) * (0.18 / 29); // 6% to 24%
    this.roadWidth = 14.2 - Math.min(2.2, (lvl - 1) * 0.075);
    this.bridgeWidth = Math.max(8.5, 14.0 - (lvl - 1) * (5.5 / 29));
    this.halfRoad = this.roadWidth * 0.5;
    this.halfBridge = this.bridgeWidth * 0.5;

    const speedMult = prof.speedMult || 1.0;
    this.maxHighSpeed = (68 + lvl * 0.9) * speedMult;
    this.maxLowSpeed = (40 + lvl * 0.55) * speedMult;
    this.parTime = Math.round(this.trackLength / (this.maxHighSpeed * 0.68) + 12);
    this.timeLeft = Math.round((this.trackLength / (this.maxHighSpeed * 0.58)) + 22 + (prof.timeBonus || 0));
    this.fragilityScale = this.cargoType.fragility * (1 + (lvl - 1) * 0.022);

    // State
    this.dist = 18;
    this.lat = 0;
    this.speed = 0;
    this.latVel = 0;
    this.lowGear = false;
    this.cargoIntegrity = 100;
    this.cargoTilt = 0;
    this.cargoTiltVel = 0;
    this.nitro = 100;
    this.nearMisses = 0;
    this.winchActive = false;
    this.winchTarget = null;
    this.falling = false;
    this.fallY = 0;
    this.fallVy = 0;
    this.failReason = '';
    this.bannerText = '';
    this.bannerTimer = 0;
    this.elapsedTime = 0;
    this.warnCooldown = 0;
    this.joltCooldown = 0;
    this.camPos = new THREE.Vector3();
    this.camLook = new THREE.Vector3();
    this._sampleOut = { pos: new THREE.Vector3(), tangent: new THREE.Vector3(), right: new THREE.Vector3(), curvature: 0, progress: 0 };

    // Build curved ascending mountain pass spline
    const pts = [];
    const numCtrl = 28;
    const curveAmp = 18 + Math.min(46, lvl * 1.6);
    const curveFreq = 2.4 + Math.min(3.5, lvl * 0.11);
    for (let i = 0; i <= numCtrl; i++) {
      const u = i / numCtrl;
      const z = -u * (this.trackLength + 160);
      const wave = Math.sin(u * Math.PI * curveFreq) * curveAmp + Math.sin(u * Math.PI * curveFreq * 2.1) * (curveAmp * 0.35);
      const x = u < 0.05 ? 0 : wave * Math.min(1, (u - 0.05) * 6);
      const y = u * this.trackLength * this.climbGrade;
      pts.push(new THREE.Vector3(x, y, z));
    }
    this.spline = new SplineTrack(pts, { roadWidth: this.roadWidth, segments: 280 });

    // Define timber bridge spans (2 to 4 spans)
    const bridgeCount = Math.min(4, 2 + Math.floor(lvl / 9));
    this.bridges = [];
    for (let b = 0; b < bridgeCount; b++) {
      const centerU = 0.22 + (b / bridgeCount) * 0.62;
      const spanLen = 46 + (lvl % 3) * 10;
      const startD = centerU * this.trackLength - spanLen * 0.5;
      const endD = startD + spanLen;
      this.bridges.push({ startD, endD, halfW: this.halfBridge });
    }

    // Build road, bridges, cliffs, guardrails, scenery, pylons, depot
    this._buildMountainWorld(scene);

    // Build hazard zones (mud ruts, ice patches), boulders, traffic, boss
    this._buildHazardsAndTraffic(scene, lvl, prof.hazardDensity || 1.0);

    // Build Player 6x6 Haul Truck + Stage Cargo
    this.truck = this._buildHaulTruck({
      bodyColor: 0xd97706,
      accentColor: 0x1e293b,
      isNight: this.biome.isNight,
      isBoss: false
    });
    this.cargoMesh = this._buildCargoMesh(this.cargoType);
    this.truck.cargoPivot.add(this.cargoMesh);
    scene.add(this.truck.group);

    // Winch cable line
    const winchGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    this.winchLine = new THREE.Line(
      winchGeo,
      new THREE.LineBasicMaterial({ color: 0x38bdf8, linewidth: 2 })
    );
    this.winchLine.visible = false;
    scene.add(this.winchLine);

    // Sun shadow follow reference
    this.sunLight = sun;

    // Initial truck & camera placement
    const s0 = this.spline.sampleAt(this.dist, this._sampleOut);
    this.truck.group.position.copy(s0.pos);
    camera.position.copy(s0.pos).addScaledVector(s0.tangent, -12).add(new THREE.Vector3(0, 6.2, 0));
    camera.lookAt(s0.pos.clone().addScaledVector(s0.tangent, 18));
    this.camPos.copy(camera.position);
    this.camLook.copy(s0.pos);

    // Audio & RacingHud
    this.racingAudio = new RacingAudioEngine(this.sound, { vehicleClass: 'truck' });
    this.racingHud = new RacingHud(this.canvas, {
      onCameraSwitch: () => this._cycleCamera(),
      onToggleMute: () => this.racingAudio?.toggleMute(),
      showMinimap: true
    });
    this.racingHud.setMinimapSpline(this.spline.getMinimapPoints(54));

    // Mount dedicated Low-Gear/Winch & Tilt Gauge widget (min 48px mobile tap target)
    this._mountCargoWidget();
  }

  _isOnBridge(d) {
    for (const br of this.bridges) {
      if (d >= br.startD && d <= br.endD) return br;
    }
    return null;
  }

  _buildMountainWorld(scene) {
    const N = this.spline.segments;
    const roadTex = createRoadTexture({
      asphalt: this.biome.asphalt,
      edge: this.biome.edge,
      dash: '#d6d3d1',
      lanes: 2,
      repeatY: Math.round(this.trackLength / 18)
    });
    const timberTex = createSurfaceTexture('wood', 2, 12);
    const turfTex = createSurfaceTexture('turf', 18, 80);

    // 1. Segmented Road Ribbon + Timber Bridge Decks
    const cPos = [], cNorm = []; // Cliff/shoulder skirts

    for (let i = 0; i <= N; i++) {
      const s = this.spline.samples[i];
      const d = s.u * this.spline.totalLength;
      const br = this._isOnBridge(d);
      const hw = br ? br.halfW : this.halfRoad;

      const bank = THREE.MathUtils.clamp(-s.curvature * 0.08, -0.1, 0.1);
      const rightT = s.right.clone();
      rightT.y += bank;
      rightT.normalize();

      const pL = s.pos.clone().addScaledVector(rightT, -hw);
      const pR = s.pos.clone().addScaledVector(rightT, hw);

      // Valley/Cliff shoulders (skip under bridges to expose dramatic gorge!)
      const skirtW = br ? 0 : 28;
      const dropY = br ? -32 : -18;
      const sL = s.pos.clone().addScaledVector(rightT, -(hw + skirtW));
      const sR = s.pos.clone().addScaledVector(rightT, hw + skirtW);
      sL.y += dropY;
      sR.y += dropY;
      cPos.push(sL.x, sL.y, sL.z, pL.x, pL.y - 0.15, pL.z, pR.x, pR.y - 0.15, pR.z, sR.x, sR.y, sR.z);
      cNorm.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
    }

    // Cleanest zero-gap approach: continuous road ribbon, and raised timber bridge decks + pilings over gorge
    const roadGeo = new THREE.BufferGeometry();
    const rAllPos = [], rAllNorm = [], rAllUv = [], rAllIdx = [];
    for (let i = 0; i <= N; i++) {
      const s = this.spline.samples[i];
      const d = s.u * this.spline.totalLength;
      const br = this._isOnBridge(d);
      const hw = br ? br.halfW : this.halfRoad;
      const bank = THREE.MathUtils.clamp(-s.curvature * 0.08, -0.1, 0.1);
      const rightT = s.right.clone();
      rightT.y += bank;
      rightT.normalize();
      const nrm = new THREE.Vector3().crossVectors(rightT, s.tangent).normalize();
      const pL = s.pos.clone().addScaledVector(rightT, -hw);
      const pR = s.pos.clone().addScaledVector(rightT, hw);
      const yOff = br ? -18 : 0; // Drop asphalt out of sight under bridge deck
      rAllPos.push(pL.x, pL.y + yOff, pL.z, pR.x, pR.y + yOff, pR.z);
      rAllNorm.push(nrm.x, nrm.y, nrm.z, nrm.x, nrm.y, nrm.z);
      const vC = (i / N) * (this.spline.totalLength / 10);
      rAllUv.push(0, vC, 1, vC);
      if (i < N) {
        const b = i * 2;
        rAllIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(rAllPos, 3));
    roadGeo.setAttribute('normal', new THREE.Float32BufferAttribute(rAllNorm, 3));
    roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rAllUv, 2));
    roadGeo.setIndex(rAllIdx);
    const roadMesh = new THREE.Mesh(roadGeo, new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.85 }));
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    // Cliff/Valley terrain skirt
    const cliffGeo = new THREE.BufferGeometry();
    const cAllIdx = [];
    for (let i = 0; i < N; i++) {
      const b = i * 4;
      cAllIdx.push(b, b + 1, b + 4, b + 1, b + 5, b + 4);
      cAllIdx.push(b + 2, b + 3, b + 6, b + 3, b + 7, b + 6);
    }
    cliffGeo.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
    cliffGeo.setAttribute('normal', new THREE.Float32BufferAttribute(cNorm, 3));
    cliffGeo.setIndex(cAllIdx);
    cliffGeo.computeVertexNormals();
    const cliffMesh = new THREE.Mesh(
      cliffGeo,
      new THREE.MeshStandardMaterial({ map: turfTex, color: this.biome.turfColor, roughness: 0.94 })
    );
    cliffMesh.receiveShadow = true;
    scene.add(cliffMesh);

    // 2. Timber Bridges with Support Pilings & Wooden Guardrails
    const timberMat = new THREE.MeshStandardMaterial({ map: timberTex, color: 0x92400e, roughness: 0.9 });
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.95 });
    for (const br of this.bridges) {
      const steps = 16;
      for (let k = 0; k < steps; k++) {
        const dA = br.startD + (k / steps) * (br.endD - br.startD);
        const dB = br.startD + ((k + 1) / steps) * (br.endD - br.startD);
        const sA = this.spline.sampleAt((dA + dB) * 0.5);
        const segLen = (dB - dA) + 0.35;
        const deck = new THREE.Mesh(new THREE.BoxGeometry(br.halfW * 2, 0.45, segLen), timberMat);
        deck.position.copy(sA.pos).add(new THREE.Vector3(0, -0.18, 0));
        deck.lookAt(sA.pos.clone().add(sA.tangent));
        deck.receiveShadow = true;
        scene.add(deck);

        if (k % 4 === 0) {
          for (const side of [-1, 1]) {
            const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 22, 6), darkWoodMat);
            piling.position.copy(sA.pos).addScaledVector(sA.right, side * (br.halfW - 0.5));
            piling.position.y -= 11;
            scene.add(piling);
          }
        }
      }
    }

    // 3. Instanced Pine Trees, Cliff Boulders, Guardrail Posts & Winch Anchor Pylons
    const q = String(this.quality || 'HIGH').toUpperCase();
    const treeCount = q === 'LOW' ? 45 : (q === 'MED' ? 80 : 120);
    const pineGeo = new THREE.ConeGeometry(2.8, 11, 6);
    const pineMat = new THREE.MeshStandardMaterial({ color: this.biome.isSnow ? 0x1e3a3a : 0x166534, roughness: 0.9 });
    const pines = new THREE.InstancedMesh(pineGeo, pineMat, treeCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < treeCount; i++) {
      const d = 40 + (i / treeCount) * (this.trackLength - 60);
      const s = this.spline.sampleAt(d);
      const side = i % 2 === 0 ? -1 : 1;
      const offset = this.halfRoad + 4.5 + ((i * 17) % 14);
      dummy.position.copy(s.pos).addScaledVector(s.right, side * offset);
      dummy.position.y += 4.2 - (offset - this.halfRoad) * 0.35;
      const sc = 0.75 + ((i * 7) % 10) * 0.06;
      dummy.scale.set(sc, sc * 1.15, sc);
      dummy.rotation.y = i * 1.1;
      dummy.updateMatrix();
      pines.setMatrixAt(i, dummy.matrix);
    }
    scene.add(pines);

    // Winch Anchor Pylons along the route (glowing cyan/amber beacons)
    this.winchPylons = [];
    const pylonMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 });
    const beaconMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.6 });
    const pylonSpacing = 145;
    for (let d = 120; d < this.trackLength - 80; d += pylonSpacing) {
      if (this._isOnBridge(d)) continue;
      const s = this.spline.sampleAt(d);
      const side = (Math.floor(d / pylonSpacing) % 2 === 0) ? -1 : 1;
      const pos = s.pos.clone().addScaledVector(s.right, side * (this.halfRoad + 1.2));
      const group = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 4.2, 8), pylonMat);
      post.position.y = 2.1;
      const light = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), beaconMat);
      light.position.y = 4.35;
      group.add(post, light);
      group.position.copy(pos);
      scene.add(group);
      this.winchPylons.push({ dist: d, pos: pos.clone().add(new THREE.Vector3(0, 3.2, 0)) });
    }

    // Summit Depot Finish Arch
    const sFin = this.spline.sampleAt(this.trackLength);
    const depot = new THREE.Group();
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.3 });
    const archMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0xf59e0b, emissiveIntensity: 0.5 });
    for (const side of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.4, 9.5, 1.4), pillarMat);
      p.position.set(side * (this.halfRoad + 0.6), 4.75, 0);
      depot.add(p);
    }
    const banner = new THREE.Mesh(new THREE.BoxGeometry(this.roadWidth + 2.8, 2.2, 1.2), archMat);
    banner.position.set(0, 8.6, 0);
    depot.add(banner);
    depot.position.copy(sFin.pos);
    depot.lookAt(sFin.pos.clone().add(sFin.tangent));
    scene.add(depot);
  }

  _buildHazardsAndTraffic(scene, lvl, hazardDensity) {
    this.mudZones = [];
    this.iceZones = [];
    this.boulders = [];
    this.traffic = [];

    const mudMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.98 });
    const iceMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.82 });

    // Mud & Ice Patches
    const patchCount = Math.round((4 + lvl * 0.55) * hazardDensity);
    for (let i = 0; i < patchCount; i++) {
      const d = 140 + (i / patchCount) * (this.trackLength - 240);
      if (this._isOnBridge(d)) continue;
      const isIce = this.biome.isSnow ? (i % 4 !== 0) : (lvl >= 12 && i % 3 === 0);
      const s = this.spline.sampleAt(d);
      const lat = ((i * 37) % 3 - 1) * (this.halfRoad * 0.42);
      const len = 18 + (i % 3) * 6;
      const w = 4.4;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, len), isIce ? iceMat : mudMat);
      mesh.position.copy(s.pos).addScaledVector(s.right, lat);
      mesh.position.y += 0.04;
      mesh.lookAt(mesh.position.clone().add(s.tangent));
      mesh.rotateX(-Math.PI / 2);
      scene.add(mesh);
      const zone = { dist: d, lat, halfW: w * 0.5, halfLen: len * 0.5 };
      if (isIce) this.iceZones.push(zone);
      else this.mudZones.push(zone);
    }

    // Falling Boulders with Telegraph Rings (Rockslide & higher levels)
    const boulderCount = Math.round((lvl >= 4 ? 3 + lvl * 0.45 : 2) * hazardDensity);
    const rockGeo = new THREE.DodecahedronGeometry(1.35, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.92 });
    const ringGeo = new THREE.RingGeometry(1.5, 2.2, 20);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide, transparent: true, opacity: 0.78 });
    for (let i = 0; i < boulderCount; i++) {
      const d = 220 + (i / boulderCount) * (this.trackLength - 320);
      if (this._isOnBridge(d)) continue;
      const s = this.spline.sampleAt(d);
      const lat = ((i * 53) % 5 - 2) * (this.halfRoad * 0.34);
      const targetPos = s.pos.clone().addScaledVector(s.right, lat);
      const mesh = new THREE.Mesh(rockGeo, rockMat);
      mesh.position.copy(targetPos).add(new THREE.Vector3(0, 22, 0));
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.copy(targetPos).add(new THREE.Vector3(0, 0.08, 0));
      ring.lookAt(ring.position.clone().add(s.tangent));
      ring.rotateX(-Math.PI / 2);
      scene.add(mesh, ring);
      this.boulders.push({ dist: d, lat, targetY: targetPos.y + 1.1, mesh, ring, dropped: false, hit: false });
    }

    // Oncoming / Slow Convoy Traffic
    const trafficCount = Math.min(10, 2 + Math.floor(lvl / 3));
    for (let i = 0; i < trafficCount; i++) {
      const d = 260 + (i / trafficCount) * (this.trackLength - 380);
      const lane = (i % 2 === 0 ? -1 : 1) * (this.halfRoad * 0.45);
      const oncoming = i % 2 === 1;
      const rig = this._buildHaulTruck({
        bodyColor: oncoming ? 0x0284c7 : 0x475569,
        accentColor: 0x0f172a,
        isNight: this.biome.isNight,
        isBoss: false,
        scale: 0.85
      });
      scene.add(rig.group);
      this.traffic.push({
        dist: d,
        lat: lane,
        speed: oncoming ? -(18 + lvl * 0.4) : (16 + lvl * 0.3),
        rig,
        nearMissed: false,
        hit: false
      });
    }

    // Boss Hauler Duel on stages 5, 10, 15, 20, 25, 30
    this.boss = null;
    if (this.isBossStage) {
      const bossRig = this._buildHaulTruck({
        bodyColor: 0x991b1b,
        accentColor: 0x18181b,
        isNight: this.biome.isNight,
        isBoss: true,
        scale: 1.15
      });
      scene.add(bossRig.group);
      this.boss = {
        dist: 34,
        lat: -this.halfRoad * 0.35,
        speed: this.maxHighSpeed * 0.72,
        rig: bossRig
      };
    }
  }

  _buildHaulTruck({ bodyColor, accentColor, isNight, isBoss, scale = 1 }) {
    const group = new THREE.Group();
    const chassisMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.7, metalness: 0.4 });
    const cabMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.42, metalness: 0.35 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.8 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.8 });

    // Heavy frame
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.45, 7.2), chassisMat);
    frame.position.set(0, 0.85, 0);
    frame.castShadow = true;
    group.add(frame);

    // Cab
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.75, 2.2), cabMat);
    cab.position.set(0, 1.85, 1.85);
    cab.castShadow = true;
    group.add(cab);

    // Hood & Grille
    const hood = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.15, 1.2), cabMat);
    hood.position.set(0, 1.55, 3.25);
    group.add(hood);

    // Windshield
    const wind = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.72, 0.15), glassMat);
    wind.position.set(0, 2.1, 2.94);
    group.add(wind);

    // Amber Roof Beacons
    const beaconMat = new THREE.MeshStandardMaterial({
      color: isBoss ? 0xef4444 : 0xf59e0b,
      emissive: isBoss ? 0xef4444 : 0xf59e0b,
      emissiveIntensity: 1.5
    });
    for (const sx of [-0.65, 0.65]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.24, 8), beaconMat);
      b.position.set(sx, 2.82, 2.0);
      group.add(b);
    }

    // Headlights (functional spotlight on Night stage)
    const hlMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: isNight ? 2.4 : 1.0 });
    for (const sx of [-0.78, 0.78]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.12), hlMat);
      hl.position.set(sx, 1.35, 3.86);
      group.add(hl);
    }
    if (isNight && !isBoss && scale === 1) {
      const spot = new THREE.SpotLight(0xfef9c3, 45, 75, Math.PI / 4.5, 0.5, 1.2);
      spot.position.set(0, 1.6, 3.9);
      spot.target.position.set(0, 0, 28);
      group.add(spot, spot.target);
    }

    // Brake / Tail Lights
    const tailMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.7 });
    const tailLights = [];
    for (const sx of [-0.85, 0.85]) {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.12), tailMat.clone());
      tl.position.set(sx, 1.05, -3.62);
      group.add(tl);
      tailLights.push(tl);
    }

    // 6x6 Tires & Alloy Rims
    const wheels = [];
    const wheelGeo = new THREE.CylinderGeometry(0.58, 0.58, 0.46, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.48, 10);
    rimGeo.rotateZ(Math.PI / 2);
    const zPos = [2.6, -0.8, -2.5];
    for (let idx = 0; idx < zPos.length; idx++) {
      for (const sx of [-1.22, 1.22]) {
        const wPivot = new THREE.Group();
        const tire = new THREE.Mesh(wheelGeo, tireMat);
        const rim = new THREE.Mesh(rimGeo, rimMat);
        wPivot.add(tire, rim);
        wPivot.position.set(sx, 0.58, zPos[idx]);
        group.add(wPivot);
        wheels.push({ pivot: wPivot, isFront: idx === 0 });
      }
    }

    // Flatbed & Articulated Cargo Pivot
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.25, 4.1), chassisMat);
    bed.position.set(0, 1.15, -1.45);
    group.add(bed);

    const cargoPivot = new THREE.Group();
    cargoPivot.position.set(0, 1.28, -1.45);
    group.add(cargoPivot);

    group.scale.setScalar(scale);
    return { group, cargoPivot, wheels, tailLights };
  }

  _buildCargoMesh(cargo) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: cargo.color, roughness: 0.55, metalness: 0.25 });
    const strapMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 });

    if (cargo.id === 'logs') {
      const logGeo = new THREE.CylinderGeometry(0.32, 0.34, 3.6, 8);
      logGeo.rotateX(Math.PI / 2);
      for (const [x, y] of [[-0.65, 0.32], [0, 0.32], [0.65, 0.32], [-0.32, 0.88], [0.32, 0.88], [0, 1.42]]) {
        const m = new THREE.Mesh(logGeo, mat);
        m.position.set(x, y, 0);
        g.add(m);
      }
    } else if (cargo.id === 'fuel') {
      const drumGeo = new THREE.CylinderGeometry(0.42, 0.42, 1.15, 12);
      for (const x of [-0.55, 0.55]) {
        for (const z of [-0.95, 0, 0.95]) {
          const d = new THREE.Mesh(drumGeo, mat);
          d.position.set(x, 0.58, z);
          g.add(d);
        }
      }
    } else if (cargo.id === 'radar') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 2.2), new THREE.MeshStandardMaterial({ color: 0x334155 }));
      base.position.y = 0.35;
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.25, 0.6, 14), mat);
      dish.position.set(0, 1.25, 0);
      dish.rotation.x = 0.4;
      g.add(base, dish);
    } else {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.35, 3.2), mat);
      crate.position.y = 0.68;
      g.add(crate);
    }

    // Yellow tie-down straps
    for (const z of [-1.0, 1.0]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(2.18, 1.42, 0.14), strapMat);
      strap.position.set(0, 0.7, z);
      g.add(strap);
    }
    return g;
  }

  _mountCargoWidget() {
    const parent = this.canvas.parentElement || document.body;
    parent.querySelectorAll('.va-rac12-widget').forEach((n) => n.remove());
    const el = document.createElement('div');
    el.className = 'va-rac12-widget';
    el.style.cssText = [
      'position:absolute', 'left:12px', 'bottom:144px', 'z-index:26',
      'display:flex', 'align-items:center', 'gap:8px', 'pointer-events:auto'
    ].join(';');

    el.innerHTML = `
      <div style="background:rgba(14,10,14,0.88);border:1px solid rgba(255,179,109,0.38);border-radius:10px;padding:6px 10px;min-width:136px;">
        <div style="font-size:9px;font-weight:800;color:#fbbf24;letter-spacing:0.06em;">CARGO TILT • ${this.cargoType.name}</div>
        <div style="position:relative;height:8px;background:rgba(255,255,255,0.14);border-radius:99px;margin:5px 0;">
          <div style="position:absolute;left:50%;top:-2px;width:2px;height:12px;background:#fff0dc;transform:translateX(-50%);"></div>
          <div class="r12-tilt-dot" style="position:absolute;left:50%;top:-3px;width:12px;height:14px;border-radius:4px;background:#22c55e;transform:translateX(-50%);"></div>
        </div>
        <div class="r12-winch-txt" style="font-size:9px;font-weight:700;color:#94a3b8;">HIGH RANGE [E]</div>
      </div>
      <button type="button" class="r12-low-btn" style="min-width:68px;min-height:48px;border-radius:12px;background:rgba(245,158,11,0.24);border:1.5px solid #f59e0b;color:#fef3c7;font-size:11px;font-weight:900;cursor:pointer;touch-action:manipulation;padding:6px 10px;">LOW [E]<br><span style="font-size:9px;opacity:0.85;">WINCH</span></button>
    `;
    parent.appendChild(el);
    this._cargoWidget = el;
    this._tiltDot = el.querySelector('.r12-tilt-dot');
    this._winchTxt = el.querySelector('.r12-winch-txt');
    this._lowBtn = el.querySelector('.r12-low-btn');
    this._lowBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this._toggleLowGear();
    });
  }

  _toggleLowGear() {
    this.lowGear = !this.lowGear;
    this.racingAudio?.playShift();
    if (this.sound?.click) this.sound.click();
    this._showBanner(this.lowGear ? 'LOW TORQUE + WINCH ARMED' : 'HIGH RANGE ENGAGED', 1.2);
  }

  _cycleCamera() {
    this.camIdx = (this.camIdx + 1) % CAMERA_MODES.length;
    this._showBanner(`CAM: ${CAMERA_MODES[this.camIdx]}`, 1.0);
  }

  _showBanner(text, dur = 1.6) {
    this.bannerText = text;
    this.bannerTimer = dur;
  }

  update(dt) {
    if (!this.racingAudio?.started && (this.input.anyDown(['KeyW', 'ArrowUp', 'KeyA', 'KeyD', 'Space']) || this.racingHud?.touch?.up)) {
      this.racingAudio?.start();
    }

    if (this.input.consumePress('KeyE') || this.input.consumePress('ShiftLeft') || this.input.consumePress('ShiftRight')) {
      this._toggleLowGear();
    }
    if (this.input.consumePress('KeyC')) {
      this._cycleCamera();
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerText = '';
    }
    if (this.warnCooldown > 0) this.warnCooldown -= dt;
    if (this.joltCooldown > 0) this.joltCooldown -= dt;

    // Handle gorge/cliff fall animation
    if (this.falling) {
      this.fallVy -= 28 * dt;
      this.fallY += this.fallVy * dt;
      this.truck.group.position.y += this.fallVy * dt;
      this.truck.group.rotation.z += 2.2 * dt;
      this.ctx3d.camera.lookAt(this.truck.group.position);
      if (this.fallY < -14) {
        this.failGame();
      }
      return;
    }

    this.elapsedTime += dt;
    this.timeLeft -= dt;

    // Read Keyboard + RacingHud Touch + Portal touchControls
    const rt = this.racingHud?.touch || {};
    const pt = this.touchControls || {};
    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']) || !!rt.up || !!pt.gas;
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']) || !!rt.down || !!pt.brake;
    const steer =
      ((this.input.anyDown(['KeyD', 'ArrowRight']) || !!rt.right || !!pt.steerRight) ? 1 : 0) -
      ((this.input.anyDown(['KeyA', 'ArrowLeft']) || !!rt.left || !!pt.steerLeft) ? 1 : 0);
    const drifting = this.input.anyDown(['Space']) || !!rt.drift || !!pt.drift;
    const nitroHeld = this.input.anyDown(['KeyX', 'KeyN']) || !!rt.nitro;

    // Overboost / Nitrous
    const boosting = nitroHeld && this.nitro > 3 && throttle;
    if (boosting) {
      this.nitro = Math.max(0, this.nitro - 28 * dt);
    } else {
      this.nitro = Math.min(100, this.nitro + 2.8 * dt);
    }

    // Terrain checks
    const onBridge = this._isOnBridge(this.dist);
    let inMud = false;
    let onIce = false;
    for (const mz of this.mudZones) {
      if (Math.abs(this.dist - mz.dist) < mz.halfLen && Math.abs(this.lat - mz.lat) < mz.halfW + 0.9) {
        inMud = true;
        break;
      }
    }
    for (const iz of this.iceZones) {
      if (Math.abs(this.dist - iz.dist) < iz.halfLen && Math.abs(this.lat - iz.lat) < iz.halfW + 0.9) {
        onIce = true;
        break;
      }
    }

    // Proximity Winch Anchor Check
    this.winchActive = false;
    this.winchTarget = null;
    if (this.lowGear) {
      for (const py of this.winchPylons) {
        if (Math.abs(this.dist - py.dist) < 16 && (inMud || Math.abs(this.cargoTilt) > 0.35)) {
          this.winchActive = true;
          this.winchTarget = py.pos;
          break;
        }
      }
    }

    // Speed & Grade Torque Physics
    const gradePenalty = this.lowGear ? 4.5 : 18.0 * (this.climbGrade / 0.15);
    const mudCap = inMud ? (this.lowGear ? 36 : 19) : 999;
    const baseMax = this.lowGear ? this.maxLowSpeed : this.maxHighSpeed;
    const targetMax = Math.min(mudCap, boosting ? baseMax + 24 : baseMax);
    const accel = (this.lowGear ? 44 : 26) + (boosting ? 28 : 0);

    if (throttle) {
      if (this.speed < targetMax) {
        this.speed = Math.min(targetMax, this.speed + Math.max(8, accel - gradePenalty * 0.4) * dt);
      } else {
        this.speed = Math.max(targetMax, this.speed - 14 * dt);
      }
    } else if (brake) {
      this.speed = Math.max(0, this.speed - 56 * dt);
    } else {
      this.speed = Math.max(0, this.speed - (12 + gradePenalty * 0.45) * dt);
    }

    // Lateral Steering & Ice Slip
    const steerGrip = onIce ? 0.38 : (drifting ? 1.32 : 1.0);
    const steerRate = (13.5 + (this.speed / 70) * 5) * steerGrip;
    const targetLatVel = steer * steerRate;
    this.latVel = THREE.MathUtils.lerp(this.latVel, targetLatVel, (onIce ? 2.5 : 8.5) * dt);
    this.lat += this.latVel * dt;
    this.dist += this.speed * dt;

    // Sample spline at current distance
    const s = this.spline.sampleAt(this.dist, this._sampleOut);

    // Bridge / Unguarded Gorge Fall Check
    const edgeLimit = onBridge ? onBridge.halfW : this.halfRoad;
    if (Math.abs(this.lat) > edgeLimit + 1.1) {
      if (onBridge || this.level >= 6) {
        this.falling = true;
        this.fallY = 0;
        this.fallVy = 2;
        this.failReason = 'PLUNGED INTO GORGE!';
        this._showBanner(this.failReason, 2.5);
        this.racingAudio?.playCrash();
        return;
      } else {
        // Guardrail bounce on early stages
        this.lat = Math.sign(this.lat) * edgeLimit;
        this.speed *= 0.72;
        this.cargoIntegrity = Math.max(0, this.cargoIntegrity - 6);
        this.racingAudio?.playCrash();
      }
    }

    // Spring-damped Cargo Center-of-Gravity Tilt Physics
    const latG = (steer * (this.speed / 48)) + (s.curvature * (this.speed / 58) * 1.4);
    const windForce = this.biome.crosswind * Math.sin(this.elapsedTime * 1.3);
    const plankJolt = (onBridge && this.speed > 12 && this.joltCooldown <= 0) ? ((Math.random() - 0.5) * 0.45) : 0;
    if (plankJolt !== 0) this.joltCooldown = 0.28;

    const tiltSens = (this.lowGear ? 0.46 : 1.0) * (this.winchActive ? 0.4 : 1.0);
    const springK = this.winchActive ? 16.0 : 8.5;
    const damping = this.lowGear ? 6.2 : 4.2;

    const tiltAccel = (latG * tiltSens * 10.5) + windForce * 4.5 + plankJolt * 18 - springK * this.cargoTilt - damping * this.cargoTiltVel;
    this.cargoTiltVel += tiltAccel * dt;
    this.cargoTilt += this.cargoTiltVel * dt;

    if (Math.abs(this.cargoTilt) > 0.65) {
      const drain = (16 + (Math.abs(this.cargoTilt) - 0.65) * 32) * this.fragilityScale;
      this.cargoIntegrity = Math.max(0, this.cargoIntegrity - drain * dt);
      if (this.warnCooldown <= 0) {
        this.racingAudio?.playTone(480, 360, 0.08, 'triangle', 0.14);
        this.warnCooldown = 0.45;
      }
    }
    if (Math.abs(this.cargoTilt) >= 1.0) {
      this.failReason = 'CARGO ROLLOVER!';
      this._showBanner(this.failReason, 2.5);
      this.racingAudio?.playCrash();
      this.failGame();
      return;
    }

    // Clean cornering nitro recharge
    if (Math.abs(s.curvature) > 0.12 && this.speed > 36 && Math.abs(this.cargoTilt) < 0.55) {
      this.nitro = Math.min(100, this.nitro + 8 * dt);
    }

    // Update Player Truck Transform & Wheels
    this.truck.group.position.copy(s.pos).addScaledVector(s.right, this.lat);
    const lookTarget = this.truck.group.position.clone().add(s.tangent).addScaledVector(s.right, this.latVel * 0.015);
    this.truck.group.lookAt(lookTarget);
    this.truck.cargoPivot.rotation.z = -this.cargoTilt * 0.48;
    for (const w of this.truck.wheels) {
      w.pivot.children[0].rotation.x += this.speed * dt * 1.4;
      w.pivot.children[1].rotation.x += this.speed * dt * 1.4;
      if (w.isFront) w.pivot.rotation.y = -steer * 0.35;
    }
    for (const tl of this.truck.tailLights) {
      tl.material.emissiveIntensity = brake ? 2.6 : 0.7;
    }

    // Update Winch Cable Visual
    if (this.winchActive && this.winchTarget) {
      const truckTop = this.truck.group.position.clone().add(new THREE.Vector3(0, 2.4, 0));
      this.winchLine.geometry.setFromPoints([truckTop, this.winchTarget]);
      this.winchLine.visible = true;
    } else {
      this.winchLine.visible = false;
    }

    // Update Boulders
    for (const b of this.boulders) {
      const dz = b.dist - this.dist;
      if (!b.dropped && dz < 65 && dz > -5) {
        b.dropped = true;
      }
      if (b.dropped && b.mesh.position.y > b.targetY) {
        b.mesh.position.y = Math.max(b.targetY, b.mesh.position.y - 34 * dt);
      }
      if (!b.hit && Math.abs(dz) < 2.6 && Math.abs(this.lat - b.lat) < 2.2) {
        b.hit = true;
        this.speed *= 0.48;
        this.cargoIntegrity = Math.max(0, this.cargoIntegrity - 18 * this.fragilityScale);
        this.cargoTiltVel += (Math.random() > 0.5 ? 1 : -1) * 1.4;
        this.racingAudio?.playCrash();
        this._showBanner('BOULDER IMPACT!', 1.1);
        this.fx3d?.spawn(this.truck.group.position.x, this.truck.group.position.y + 1.5, this.truck.group.position.z, { count: 14, color: '#f97316', speed: 12, gravity: 18 });
      }
    }

    // Update Traffic & Near-Misses
    for (const tr of this.traffic) {
      tr.dist = THREE.MathUtils.clamp(tr.dist + tr.speed * dt, 30, this.trackLength - 30);
      const ts = this.spline.sampleAt(tr.dist);
      tr.rig.group.position.copy(ts.pos).addScaledVector(ts.right, tr.lat);
      const dir = tr.speed >= 0 ? ts.tangent : ts.tangent.clone().negate();
      tr.rig.group.lookAt(tr.rig.group.position.clone().add(dir));

      const dz = Math.abs(this.dist - tr.dist);
      const dx = Math.abs(this.lat - tr.lat);
      if (!tr.hit && dz < 4.8 && dx < 2.15) {
        tr.hit = true;
        this.speed *= 0.42;
        this.cargoIntegrity = Math.max(0, this.cargoIntegrity - 22 * this.fragilityScale);
        this.racingAudio?.playCrash();
        this._showBanner('TRAFFIC COLLISION!', 1.2);
      } else if (!tr.nearMissed && !tr.hit && dz < 5.5 && dx >= 2.15 && dx < 3.8 && this.speed > 32) {
        tr.nearMissed = true;
        this.nearMisses++;
        this.nitro = Math.min(100, this.nitro + 22);
        this.racingAudio?.playPickup();
        this._showBanner('NEAR MISS! +NITRO', 0.9);
      }
    }

    // Update Boss Hauler AI
    if (this.boss) {
      const gap = this.dist - this.boss.dist;
      const bs = this.spline.sampleAt(this.boss.dist);
      const curveBrake = Math.abs(bs.curvature) > 0.16 ? 0.82 : 1.0;
      const rubber = gap > 25 ? 1.12 : (gap < -35 ? 0.92 : 1.0);
      const targetBossSpd = this.maxHighSpeed * 0.84 * curveBrake * rubber;
      this.boss.speed = THREE.MathUtils.lerp(this.boss.speed, targetBossSpd, 3 * dt);
      this.boss.dist = Math.min(this.trackLength + 10, this.boss.dist + this.boss.speed * dt);
      this.boss.rig.group.position.copy(bs.pos).addScaledVector(bs.right, this.boss.lat);
      this.boss.rig.group.lookAt(this.boss.rig.group.position.clone().add(bs.tangent));
      for (const w of this.boss.rig.wheels) {
        w.pivot.children[0].rotation.x += this.boss.speed * dt * 1.2;
      }
    }

    // Particles (exhaust, mud, drift, boost, snow/rain)
    if (this.speed > 10 && Math.random() < (boosting ? 0.85 : (inMud ? 0.7 : 0.3))) {
      const pPos = this.truck.group.position;
      this.fx3d?.spawn(pPos.x, pPos.y + 0.5, pPos.z, {
        count: boosting ? 3 : 1,
        color: boosting ? '#38bdf8' : (inMud ? '#78350f' : (drifting ? '#e2e8f0' : '#94a3b8')),
        speed: boosting ? 9 : 4,
        gravity: 6
      });
    }
    if ((this.biome.isSnow || this.biome.isRain) && Math.random() < 0.65) {
      const p = this.truck.group.position;
      this.fx3d?.spawn(
        p.x + (Math.random() - 0.5) * 26,
        p.y + 12,
        p.z - 16 + (Math.random() - 0.5) * 18,
        { count: 2, color: this.biome.isSnow ? '#f8fafc' : '#93c5fd', speed: 2, gravity: this.biome.isSnow ? 4 : 18 }
      );
    }

    // Shadow light tracking
    if (this.sunLight) {
      this.sunLight.position.copy(this.truck.group.position).add(new THREE.Vector3(35, 55, 25));
      this.sunLight.target.position.copy(this.truck.group.position);
    }

    // Multi-Camera Update
    this._updateCamera(dt, s, boosting);

    // Audio Update
    this.racingAudio?.update({
      speedRatio: Math.min(1, this.speed / this.maxHighSpeed),
      rpmRatio: Math.min(1, 0.18 + (this.speed / (this.lowGear ? this.maxLowSpeed : this.maxHighSpeed)) * 0.82),
      braking: brake,
      drifting: drifting || onIce,
      boosting,
      rain: this.biome.isRain || this.biome.isSnow
    });

    // Score & End Conditions
    this.reportScore(this.dist * 0.5 + this.cargoIntegrity * 8 + this.nearMisses * 150);

    if (this.cargoIntegrity <= 0) {
      this.failReason = 'CARGO DESTROYED!';
      this.failGame();
    } else if (this.timeLeft <= 0) {
      this.failReason = 'TIME EXPIRED!';
      this.failGame();
    } else if (this.dist >= this.trackLength) {
      this.racingAudio?.playVictory();
      const beatBoss = !this.boss || this.dist >= this.boss.dist;
      let stars = 1;
      if (this.cargoIntegrity >= 85 && beatBoss && (this.stageMode.id !== 'TIME' || this.elapsedTime <= this.parTime)) {
        stars = 3;
      } else if (this.cargoIntegrity >= 60) {
        stars = 2;
      }
      this.finishStage(stars);
    }
  }

  _updateCamera(dt, s, boosting) {
    const cam = this.ctx3d.camera;
    const mode = CAMERA_MODES[this.camIdx];
    const tp = this.truck.group.position;

    let desiredPos, desiredLook;
    if (mode === 'COCKPIT') {
      desiredPos = tp.clone().add(new THREE.Vector3(0, 2.55, 0)).addScaledVector(s.tangent, 1.9);
      desiredLook = tp.clone().add(new THREE.Vector3(0, 2.1, 0)).addScaledVector(s.tangent, 26);
    } else if (mode === 'CARGO') {
      desiredPos = tp.clone().add(new THREE.Vector3(0, 3.3, 0)).addScaledVector(s.tangent, -5.8).addScaledVector(s.right, 2.6);
      desiredLook = tp.clone().add(new THREE.Vector3(0, 1.9, 0)).addScaledVector(s.tangent, 6);
    } else {
      const distBack = boosting ? 13.8 : 11.8;
      desiredPos = tp.clone().add(new THREE.Vector3(0, 5.6, 0)).addScaledVector(s.tangent, -distBack);
      desiredLook = tp.clone().add(new THREE.Vector3(0, 2.0, 0)).addScaledVector(s.tangent, 18);
    }

    const lerpRate = mode === 'COCKPIT' ? 22 : 9.5;
    this.camPos.lerp(desiredPos, Math.min(1, lerpRate * dt));
    this.camLook.lerp(desiredLook, Math.min(1, lerpRate * dt));
    cam.position.copy(this.camPos);
    cam.lookAt(this.camLook);
  }

  renderHud() {
    if (!this.racingHud) return;

    // Update custom Cargo Tilt & Winch widget
    if (this._tiltDot) {
      const pct = THREE.MathUtils.clamp(50 + this.cargoTilt * 48, 4, 96);
      this._tiltDot.style.left = `${pct.toFixed(1)}%`;
      this._tiltDot.style.background = Math.abs(this.cargoTilt) > 0.65 ? '#ef4444' : (Math.abs(this.cargoTilt) > 0.4 ? '#f59e0b' : '#22c55e');
    }
    if (this._winchTxt) {
      this._winchTxt.textContent = this.winchActive ? 'WINCH LOCKED!' : (this.lowGear ? 'LOW TORQUE [E]' : 'HIGH RANGE [E]');
      this._winchTxt.style.color = this.winchActive ? '#38bdf8' : (this.lowGear ? '#fbbf24' : '#94a3b8');
    }
    if (this._lowBtn) {
      this._lowBtn.style.background = this.lowGear ? 'rgba(56,189,248,0.34)' : 'rgba(245,158,11,0.24)';
      this._lowBtn.style.borderColor = this.lowGear ? '#38bdf8' : '#f59e0b';
    }

    const rank = this.boss ? (this.dist >= this.boss.dist ? '1st / 2' : '2nd / 2') : 'SOLO HAUL';
    const gapText = this.boss
      ? `${this.dist >= this.boss.dist ? '+' : '-'}${Math.abs(Math.round(this.dist - this.boss.dist))}m BOSS`
      : `${Math.round(this.climbGrade * 100)}% GRADE`;

    const playerXZ = { x: this.truck.group.position.x, z: this.truck.group.position.z };
    const rivalXZs = this.boss ? [{ x: this.boss.rig.group.position.x, z: this.boss.rig.group.position.z }] : [];

    this.racingHud.update({
      zone: this.biome.name,
      stageLabel: `STAGE ${this.level} / 30 • ${this.stageMode.label}`,
      posText: rank,
      gapText,
      timeLeft: this.timeLeft,
      metaText: `${this.biome.weather} • ${this.stageMode.hint}`,
      progress: Math.min(1, this.dist / this.trackLength),
      objectiveText: `CARGO ${Math.round(this.cargoIntegrity)}% • NEAR-MISS ${this.nearMisses}`,
      speedKmh: Math.round(this.speed * 2.0),
      rpmRatio: Math.min(1, 0.15 + (this.speed / (this.lowGear ? this.maxLowSpeed : this.maxHighSpeed)) * 0.85),
      gear: this.lowGear ? 'L' : 'H',
      nitro: this.nitro,
      tokens: this.nearMisses,
      camName: CAMERA_MODES[this.camIdx],
      hp: this.cargoIntegrity,
      banner: this.paused ? 'PAUSED — PRESS P TO RESUME' : this.bannerText,
      playerXZ,
      rivalXZs
    });
  }

  teardownScene() {
    if (this._cargoWidget) {
      this._cargoWidget.remove();
      this._cargoWidget = null;
    }
    if (this.racingAudio) {
      this.racingAudio.stop();
      this.racingAudio = null;
    }
    if (this.racingHud) {
      this.racingHud.destroy();
      this.racingHud = null;
    }
    super.teardownScene();
  }
}

export default CargoKingsSummitHaul;
