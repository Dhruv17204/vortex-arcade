import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createRoadTexture, createSurfaceTexture, createVehicleMesh } from '../shared/v2/three-kit.js';
import { RacingHud } from '../shared/v2/racing-hud.js';
import { RacingAudioEngine } from '../shared/v2/racing-audio.js';

const BIOMES = [
  {
    name: 'CEDAR PASS',
    bg: 0x050814,
    fogColor: 0x0b1324,
    fogDensity: 0.012,
    skyColor: 0x312e81,
    groundColor: 0x0f172a,
    sunColor: 0x93c5fd,
    sunIntensity: 1.15,
    terrainTint: 0x0f2e1f,
    asphalt: '#141821',
    edge: '#ef4444',
    lampColor: 0xf97316,
    grip: 1.0,
    weather: 'none'
  },
  {
    name: 'VOLCANIC SWITCHBACKS',
    bg: 0x12090d,
    fogColor: 0x1e1116,
    fogDensity: 0.0145,
    skyColor: 0x7c2d12,
    groundColor: 0x1c1214,
    sunColor: 0xfdba74,
    sunIntensity: 1.1,
    terrainTint: 0x291a18,
    asphalt: '#18151a',
    edge: '#f97316',
    lampColor: 0xfbbf24,
    grip: 0.97,
    weather: 'ash'
  },
  {
    name: 'LAKESIDE TOLLWAY',
    bg: 0x04101c,
    fogColor: 0x0a1e32,
    fogDensity: 0.0155,
    skyColor: 0x0e7490,
    groundColor: 0x081c2c,
    sunColor: 0x7dd3fc,
    sunIntensity: 1.05,
    terrainTint: 0x0c2d48,
    asphalt: '#111923',
    edge: '#38bdf8',
    lampColor: 0x38bdf8,
    grip: 0.91,
    weather: 'rain'
  },
  {
    name: 'SUMMIT SHRINE ROAD',
    bg: 0x070a18,
    fogColor: 0x111730,
    fogDensity: 0.0165,
    skyColor: 0x4338ca,
    groundColor: 0x111827,
    sunColor: 0xc7d2fe,
    sunIntensity: 1.2,
    terrainTint: 0x1e293b,
    asphalt: '#151924',
    edge: '#f43f5e',
    lampColor: 0xf43f5e,
    grip: 0.94,
    weather: 'snow'
  }
];

const STAGE_MODES = ['SPRINT', 'DRIFT TRIAL', 'NEAR-MISS RUSH', 'TIME ATTACK', 'SURVIVAL'];
const CAMERAS = ['CHASE', 'BUMPER', 'COCKPIT'];

function getStageConfig(level) {
  const lvl = Math.max(1, Math.min(30, level));
  const biomeIdx = lvl <= 7 ? 0 : lvl <= 15 ? 1 : lvl <= 22 ? 2 : 3;
  const biome = BIOMES[biomeIdx];
  const isBoss = lvl % 5 === 0;
  const bossName = lvl % 10 === 0 ? 'HARUTO [IRON GRIP]' : 'AOI [RED COMET]';
  const mode = isBoss ? 'BOSS DUEL' : STAGE_MODES[(lvl - 1) % STAGE_MODES.length];

  const trackLength = 2100 + (lvl - 1) * 180;
  const curveAmp = 4.5 + Math.min(7.5, lvl * 0.25);
  const curveFreq = 0.0085 + Math.min(0.006, lvl * 0.00018);
  const slopeGrade = 0.045 + Math.min(0.035, lvl * 0.0011);

  const timeScale = mode === 'TIME ATTACK' ? 0.86 : 1.0;
  const parTime = Math.round((trackLength / 54 + 14) * timeScale);

  const targetDrift = mode === 'DRIFT TRIAL' ? Math.round(1100 + lvl * 135) : 0;
  const targetNearMiss = mode === 'NEAR-MISS RUSH' ? Math.min(18, 4 + Math.floor(lvl * 0.45)) : 0;
  const trafficCount = mode === 'TIME ATTACK'
    ? Math.min(10, 3 + Math.floor(lvl * 0.25))
    : Math.min(26, 6 + Math.floor(lvl * 0.65));

  return {
    lvl,
    biomeIdx,
    biome,
    isBoss,
    bossName,
    mode,
    trackLength,
    curveAmp,
    curveFreq,
    slopeGrade,
    parTime,
    targetDrift,
    targetNearMiss,
    trafficCount
  };
}

export class TougeLegendsMidnightRun extends BaseThreeGame {
  getControls() {
    return 'W/Up: Throttle • S/Down: Brake • A/D: Steer • Space: Drift • Shift: Nitro • C: Camera • Q/E: Flash • P: Pause';
  }

  getSceneOptions() {
    const cfg = getStageConfig(this.level);
    const b = cfg.biome;
    return {
      bg: b.bg,
      fogColor: b.fogColor,
      fogDensity: b.fogDensity,
      skyColor: b.skyColor,
      groundColor: b.groundColor,
      sunColor: b.sunColor,
      sunIntensity: b.sunIntensity,
      bloomStrength: 0.34,
      bloomThreshold: 0.95
    };
  }

  curveOffset(z) {
    const cfg = this.stageCfg || getStageConfig(this.level);
    const d = Math.max(0, -z);
    // Smooth ramp-in over first 90m so start grid is straight
    const ramp = Math.min(1, d / 90);
    const p1 = Math.sin(z * cfg.curveFreq) * cfg.curveAmp;
    const p2 = Math.sin(z * cfg.curveFreq * 2.15 + 1.1) * (cfg.curveAmp * 0.48);
    return (p1 + p2) * ramp;
  }

  curveDerivative(z) {
    const eps = 1.0;
    return (this.curveOffset(z - eps) - this.curveOffset(z + eps)) / (2 * eps);
  }

  curveCurvature(z) {
    const eps = 2.0;
    return (this.curveOffset(z - eps) - 2 * this.curveOffset(z) + this.curveOffset(z + eps)) / (eps * eps);
  }

  elevationY(z) {
    const cfg = this.stageCfg || getStageConfig(this.level);
    const d = Math.max(0, -z);
    return -d * cfg.slopeGrade + Math.sin(d * 0.015) * 1.4;
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.stageCfg = getStageConfig(this.level);
    const cfg = this.stageCfg;
    const b = cfg.biome;

    // Replace default BaseThreeGame overlay HUD with RacingHud (includes touch controls & minimap)
    if (this.hud) {
      this.hud.destroy();
      this.hud = null;
    }

    this.trackLength = cfg.trackLength;
    this.z = 0;
    this.x = 0;
    this.vx = 0;
    this.speed = 0;
    this.driftAngle = 0;
    this.tireTemp = 48;
    this.brakeFade = 0;
    this.nitro = 75;
    this.hull = 100;
    this.driftPoints = 0;
    this.activeDriftScore = 0;
    this.nearMisses = 0;
    this.tokens = 0;
    this.timeLeft = cfg.parTime;
    this.countdown = 2.4;
    this.camIdx = 0;
    this.headlightFlash = 0;
    this.headlightFlashCd = 0;
    this.bannerMsg = '';
    this.bannerTimer = 0;
    this.gear = 1;
    this.wasGutter = false;
    this.collisionCd = 0;

    // Audio Engine
    this.audio = new RacingAudioEngine(this.sound, { vehicleClass: 'hypercar' });
    this.racingHud = new RacingHud(this.canvas, {
      onCameraSwitch: () => this._cycleCamera(),
      onToggleMute: () => this.audio?.toggleMute() ?? false,
      showMinimap: true
    });

    // Build curved downhill road, gutters & terrain
    this._buildCurvedTrack(scene, cfg);
    this._buildLandmarks(scene, cfg);
    this._buildWeather(scene, cfg);

    // Player Car Rig
    this.playerRig = this._createTougeCar({
      bodyColor: 0xf8fafc,
      accentColor: 0xef4444,
      isPlayer: true
    });
    scene.add(this.playerRig.root);

    // AI Rivals (Boss Duel = 1 fierce Boss, standard = 3 pack rivals)
    this.rivals = [];
    const rivalDefs = cfg.isBoss
      ? [{
          name: cfg.bossName,
          bodyColor: cfg.lvl % 10 === 0 ? 0x334155 : 0xdc2626,
          accentColor: cfg.lvl % 10 === 0 ? 0x10b981 : 0xfacc15,
          z: -20,
          x: -2.2,
          baseSpeed: 64 + cfg.lvl * 0.62,
          isBoss: true
        }]
      : [
          { name: 'RIVAL 1', bodyColor: 0xfacc15, accentColor: 0xef4444, z: -18, x: -2.4, baseSpeed: 58 + cfg.lvl * 0.58 },
          { name: 'RIVAL 2', bodyColor: 0x38bdf8, accentColor: 0x0f172a, z: -34, x: 2.3, baseSpeed: 56 + cfg.lvl * 0.54 },
          { name: 'RIVAL 3', bodyColor: 0xa855f7, accentColor: 0xf43f5e, z: -50, x: -1.8, baseSpeed: 54 + cfg.lvl * 0.50 }
        ];

    for (const rd of rivalDefs) {
      const rig = this._createTougeCar({
        bodyColor: rd.bodyColor,
        accentColor: rd.accentColor,
        isPlayer: false
      });
      scene.add(rig.root);
      this.rivals.push({
        ...rd,
        rig,
        speed: rd.baseSpeed * 0.6,
        targetX: rd.x,
        laneTimer: 1.5 + Math.random() * 2
      });
    }

    // Traffic (Kei trucks & mountain sedans)
    this.traffic = [];
    const step = Math.max(95, (this.trackLength - 260) / Math.max(1, cfg.trafficCount));
    for (let i = 0; i < cfg.trafficCount; i++) {
      const tz = -(140 + i * step + Math.random() * 45);
      if (Math.abs(tz) >= this.trackLength - 90) break;
      const isTruck = i % 3 === 0;
      const laneX = (i % 2 === 0 ? -1 : 1) * (1.8 + Math.random() * 1.4);
      const tRig = this._createTrafficCar(isTruck);
      scene.add(tRig.root);
      this.traffic.push({
        rig: tRig,
        z: tz,
        x: laneX,
        speed: isTruck ? 24 + Math.random() * 6 : 31 + Math.random() * 8,
        passed: false,
        hit: false
      });
    }

    // Minimap spline sample
    const mapPts = [];
    for (let mz = 0; mz >= -this.trackLength; mz -= this.trackLength / 40) {
      mapPts.push({ x: this.curveOffset(mz), z: mz });
    }
    this.racingHud.setMinimapSpline(mapPts);

    camera.position.set(0, 4.4, 9.2);
    this._showBanner(`${b.name} • ${cfg.mode}`, 2.6);
  }

  _buildCurvedTrack(scene, cfg) {
    const b = cfg.biome;
    const segLen = 12;
    const totalLen = this.trackLength + 240;
    const segs = Math.ceil(totalLen / segLen);

    // 1. Cross-sectioned Road + Physical Drainage Gutters + Curbs (1 merged geometry)
    const roadPos = [];
    const roadUv = [];
    const roadIdx = [];
    // Profile X offsets: left curb outer, left gutter outer, left gutter inner, road center, right gutter inner, right gutter outer, right curb outer
    const profX = [-7.1, -6.5, -6.35, -4.3, 4.3, 6.35, 6.5, 7.1];
    const profY = [0.42, 0.42, -0.14, 0.0, 0.0, -0.14, 0.42, 0.42];
    const profU = [0.0, 0.04, 0.06, 0.2, 0.8, 0.94, 0.96, 1.0];
    const cols = profX.length;

    for (let i = 0; i <= segs; i++) {
      const z = 40 - i * segLen;
      const cx = this.curveOffset(z);
      const cy = this.elevationY(z);
      const v = (i * segLen) / 24;
      for (let j = 0; j < cols; j++) {
        roadPos.push(cx + profX[j], cy + profY[j], z);
        roadUv.push(profU[j], v);
      }
      if (i < segs) {
        const r0 = i * cols;
        const r1 = (i + 1) * cols;
        for (let j = 0; j < cols - 1; j++) {
          roadIdx.push(r0 + j, r0 + j + 1, r1 + j);
          roadIdx.push(r0 + j + 1, r1 + j + 1, r1 + j);
        }
      }
    }

    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPos, 3));
    roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUv, 2));
    roadGeo.setIndex(roadIdx);
    roadGeo.computeVertexNormals();

    const roadTex = createRoadTexture({
      asphalt: b.asphalt,
      edge: b.edge,
      dash: '#e2e8f0',
      lanes: 2,
      repeatY: 1
    });
    const roadMat = new THREE.MeshStandardMaterial({
      map: roadTex,
      roughness: b.weather === 'rain' ? 0.28 : 0.56,
      metalness: b.weather === 'rain' ? 0.22 : 0.06
    });
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    // 2. Curved Mountain / Lake Terrain Ribbon
    const terrPos = [];
    const terrUv = [];
    const terrIdx = [];
    const tCols = 4;
    const tProfX = [-120, -7.2, 7.2, 120];
    const tProfY = [b.name === 'LAKESIDE TOLLWAY' ? -4.5 : 14, -0.3, -0.3, 18];
    const tStep = 24;
    const tSegs = Math.ceil(totalLen / tStep);

    for (let i = 0; i <= tSegs; i++) {
      const z = 40 - i * tStep;
      const cx = this.curveOffset(z);
      const cy = this.elevationY(z);
      const v = (i * tStep) / 48;
      for (let j = 0; j < tCols; j++) {
        terrPos.push(cx + tProfX[j], cy + tProfY[j], z);
        terrUv.push(j * 4, v);
      }
      if (i < tSegs) {
        const r0 = i * tCols;
        const r1 = (i + 1) * tCols;
        for (let j = 0; j < tCols - 1; j++) {
          terrIdx.push(r0 + j, r0 + j + 1, r1 + j);
          terrIdx.push(r0 + j + 1, r1 + j + 1, r1 + j);
        }
      }
    }

    const terrGeo = new THREE.BufferGeometry();
    terrGeo.setAttribute('position', new THREE.Float32BufferAttribute(terrPos, 3));
    terrGeo.setAttribute('uv', new THREE.Float32BufferAttribute(terrUv, 2));
    terrGeo.setIndex(terrIdx);
    terrGeo.computeVertexNormals();

    const surfKind = b.name === 'LAKESIDE TOLLWAY' ? 'water' : (b.name === 'VOLCANIC SWITCHBACKS' ? 'stone' : 'turf');
    const terrTex = createSurfaceTexture(surfKind, 1, 1);
    const terrMesh = new THREE.Mesh(
      terrGeo,
      new THREE.MeshStandardMaterial({ map: terrTex, color: b.terrainTint, roughness: 0.92 })
    );
    scene.add(terrMesh);
  }

  _buildLandmarks(scene, cfg) {
    const b = cfg.biome;
    const dummy = new THREE.Object3D();

    // Instanced Roadside Lamps & Posts (every 48m)
    const lampCount = Math.floor(this.trackLength / 48);
    const postGeo = new THREE.BoxGeometry(0.18, 4.4, 0.18);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.4 });
    const postInst = new THREE.InstancedMesh(postGeo, postMat, lampCount);

    const headGeo = new THREE.BoxGeometry(0.55, 0.35, 0.55);
    const headMat = new THREE.MeshBasicMaterial({ color: b.lampColor });
    const headInst = new THREE.InstancedMesh(headGeo, headMat, lampCount);

    for (let i = 0; i < lampCount; i++) {
      const z = -(i * 48 + 20);
      const cx = this.curveOffset(z);
      const cy = this.elevationY(z);
      const side = i % 2 === 0 ? -7.3 : 7.3;

      dummy.position.set(cx + side, cy + 2.2, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      postInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(cx + side * 0.94, cy + 4.35, z);
      dummy.updateMatrix();
      headInst.setMatrixAt(i, dummy.matrix);
    }
    scene.add(postInst, headInst);

    // Biome-specific Instanced Scenery (Trees / Volcanic Rocks / Guardrail Posts)
    const propCount = Math.floor(this.trackLength / 36) * 2;
    if (cfg.biomeIdx === 0 || cfg.biomeIdx === 3) {
      // Cedar Trees with Trunks
      const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 3.2, 6);
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3f2718, roughness: 0.95 });
      const coneGeo = new THREE.ConeGeometry(2.5, 9.5, 6);
      const coneMat = new THREE.MeshStandardMaterial({
        color: cfg.biomeIdx === 3 ? 0x1e3a3a : 0x064e3b,
        roughness: 0.9
      });
      const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, propCount);
      const cones = new THREE.InstancedMesh(coneGeo, coneMat, propCount);

      let idx = 0;
      for (let z = -25; z > -this.trackLength && idx + 1 < propCount; z -= 36) {
        const cx = this.curveOffset(z);
        const cy = this.elevationY(z);
        for (const side of [-1, 1]) {
          const xOff = side * (11.5 + (idx % 3) * 1.8);
          dummy.position.set(cx + xOff, cy + 1.6, z);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          trunks.setMatrixAt(idx, dummy.matrix);

          dummy.position.set(cx + xOff, cy + 6.8, z);
          dummy.updateMatrix();
          cones.setMatrixAt(idx, dummy.matrix);
          idx++;
        }
      }
      trunks.count = idx;
      cones.count = idx;
      scene.add(trunks, cones);
    } else {
      // Volcanic Basalt Pillars or Lakeside Guardrail Pylons
      const rockGeo = cfg.biomeIdx === 1
        ? new THREE.DodecahedronGeometry(3.2, 0)
        : new THREE.BoxGeometry(0.6, 1.3, 3.5);
      const rockMat = new THREE.MeshStandardMaterial({
        color: cfg.biomeIdx === 1 ? 0x291d1c : 0x64748b,
        roughness: 0.85,
        metalness: cfg.biomeIdx === 2 ? 0.5 : 0.1
      });
      const rocks = new THREE.InstancedMesh(rockGeo, rockMat, propCount);
      let idx = 0;
      for (let z = -25; z > -this.trackLength && idx + 1 < propCount; z -= 36) {
        const cx = this.curveOffset(z);
        const cy = this.elevationY(z);
        for (const side of [-1, 1]) {
          const xOff = side * (cfg.biomeIdx === 1 ? 12.5 : 7.35);
          dummy.position.set(cx + xOff, cy + (cfg.biomeIdx === 1 ? 2.4 : 0.65), z);
          dummy.rotation.set(0, cfg.biomeIdx === 1 ? idx * 0.7 : -this.curveDerivative(z), 0);
          dummy.scale.set(1, cfg.biomeIdx === 1 ? 1.4 + (idx % 3) * 0.4 : 1, 1);
          dummy.updateMatrix();
          rocks.setMatrixAt(idx, dummy.matrix);
          idx++;
        }
      }
      rocks.count = idx;
      scene.add(rocks);
    }

    // Overhead Toll Plazas (Biome 2) or Vermilion Torii Gates (Biome 3)
    if (cfg.biomeIdx === 2 || cfg.biomeIdx === 3) {
      const gateColor = cfg.biomeIdx === 3 ? 0xdc2626 : 0x1e293b;
      const trimColor = cfg.biomeIdx === 3 ? 0xfacc15 : 0x38bdf8;
      const gMat = new THREE.MeshStandardMaterial({ color: gateColor, roughness: 0.5, metalness: 0.4 });
      const tMat = new THREE.MeshBasicMaterial({ color: trimColor });
      for (let z = -420; z > -this.trackLength + 180; z -= 680) {
        const cx = this.curveOffset(z);
        const cy = this.elevationY(z);
        const gate = new THREE.Group();
        gate.position.set(cx, cy, z);
        gate.rotation.y = -this.curveDerivative(z);
        for (const px of [-7.4, 7.4]) {
          const p = new THREE.Mesh(new THREE.BoxGeometry(0.7, 7.2, 0.7), gMat);
          p.position.set(px, 3.6, 0);
          gate.add(p);
        }
        const top = new THREE.Mesh(new THREE.BoxGeometry(16.6, 1.0, 1.1), gMat);
        top.position.set(0, 7.2, 0);
        const neon = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.25, 1.18), tMat);
        neon.position.set(0, 6.75, 0);
        gate.add(top, neon);
        scene.add(gate);
      }
    }

    // Checkered Finish Arch at -this.trackLength
    const fz = -this.trackLength;
    const fx = this.curveOffset(fz);
    const fy = this.elevationY(fz);
    const arch = new THREE.Group();
    arch.position.set(fx, fy, fz);
    arch.rotation.y = -this.curveDerivative(fz);
    const archMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.3 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    for (const px of [-7.6, 7.6]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.8, 7.8, 0.8), archMat);
      col.position.set(px, 3.9, 0);
      arch.add(col);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(16.4, 1.3, 1.2), archMat);
    beam.position.set(0, 7.4, 0);
    const banner = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.45, 1.26), glowMat);
    banner.position.set(0, 7.4, 0);
    arch.add(beam, banner);
    scene.add(arch);
  }

  _buildWeather(scene, cfg) {
    this.weatherPts = null;
    const kind = cfg.biome.weather;
    if (kind === 'none') return;

    const count = this.quality === 'LOW' ? 50 : 110;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 44;
      pos[i * 3 + 1] = Math.random() * 18;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 60;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const color = kind === 'ash' ? 0xf97316 : (kind === 'rain' ? 0x7dd3fc : 0xe2e8f0);
    const mat = new THREE.PointsMaterial({
      color,
      size: kind === 'rain' ? 0.22 : 0.32,
      transparent: true,
      opacity: kind === 'rain' ? 0.55 : 0.7,
      depthWrite: false
    });
    this.weatherPts = new THREE.Points(geo, mat);
    this.weatherPts.frustumCulled = false;
    scene.add(this.weatherPts);
  }

  _createTougeCar({ bodyColor, accentColor, isPlayer }) {
    const root = new THREE.Group();
    const chassisPivot = new THREE.Group();
    const mesh = createVehicleMesh({ bodyColor, accentColor, style: 'hypercar' });
    // Note: createVehicleMesh faces +Z; rotate Y by PI so it faces -Z (downhill)
    mesh.rotation.y = Math.PI;
    chassisPivot.add(mesh);
    root.add(chassisPivot);

    // Collect wheel meshes for rotation (cylinders near y=0.39)
    const wheels = [];
    mesh.traverse((c) => {
      if (c.isMesh && Math.abs(c.position.y - 0.39) < 0.05 && Math.abs(c.position.x) > 0.7) {
        wheels.push(c);
      }
    });

    // Brake light glow bar
    const brakeMat = new THREE.MeshBasicMaterial({ color: 0xff1e4d });
    const brakeBar = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.14, 0.14), brakeMat);
    brakeBar.position.set(0, 0.66, 2.13);
    chassisPivot.add(brakeBar);

    // Twin nitrous exhaust flames
    const flames = [];
    let spotL = null;
    let spotR = null;
    let spotTarget = null;

    if (isPlayer) {
      const flameGeo = new THREE.ConeGeometry(0.14, 0.9, 8);
      flameGeo.rotateX(Math.PI / 2);
      const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 });
      for (const fx of [-0.36, 0.36]) {
        const fl = new THREE.Mesh(flameGeo, flameMat);
        fl.position.set(fx, 0.32, 2.55);
        fl.visible = false;
        chassisPivot.add(fl);
        flames.push(fl);
      }

      // Dual SpotLight headlights slicing 65m through fog
      spotTarget = new THREE.Object3D();
      spotTarget.position.set(0, -1.2, -32);
      root.add(spotTarget);

      if (this.quality !== 'LOW') {
        spotL = new THREE.SpotLight(0xfffbeb, 6.5, 72, Math.PI * 0.22, 0.55, 1.3);
        spotL.position.set(-0.65, 0.65, -2.0);
        spotL.target = spotTarget;
        root.add(spotL);

        spotR = new THREE.SpotLight(0xfffbeb, 6.5, 72, Math.PI * 0.22, 0.55, 1.3);
        spotR.position.set(0.65, 0.65, -2.0);
        spotR.target = spotTarget;
        root.add(spotR);
      }
    }

    return { root, chassisPivot, wheels, brakeMat, flames, spotL, spotR, spotTarget };
  }

  _createTrafficCar(isTruck) {
    const root = new THREE.Group();
    const color = isTruck ? 0xcbd5e1 : 0x475569;
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(isTruck ? 2.1 : 1.9, isTruck ? 1.85 : 0.95, isTruck ? 4.8 : 4.1),
      new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.35 })
    );
    body.position.y = isTruck ? 1.15 : 0.68;
    root.add(body);

    const tail = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.16, 0.1),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    tail.position.set(0, 0.68, isTruck ? 2.42 : 2.08);
    root.add(tail);
    return { root };
  }

  _cycleCamera() {
    this.camIdx = (this.camIdx + 1) % CAMERAS.length;
    this._showBanner(`CAMERA: ${CAMERAS[this.camIdx]}`, 1.2);
  }

  _showBanner(text, dur = 1.6) {
    this.bannerMsg = text;
    this.bannerTimer = dur;
  }

  update(dt) {
    if (this.ended) return;

    // Camera toggle & Headlight flash
    if (this.input.consumePress('KeyC')) {
      this._cycleCamera();
    }
    this.headlightFlashCd = Math.max(0, this.headlightFlashCd - dt);
    if ((this.input.consumePress('KeyQ') || this.input.consumePress('KeyE')) && this.headlightFlashCd <= 0) {
      this.headlightFlash = 0.35;
      this.headlightFlashCd = 0.6;
      this.audio?.playTone(880, 1120, 0.06, 'sine', 0.14);
    }
    this.headlightFlash = Math.max(0, this.headlightFlash - dt);

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerMsg = '';
    }
    this.collisionCd = Math.max(0, this.collisionCd - dt);

    // Read keyboard + RacingHud touch inputs
    const t = this.racingHud?.touch || {};
    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']) || Boolean(t.up);
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']) || Boolean(t.down);
    const drifting = this.input.anyDown(['Space']) || Boolean(t.drift);
    const nitroBtn = this.input.anyDown(['ShiftLeft', 'ShiftRight']) || Boolean(t.nitro);
    const steer = ((this.input.anyDown(['KeyD', 'ArrowRight']) || Boolean(t.right)) ? 1 : 0)
      - ((this.input.anyDown(['KeyA', 'ArrowLeft']) || Boolean(t.left)) ? 1 : 0);

    // Start AudioEngine on first active input
    if (!this.audio.started && (throttle || brake || steer !== 0 || drifting || nitroBtn)) {
      this.audio.start();
    }

    // Countdown phase
    if (this.countdown > 0) {
      const prevSec = Math.ceil(this.countdown);
      this.countdown -= dt;
      const curSec = Math.ceil(this.countdown);
      if (curSec !== prevSec && curSec >= 0) {
        this.audio?.playTone(curSec === 0 ? 920 : 520, curSec === 0 ? 1280 : 520, 0.12, 'triangle', 0.24);
      }
      this._updateAudio(throttle ? 0.35 : 0.1, false, false, false);
      this._updateVisuals(dt, 0, false, false);
      return;
    }

    const cfg = this.stageCfg;
    const baseGrip = cfg.biome.grip;
    const boosting = nitroBtn && this.nitro > 1 && this.speed > 12;
    if (boosting) {
      this.nitro = Math.max(0, this.nitro - 26 * dt);
    }

    // Tire temperature grip curve: Cold (<45) -8%, Optimal (60-82) +12%, Overheated (>90) -18%
    const tireGripMod = this.tireTemp < 45 ? 0.92 : (this.tireTemp > 90 ? 0.82 : (this.tireTemp >= 60 && this.tireTemp <= 82 ? 1.12 : 1.0));
    const maxSpd = (78 + Math.min(8, cfg.lvl * 0.28)) * (boosting ? 1.24 : 1.0) * (this.tireTemp > 94 ? 0.96 : 1.0);

    // Acceleration, Braking & Brake Fade
    if (throttle) {
      const accel = (boosting ? 56 : 35) * (this.speed > 55 ? 0.72 : 1.0);
      this.speed = Math.min(maxSpd, this.speed + accel * dt);
    } else if (brake) {
      const effBrake = 62 * (1 - this.brakeFade * 0.48);
      this.speed = Math.max(0, this.speed - effBrake * dt);
      this.brakeFade = Math.min(1, this.brakeFade + 0.34 * dt);
    } else {
      // Downhill gravity pull when brakeFade is high
      const coastDrag = 11 - this.brakeFade * 4.5;
      this.speed = Math.max(0, this.speed - coastDrag * dt);
    }
    if (!brake) {
      this.brakeFade = Math.max(0, this.brakeFade - 0.22 * dt);
    }

    // Gear calculation
    const newGear = Math.min(6, Math.max(1, Math.floor((this.speed / 82) * 5.6) + 1));
    if (newGear !== this.gear) {
      if (newGear > this.gear) this.audio?.playShift();
      this.gear = newGear;
    }

    // Gutter-Hook Zone & Drift Mechanics
    const inGutter = Math.abs(this.x) > 4.2 && Math.abs(this.x) < 6.4;
    if (inGutter && !this.wasGutter && this.speed > 28) {
      this.audio?.playPickup();
      this.tokens += 1;
    }
    this.wasGutter = inGutter;

    const activeDrift = drifting && steer !== 0 && this.speed > 20;
    if (activeDrift) {
      const slipScale = this.tireTemp > 90 ? 1.28 : 1.0;
      this.driftAngle = THREE.MathUtils.lerp(this.driftAngle, steer * 0.38 * slipScale, 8 * dt);
      this.tireTemp = Math.min(100, this.tireTemp + 15 * dt);
      const mult = inGutter ? 2.2 : 1.0;
      const pts = this.speed * 1.45 * mult * dt;
      this.driftPoints += pts;
      this.activeDriftScore += pts;
      this.nitro = Math.min(100, this.nitro + (inGutter ? 14 : 7) * dt);

      if (Math.random() < (this.quality === 'LOW' ? 0.3 : 0.65)) {
        const cx = this.curveOffset(this.z) + this.x;
        const cy = this.elevationY(this.z);
        this.fx3d?.spawn(cx, cy + 0.28, this.z + 1.8, {
          count: 3,
          color: inGutter ? '#f97316' : '#e2e8f0',
          speed: 5.5,
          gravity: 2.2
        });
      }
    } else {
      this.driftAngle = THREE.MathUtils.lerp(this.driftAngle, 0, 8 * dt);
      this.tireTemp = Math.max(32, this.tireTemp - 9 * dt);
      this.activeDriftScore = 0;
    }

    // Centrifugal curve force + Gutter-Hook +20% cornering grip
    const kappa = this.curveCurvature(this.z);
    const gutterGripBonus = inGutter ? 1.22 : 1.0;
    const totalGrip = baseGrip * tireGripMod * gutterGripBonus;
    const lateralCurvePush = kappa * this.speed * this.speed * 0.11;
    const steerAuthority = (15.5 + (activeDrift ? 2.5 : 0)) * totalGrip;

    this.vx = THREE.MathUtils.lerp(this.vx, steer * steerAuthority - lateralCurvePush, 7.5 * dt);
    this.x += this.vx * dt;

    // Guardrail Collision (|x| >= 6.4)
    if (Math.abs(this.x) >= 6.4) {
      this.x = Math.sign(this.x) * 6.32;
      this.vx *= -0.35;
      if (this.collisionCd <= 0 && this.speed > 18) {
        this.speed *= 0.84;
        this.collisionCd = 0.45;
        this.hull = Math.max(0, this.hull - (cfg.mode === 'SURVIVAL' ? 18 : 8));
        this.audio?.playCrash();
        const cx = this.curveOffset(this.z) + this.x;
        const cy = this.elevationY(this.z);
        this.fx3d?.spawn(cx, cy + 0.6, this.z, { count: 10, color: '#facc15', speed: 9, gravity: 7 });
        if (cfg.mode === 'SURVIVAL' && this.hull <= 0) {
          this.failGame();
          return;
        }
      }
    }

    this.z -= this.speed * dt;

    // Update AI Rivals (Corner-braking, drafting & bounded rubber-banding)
    let drafting = false;
    for (const r of this.rivals) {
      const rCurv = Math.abs(this.curveCurvature(r.z));
      const cornerFactor = Math.max(0.76, 1 - rCurv * 14);
      const gap = r.z - this.z; // negative = rival is ahead
      let rubber = 1.0;
      if (gap < -85) rubber = 0.91;
      else if (gap > 65) rubber = r.isBoss ? 1.11 : 1.07;

      const targetSpd = r.baseSpeed * cornerFactor * rubber;
      r.speed = THREE.MathUtils.lerp(r.speed, targetSpd, 2.5 * dt);
      r.z -= r.speed * dt;

      r.laneTimer -= dt;
      if (r.laneTimer <= 0) {
        r.laneTimer = 1.4 + Math.random() * 2.2;
        r.targetX = (Math.random() - 0.5) * 8.4;
      }
      r.x = THREE.MathUtils.lerp(r.x, r.targetX, 2.2 * dt);

      // Drafting check
      if (gap < -4 && gap > -28 && Math.abs(this.x - r.x) < 2.1 && this.speed > 30) {
        drafting = true;
      }

      // Rival car-to-car collision
      if (Math.abs(this.z - r.z) < 4.1 && Math.abs(this.x - r.x) < 1.95 && this.collisionCd <= 0) {
        this.collisionCd = 0.4;
        const pushDir = this.x >= r.x ? 1 : -1;
        this.x += pushDir * 0.7;
        r.x -= pushDir * 0.5;
        this.speed *= 0.92;
        this.audio?.playCrash();
      }
    }
    if (drafting) {
      this.nitro = Math.min(100, this.nitro + 9 * dt);
    }

    // Update Traffic & Near-Misses
    for (const tr of this.traffic) {
      tr.z -= tr.speed * dt;
      const dz = Math.abs(this.z - tr.z);
      const dx = Math.abs(this.x - tr.x);

      if (!tr.hit && dz < 4.2 && dx < 1.9) {
        tr.hit = true;
        this.speed *= 0.62;
        this.hull = Math.max(0, this.hull - (cfg.mode === 'SURVIVAL' ? 25 : 14));
        this.audio?.playCrash();
        const cx = this.curveOffset(this.z) + this.x;
        const cy = this.elevationY(this.z);
        this.fx3d?.spawn(cx, cy + 0.8, this.z, { count: 14, color: '#ef4444', speed: 11, gravity: 8 });
        if (cfg.mode === 'SURVIVAL' && this.hull <= 0) {
          this.failGame();
          return;
        }
      } else if (!tr.passed && !tr.hit && this.z < tr.z - 2.5 && dz < 14 && dx < 3.4 && this.speed > 42) {
        tr.passed = true;
        this.nearMisses += 1;
        this.nitro = Math.min(100, this.nitro + 18);
        this.tokens += 2;
        this.audio?.playCheckpoint();
        this._showBanner(`NEAR MISS! +18 NITRO`, 1.0);
      }
    }

    // Update Audio & Visuals
    this._updateAudio(this.speed / maxSpd, brake, activeDrift, boosting);
    this._updateVisuals(dt, steer, brake, boosting);

    // Timer & Score
    this.timeLeft -= dt;
    const leadCount = this.rivals.filter((r) => this.z <= r.z).length;
    this.reportScore(
      Math.abs(this.z) * 0.45 +
      this.driftPoints * 0.9 +
      this.nearMisses * 140 +
      leadCount * 220
    );

    // Win / Fail evaluation
    if (Math.abs(this.z) >= this.trackLength) {
      const aheadOfAll = leadCount === this.rivals.length;
      if (cfg.isBoss && !aheadOfAll) {
        this.failGame();
        return;
      }
      if (cfg.mode === 'DRIFT TRIAL' && this.driftPoints < cfg.targetDrift) {
        this.failGame();
        return;
      }
      if (cfg.mode === 'NEAR-MISS RUSH' && this.nearMisses < cfg.targetNearMiss) {
        this.failGame();
        return;
      }
      const stars = (aheadOfAll && this.timeLeft > 8) ? 3 : (leadCount >= 1 || this.timeLeft > 4 ? 2 : 1);
      this.audio?.playVictory();
      this.finishStage(stars);
    } else if (this.timeLeft <= 0) {
      this.failGame();
    }
  }

  _updateAudio(speedRatio, braking, drifting, boosting) {
    if (!this.audio) return;
    const rpmRatio = Math.min(1, Math.max(0.15, (speedRatio * 5.6) % 1 || speedRatio));
    this.audio.update({
      speedRatio,
      rpmRatio,
      braking,
      drifting,
      boosting,
      rain: this.stageCfg?.biome.weather === 'rain'
    });
  }

  _updateVisuals(dt, steer, braking, boosting) {
    const cx = this.curveOffset(this.z);
    const cy = this.elevationY(this.z);
    const slopeAngle = -Math.atan(this.stageCfg.slopeGrade);
    const roadYaw = -this.curveDerivative(this.z);

    // Player Transform & Suspension Pitch/Roll
    const pRig = this.playerRig;
    pRig.root.position.set(cx + this.x, cy, this.z);
    pRig.root.rotation.set(slopeAngle, roadYaw - this.driftAngle, 0, 'YXZ');

    const targetPitch = braking ? 0.055 : (boosting ? -0.045 : 0);
    const targetRoll = -steer * 0.06 - this.driftAngle * 0.14;
    pRig.chassisPivot.rotation.x = THREE.MathUtils.lerp(pRig.chassisPivot.rotation.x, targetPitch, 10 * dt);
    pRig.chassisPivot.rotation.z = THREE.MathUtils.lerp(pRig.chassisPivot.rotation.z, targetRoll, 10 * dt);

    const wheelSpin = this.speed * dt * 2.5;
    for (const w of pRig.wheels) w.rotation.x -= wheelSpin;

    pRig.brakeMat.color.setHex(braking ? 0xff4d6d : (this.brakeFade > 0.65 ? 0xf97316 : 0x7f1d1d));
    for (const fl of pRig.flames) {
      fl.visible = boosting;
      if (boosting) fl.scale.set(1, 1, 0.75 + Math.random() * 0.6);
    }
    if (pRig.spotL && pRig.spotR) {
      const intensity = this.headlightFlash > 0 ? 15.0 : 6.5;
      pRig.spotL.intensity = intensity;
      pRig.spotR.intensity = intensity;
    }

    // Rivals Transform
    for (const r of this.rivals) {
      const rx = this.curveOffset(r.z) + r.x;
      const ry = this.elevationY(r.z);
      r.rig.root.position.set(rx, ry, r.z);
      r.rig.root.rotation.set(slopeAngle, -this.curveDerivative(r.z), 0, 'YXZ');
      for (const w of r.rig.wheels) w.rotation.x -= r.speed * dt * 2.5;
    }

    // Traffic Transform
    for (const tr of this.traffic) {
      const tx = this.curveOffset(tr.z) + tr.x;
      const ty = this.elevationY(tr.z);
      tr.rig.root.position.set(tx, ty, tr.z);
      tr.rig.root.rotation.set(slopeAngle, -this.curveDerivative(tr.z), 0, 'YXZ');
    }

    // Weather Particles follow player
    if (this.weatherPts) {
      const arr = this.weatherPts.geometry.attributes.position.array;
      const isRain = this.stageCfg.biome.weather === 'rain';
      const fallSpd = isRain ? 22 : 5.5;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1] -= fallSpd * dt;
        arr[i + 2] += (this.speed * 0.4) * dt;
        if (arr[i + 1] < -2) arr[i + 1] = 16;
        if (arr[i + 2] > 30) arr[i + 2] = -30;
      }
      this.weatherPts.geometry.attributes.position.needsUpdate = true;
      this.weatherPts.position.set(cx + this.x, cy, this.z);
    }

    // Multi-Camera Modes (CHASE / BUMPER / COCKPIT)
    const cam = this.ctx3d.camera;
    const camMode = CAMERAS[this.camIdx];
    const targetFov = Math.min(82, 64 + (this.speed / 95) * 14 + (boosting ? 5 : 0));
    if (Math.abs(cam.fov - targetFov) > 0.2) {
      cam.fov = THREE.MathUtils.lerp(cam.fov, targetFov, 6 * dt);
      cam.updateProjectionMatrix();
    }

    if (camMode === 'BUMPER') {
      cam.position.set(cx + this.x, cy + 1.05, this.z - 1.2);
      cam.lookAt(this.curveOffset(this.z - 28) + this.x * 0.85, this.elevationY(this.z - 28) + 0.8, this.z - 28);
    } else if (camMode === 'COCKPIT') {
      cam.position.set(cx + this.x, cy + 1.65, this.z + 0.45);
      cam.lookAt(this.curveOffset(this.z - 24) + this.x * 0.9, this.elevationY(this.z - 24) + 1.2, this.z - 24);
    } else {
      const lookZ = this.z - 20;
      cam.position.set(cx + this.x * 0.72, cy + 4.35, this.z + 9.2);
      cam.lookAt(this.curveOffset(lookZ) + this.x * 0.85, this.elevationY(lookZ) + 1.35, lookZ);
    }
  }

  renderHud() {
    if (!this.racingHud) return;
    const cfg = this.stageCfg;
    const rank = 1 + this.rivals.filter((r) => r.z < this.z).length;
    const totalRacers = this.rivals.length + 1;
    const posLabels = ['1st', '2nd', '3rd', '4th'];
    const posText = `${posLabels[rank - 1] || `${rank}th`} / ${totalRacers}`;

    const nearestRival = this.rivals[0];
    const gapM = nearestRival ? Math.round(nearestRival.z - this.z) : 0;
    const gapText = rank === 1
      ? (nearestRival ? `+${Math.abs(gapM)}m LEAD` : 'P1 LEAD')
      : `${gapM}m BEHIND`;

    const inGutter = Math.abs(this.x) > 4.2 && Math.abs(this.x) < 6.4;
    const tireState = this.tireTemp > 90 ? 'HOT!' : (this.tireTemp >= 60 ? 'OPT' : 'COLD');
    const metaText = `TIRE ${Math.round(this.tireTemp)}°C [${tireState}] • FADE ${Math.round(this.brakeFade * 100)}%`;

    let objText = `DRIFT ${Math.round(this.driftPoints)}`;
    if (cfg.mode === 'DRIFT TRIAL') objText = `DRIFT ${Math.round(this.driftPoints)} / ${cfg.targetDrift}`;
    else if (cfg.mode === 'NEAR-MISS RUSH') objText = `NEAR MISS ${this.nearMisses} / ${cfg.targetNearMiss}`;
    else if (cfg.mode === 'BOSS DUEL') objText = `VS ${cfg.bossName}`;
    else if (cfg.mode === 'SURVIVAL') objText = `CARGO INTEGRITY ${Math.round(this.hull)}%`;

    const cdText = this.countdown > 0.4 ? String(Math.ceil(this.countdown)) : (this.countdown > 0 ? 'GO!' : '');
    const banner = this.paused
      ? 'PAUSED — PRESS P TO RESUME'
      : (inGutter ? 'GUTTER HOOK ACTIVE (2.2x)' : this.bannerMsg);

    this.racingHud.update({
      zone: cfg.biome.name,
      stageLabel: `STAGE ${cfg.lvl} / 30 • ${cfg.mode}`,
      posText,
      gapText,
      timeLeft: this.timeLeft,
      metaText,
      progress: Math.min(1, Math.abs(this.z) / this.trackLength),
      objectiveText: objText,
      speedKmh: this.speed * 2.9,
      rpmRatio: Math.min(1, ((this.speed / 84) * 5.6) % 1 || (this.speed / 84)),
      gear: String(this.gear),
      nitro: this.nitro,
      tokens: this.tokens,
      camName: CAMERAS[this.camIdx],
      hp: this.hull,
      driftScore: this.activeDriftScore,
      driftMult: inGutter ? 2.2 : 1.0,
      countdownText: cdText,
      banner,
      playerXZ: { x: this.curveOffset(this.z) + this.x, z: this.z },
      rivalXZs: this.rivals.map((r) => ({ x: this.curveOffset(r.z) + r.x, z: r.z }))
    });
  }

  teardownScene() {
    if (this.audio) {
      this.audio.stop();
      this.audio = null;
    }
    if (this.racingHud) {
      this.racingHud.destroy();
      this.racingHud = null;
    }
    this.rivals = [];
    this.traffic = [];
    this.playerRig = null;
    this.weatherPts = null;
    super.teardownScene();
  }
}

export default TougeLegendsMidnightRun;
