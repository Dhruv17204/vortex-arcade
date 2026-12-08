import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createRoadTexture, createSurfaceTexture } from '../shared/v2/three-kit.js';
import { SplineTrack } from '../shared/v2/racing-spline.js';
import { RacingHud } from '../shared/v2/racing-hud.js';
import { RacingAudioEngine } from '../shared/v2/racing-audio.js';
import { createWeatherSystem, buildFloatingClouds } from '../shared/v2/aaa-3d-assets.js';

const BIOMES = [
  {
    name: 'PORT MARINA',
    bg: 0x0284c7,
    fogColor: 0x38bdf8,
    fogDensity: 0.0036,
    skyColor: 0xe0f2fe,
    groundColor: 0x0369a1,
    sunColor: 0xfef08a,
    seaColor: 0x0ea5e9,
    cliffColor: 0x94a3b8,
    railColor: 0xe2e8f0,
    wetGrip: 1.0,
    windStrength: 0.15,
    rain: false
  },
  {
    name: 'VINEYARD TERRACES',
    bg: 0x0ea5e9,
    fogColor: 0x7dd3fc,
    fogDensity: 0.0038,
    skyColor: 0xfef3c7,
    groundColor: 0x0284c7,
    sunColor: 0xfde047,
    seaColor: 0x0284c7,
    cliffColor: 0xa8a29e,
    railColor: 0xf1f5f9,
    wetGrip: 1.0,
    windStrength: 0.35,
    rain: false
  },
  {
    name: 'LIMESTONE TUNNELS',
    bg: 0xc2410c,
    fogColor: 0xfb923c,
    fogDensity: 0.0041,
    skyColor: 0xfed7aa,
    groundColor: 0x0369a1,
    sunColor: 0xfdba74,
    seaColor: 0x0369a1,
    cliffColor: 0xd6d3d1,
    railColor: 0xfef08a,
    wetGrip: 0.98,
    windStrength: 0.55,
    rain: false
  },
  {
    name: 'CAPE POINT HAIRPINS',
    bg: 0x7c2d12,
    fogColor: 0xf97316,
    fogDensity: 0.0044,
    skyColor: 0xfda4af,
    groundColor: 0x1e3a8a,
    sunColor: 0xfb7185,
    seaColor: 0x1e3a8a,
    cliffColor: 0x78716c,
    railColor: 0xfdba74,
    wetGrip: 0.95,
    windStrength: 0.85,
    rain: false
  },
  {
    name: 'SUNSET CORNICHE',
    bg: 0x1e1b4b,
    fogColor: 0x4338ca,
    fogDensity: 0.0046,
    skyColor: 0xc084fc,
    groundColor: 0x0f172a,
    sunColor: 0xf472b6,
    seaColor: 0x0f172a,
    cliffColor: 0x475569,
    railColor: 0x38bdf8,
    wetGrip: 0.93,
    windStrength: 1.05,
    rain: false
  },
  {
    name: 'STORM SQUALL FINALE',
    bg: 0x090d16,
    fogColor: 0x1e293b,
    fogDensity: 0.0056,
    skyColor: 0x64748b,
    groundColor: 0x082f49,
    sunColor: 0x94a3b8,
    seaColor: 0x082f49,
    cliffColor: 0x334155,
    railColor: 0x22d3ee,
    wetGrip: 0.84,
    windStrength: 1.35,
    rain: true
  }
];

const BOSS_ROSTER = [
  { name: 'LUCAS MOREAU', body: 0x0f172a, accent: 0xfacc15 },
  { name: 'ELENA ROSSI', body: 0xdc2626, accent: 0xf8fafc },
  { name: 'MATTEO CONTI', body: 0x0284c7, accent: 0x22d3ee },
  { name: 'CHLOE VALENTIN', body: 0x7c3aed, accent: 0xf472b6 },
  { name: 'MARCO FERRARI', body: 0xea580c, accent: 0xfef08a },
  { name: 'LUCAS MOREAU APEX', body: 0x111827, accent: 0x38bdf8 }
];

const CAM_MODES = ['CHASE', 'LOW-FORK', 'COCKPIT'];
const RIVAL_PALETTES = [
  [0x38bdf8, 0xf8fafc],
  [0x22c55e, 0xfacc15],
  [0xa855f7, 0x22d3ee],
  [0xf97316, 0x0f172a],
  [0xec4899, 0xfef08a],
  [0x14b8a6, 0xf8fafc],
  [0xeab308, 0x1e293b]
];

function createCurbTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 64, 64, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCheckeredTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    const s = 16;
    for (let y = 0; y < 64; y += s) {
      for (let x = 0; x < 256; x += s) {
        ctx.fillStyle = ((x / s + y / s) % 2 === 0) ? '#f8fafc' : '#0f172a';
        ctx.fillRect(x, y, s, s);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCoastalSplinePoints(lvl, totalLength) {
  const numPts = 36;
  const pts = [];
  const seed = lvl * 1.43;
  const band = Math.floor((lvl - 1) / 5);
  const curveAmp = 24 + lvl * 2.1;
  const curveFreq = 2.0 + band * 0.45;
  const elevAmp = 4.5 + band * 2.6;
  const stepZ = totalLength / (numPts - 1);

  for (let i = 0; i < numPts; i++) {
    const t = i / (numPts - 1);
    const env = Math.sin(t * Math.PI);
    const x = env * (
      Math.sin(t * Math.PI * curveFreq + seed * 0.35) * curveAmp +
      Math.cos(t * Math.PI * (curveFreq * 1.85) + seed * 0.6) * (curveAmp * 0.28)
    );
    const y = 2.2 + Math.max(0, Math.sin(t * Math.PI * (1.8 + band * 0.35)) * elevAmp * env);
    pts.push(new THREE.Vector3(x, y, -i * stepZ));
  }
  return pts;
}

export class MotoHorizonCoastalRidge extends BaseThreeGame {
  getControls() {
    return 'W/Up: Gas • S/Down: Brake/Drift • A/D: Lean Steer • Shift: Aero Tuck • Space: Wheelie/Nitro • C: Cam • P: Pause • R: Restart';
  }

  _getBiome() {
    const lvl = Math.max(1, Math.min(30, this.level || 1));
    const idx = Math.floor((lvl - 1) / 5) % BIOMES.length;
    return BIOMES[idx];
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
      far: 750
    };
  }

  _buildStageConfig(lvl) {
    const clamped = Math.max(1, Math.min(30, lvl || 1));
    const isBoss = clamped % 5 === 0;
    const trackLength = 2200 + clamped * 165;
    const baseTime = Math.round(trackLength / 72 + Math.max(14, 22 - clamped * 0.2));
    const modes = ['SPRINT', 'DRIFT_TRIAL', 'NEAR_MISS', 'TIME_ATTACK', 'SURVIVAL'];
    const nonBossIdx = clamped - 1 - Math.floor((clamped - 1) / 5);
    const objective = isBoss ? 'BOSS_DUEL' : modes[nonBossIdx % modes.length];

    const targetDrift = 420 + clamped * 45;
    const targetNearMiss = 3 + Math.floor(clamped * 0.28);
    const targetTimeLeft = Math.max(8, 15 - Math.floor(clamped * 0.18));
    const targetHp = clamped >= 21 ? 45 : 55;
    const rivalCount = isBoss ? 1 : Math.min(7, 3 + Math.floor(clamped / 6));
    const trafficCount = Math.min(34, 12 + Math.floor(clamped * 0.75));
    const boss = BOSS_ROSTER[(Math.floor(clamped / 5) - 1) % BOSS_ROSTER.length];

    let objLabel = '';
    if (objective === 'BOSS_DUEL') objLabel = `DUEL BOSS: ${boss.name}`;
    else if (objective === 'SPRINT') objLabel = 'FINISH TOP 3 IN COASTAL PACK';
    else if (objective === 'DRIFT_TRIAL') objLabel = `APEX/DRIFT SCORE: ${targetDrift}`;
    else if (objective === 'NEAR_MISS') objLabel = `NEAR MISSES: ${targetNearMiss}`;
    else if (objective === 'TIME_ATTACK') objLabel = `FINISH WITH >= ${targetTimeLeft}s LEFT`;
    else objLabel = `SURVIVE WITH >= ${targetHp}% HULL`;

    return {
      lvl: clamped,
      isBoss,
      boss,
      trackLength,
      baseTime,
      objective,
      objLabel,
      targetDrift,
      targetNearMiss,
      targetTimeLeft,
      targetHp,
      rivalCount,
      trafficCount,
      trafficSpeedScale: 1 + clamped * 0.018
    };
  }

  _buildSuperbikeMesh({ bodyColor = 0xef4444, accentColor = 0xf8fafc, isPlayer = false } = {}) {
    const root = new THREE.Group();
    const wheeliePivot = new THREE.Group();
    wheeliePivot.position.set(0, 0.36, 0.68);
    root.add(wheeliePivot);

    const leanGroup = new THREE.Group();
    leanGroup.position.set(0, -0.36, -0.68);
    wheeliePivot.add(leanGroup);

    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: bodyColor,
      metalness: 0.78,
      roughness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      metalness: 0.45,
      roughness: 0.25
    });
    const carbonMat = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.55, roughness: 0.4 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      metalness: 0.1,
      roughness: 0.05,
      transparent: true,
      opacity: 0.72
    });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x0b0f17, roughness: 0.85 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.15 });
    const tailLightMat = new THREE.MeshStandardMaterial({
      color: 0xff1e38,
      emissive: 0xff1e38,
      emissiveIntensity: 1.1
    });

    // Wheels + brake discs
    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.22, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.24, 12);
    rimGeo.rotateZ(Math.PI / 2);
    const discGeo = new THREE.CylinderGeometry(0.27, 0.27, 0.04, 12);
    discGeo.rotateZ(Math.PI / 2);

    const frontWheel = new THREE.Group();
    frontWheel.position.set(0, 0.36, -0.74);
    frontWheel.add(new THREE.Mesh(wheelGeo, tireMat), new THREE.Mesh(rimGeo, rimMat));
    const fDisc = new THREE.Mesh(discGeo, rimMat);
    fDisc.position.x = 0.11;
    frontWheel.add(fDisc);

    const rearWheel = new THREE.Group();
    rearWheel.position.set(0, 0.36, 0.68);
    rearWheel.add(new THREE.Mesh(wheelGeo, tireMat), new THREE.Mesh(rimGeo, rimMat));
    leanGroup.add(frontWheel, rearWheel);

    // Chassis, fuel tank & aerodynamic fairing
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 1.48), carbonMat);
    chassis.position.set(0, 0.62, 0.0);
    chassis.castShadow = isPlayer;
    leanGroup.add(chassis);

    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.78), bodyMat);
    nose.position.set(0, 0.82, -0.52);
    nose.rotation.x = 0.22;
    nose.castShadow = isPlayer;
    leanGroup.add(nose);

    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.56), accentMat);
    tank.position.set(0, 0.94, -0.05);
    leanGroup.add(tank);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.64), bodyMat);
    tail.position.set(0, 0.92, 0.58);
    tail.rotation.x = -0.18;
    leanGroup.add(tail);

    const windscreen = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.38), glassMat);
    windscreen.position.set(0, 1.09, -0.56);
    windscreen.rotation.x = 0.55;
    leanGroup.add(windscreen);

    const headlight = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.11, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0xbae6fd, emissiveIntensity: 2.0 })
    );
    headlight.position.set(0, 0.8, -0.92);
    leanGroup.add(headlight);

    const taillight = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.08), tailLightMat);
    taillight.position.set(0, 0.94, 0.91);
    leanGroup.add(taillight);

    // Twin exhausts + nitro/tuck flame cones
    const exGeo = new THREE.CylinderGeometry(0.05, 0.06, 0.36, 8);
    exGeo.rotateX(Math.PI / 2);
    const flameGeo = new THREE.ConeGeometry(0.08, 0.55, 8);
    flameGeo.rotateX(Math.PI / 2);
    const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });
    const flames = [];
    for (const side of [-0.15, 0.15]) {
      const ex = new THREE.Mesh(exGeo, carbonMat);
      ex.position.set(side, 0.64, 0.85);
      leanGroup.add(ex);
      const fl = new THREE.Mesh(flameGeo, flameMat);
      fl.position.set(side, 0.64, 1.25);
      fl.visible = false;
      leanGroup.add(fl);
      flames.push(fl);
    }

    // Articulated Rider
    const riderGroup = new THREE.Group();
    riderGroup.position.set(0, 1.0, 0.12);
    leanGroup.add(riderGroup);

    const suitMat = new THREE.MeshStandardMaterial({ color: isPlayer ? 0x1e293b : 0x334155, roughness: 0.5 });
    const visorMat = new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, metalness: 0.9, roughness: 0.08 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.52, 0.3), suitMat);
    torso.position.set(0, 0.25, -0.05);
    torso.rotation.x = 0.52;
    riderGroup.add(torso);

    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), accentMat);
    helmet.position.set(0, 0.58, -0.24);
    riderGroup.add(helmet);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.14), visorMat);
    visor.position.set(0, 0.58, -0.36);
    riderGroup.add(visor);

    const kneeL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.18), suitMat);
    kneeL.position.set(-0.24, 0.0, -0.06);
    const kneeR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.18), suitMat);
    kneeR.position.set(0.24, 0.0, -0.06);
    riderGroup.add(kneeL, kneeR);

    return { root, wheeliePivot, leanGroup, frontWheel, rearWheel, riderGroup, kneeL, kneeR, flames, tailLightMat };
  }

  _buildTrafficMesh(kind) {
    const g = new THREE.Group();
    if (kind === 'scooter') {
      const col = 0xf59e0b;
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.72, 1.75),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 })
      );
      body.position.y = 0.58;
      const rider = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.7, 0.42),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 })
      );
      rider.position.set(0, 1.15, 0.1);
      g.add(body, rider);
      return { mesh: g, halfW: 0.55, halfL: 1.0 };
    }
    if (kind === 'van') {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.15, 1.95, 4.6),
        new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.35, clearcoat: 0.5 })
      );
      body.position.y = 1.15;
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.32, 4.64),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 })
      );
      stripe.position.y = 1.0;
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(2.05, 0.6, 4.65),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15 })
      );
      glass.position.y = 1.65;
      g.add(body, stripe, glass);
      return { mesh: g, halfW: 1.2, halfL: 2.5 };
    }
    // Sports car
    const palette = [0x3b82f6, 0x10b981, 0xe11d48, 0xeab308, 0x8b5cf6];
    const col = palette[Math.floor(Math.random() * palette.length)];
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.86, 0.72, 3.9),
      new THREE.MeshPhysicalMaterial({ color: col, metalness: 0.7, roughness: 0.22, clearcoat: 0.9 })
    );
    body.position.y = 0.56;
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.5, 1.8),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15 })
    );
    cabin.position.set(0, 1.08, 0.15);
    const tail = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.12, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.2 })
    );
    tail.position.set(0, 0.68, 1.96);
    g.add(body, cabin, tail);
    return { mesh: g, halfW: 1.05, halfL: 2.1 };
  }

  _buildCoastalEnvironment(scene, spline, cfg, biome) {
    const N = spline.segments;
    const hw = spline.roadWidth * 0.5;

    // 1. Winding & Elevated Asphalt Road Ribbon (1 draw call)
    const rPos = [], rNorm = [], rUv = [], rIdx = [];
    for (let i = 0; i <= N; i++) {
      const s = spline.samples[i];
      const bank = THREE.MathUtils.clamp(-s.curvature * 0.12, -0.14, 0.14);
      const rightT = s.right.clone();
      rightT.y += bank;
      rightT.normalize();
      const pL = s.pos.clone().addScaledVector(rightT, -hw);
      const pR = s.pos.clone().addScaledVector(rightT, hw);
      const nrm = new THREE.Vector3().crossVectors(rightT, s.tangent).normalize();
      rPos.push(pL.x, pL.y, pL.z, pR.x, pR.y, pR.z);
      rNorm.push(nrm.x, nrm.y, nrm.z, nrm.x, nrm.y, nrm.z);
      const v = (i / N) * (spline.totalLength / 8.5);
      rUv.push(0, v, 1, v);
      if (i < N) {
        const b = i * 2;
        rIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
    roadGeo.setAttribute('normal', new THREE.Float32BufferAttribute(rNorm, 3));
    roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rUv, 2));
    roadGeo.setIndex(rIdx);
    const roadTex = createRoadTexture({ asphalt: '#222a36', edge: '#f8fafc', dash: '#fbbf24', lanes: 2, repeatY: 1 });
    roadTex.anisotropy = 8;
    const roadMesh = new THREE.Mesh(roadGeo, new THREE.MeshStandardMaterial({
      map: roadTex,
      roughness: biome.rain ? 0.25 : 0.62,
      metalness: biome.rain ? 0.35 : 0.08
    }));
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    // 2. Left-Side Mediterranean Stone Cliff Wall (1 draw call)
    const cPos = [], cUv = [], cIdx = [];
    for (let i = 0; i <= N; i++) {
      const s = spline.samples[i];
      const baseP = s.pos.clone().addScaledVector(s.right, -hw - 1.4);
      const topP = s.pos.clone().addScaledVector(s.right, -hw - 10.5);
      topP.y += 18 + Math.sin(i * 0.27) * 4.5;
      cPos.push(baseP.x, baseP.y - 2, baseP.z, topP.x, topP.y, topP.z);
      const v = (i / N) * (spline.totalLength / 28);
      cUv.push(0, v, 1, v);
      if (i < N) {
        const b = i * 2;
        cIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const cliffGeo = new THREE.BufferGeometry();
    cliffGeo.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
    cliffGeo.setAttribute('uv', new THREE.Float32BufferAttribute(cUv, 2));
    cliffGeo.setIndex(cIdx);
    cliffGeo.computeVertexNormals();
    const stoneTex = createSurfaceTexture('stone', 2, 1);
    scene.add(new THREE.Mesh(cliffGeo, new THREE.MeshStandardMaterial({
      map: stoneTex,
      color: biome.cliffColor,
      roughness: 0.9,
      side: THREE.DoubleSide
    })));

    // 3. Left & Right Guardrails + Apex Curbs (batched, 3 draw calls)
    const buildRailRibbon = (offsetX) => {
      const pos = [], idx = [];
      for (let i = 0; i <= N; i++) {
        const s = spline.samples[i];
        const p = s.pos.clone().addScaledVector(s.right, offsetX);
        pos.push(p.x, p.y + 0.15, p.z, p.x, p.y + 0.85, p.z);
        if (i < N) {
          const b = i * 2;
          idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return new THREE.Mesh(g, new THREE.MeshStandardMaterial({
        color: biome.railColor,
        metalness: 0.65,
        roughness: 0.35,
        side: THREE.DoubleSide
      }));
    };
    scene.add(buildRailRibbon(-hw - 0.35), buildRailRibbon(hw + 0.35));

    // Red-and-white FIA apex curbs along curves
    const curbPos = [], curbUv = [], curbIdx = [];
    let curbVert = 0;
    for (let i = 0; i < N; i++) {
      const s0 = spline.samples[i];
      const s1 = spline.samples[i + 1];
      if (Math.abs(s0.curvature) < 0.12) continue;
      const side = s0.curvature > 0 ? 1 : -1;
      const a0 = s0.pos.clone().addScaledVector(s0.right, side * (hw - 0.55));
      const b0 = s0.pos.clone().addScaledVector(s0.right, side * hw);
      const a1 = s1.pos.clone().addScaledVector(s1.right, side * (hw - 0.55));
      const b1 = s1.pos.clone().addScaledVector(s1.right, side * hw);
      curbPos.push(a0.x, a0.y + 0.04, a0.z, b0.x, b0.y + 0.04, b0.z, a1.x, a1.y + 0.04, a1.z, b1.x, b1.y + 0.04, b1.z);
      curbUv.push(0, i, 1, i, 0, i + 1, 1, i + 1);
      curbIdx.push(curbVert, curbVert + 1, curbVert + 2, curbVert + 1, curbVert + 3, curbVert + 2);
      curbVert += 4;
    }
    if (curbIdx.length > 0) {
      const curbGeo = new THREE.BufferGeometry();
      curbGeo.setAttribute('position', new THREE.Float32BufferAttribute(curbPos, 3));
      curbGeo.setAttribute('uv', new THREE.Float32BufferAttribute(curbUv, 2));
      curbGeo.setIndex(curbIdx);
      curbGeo.computeVertexNormals();
      scene.add(new THREE.Mesh(curbGeo, new THREE.MeshStandardMaterial({ map: createCurbTexture(), roughness: 0.6, side: THREE.DoubleSide })));
    }

    // 4. Enclosed Coastal Limestone Tunnels (clear of camera height)
    this.tunnelRanges = [[0.26, 0.34], [0.62, 0.70]];
    const tunnelMat = new THREE.MeshStandardMaterial({ map: stoneTex, color: 0x475569, roughness: 0.85, side: THREE.BackSide });
    const stripMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (const [tStart, tEnd] of this.tunnelRanges) {
      const i0 = Math.floor(tStart * N);
      const i1 = Math.min(N, Math.ceil(tEnd * N));
      const tPos = [], tUv = [], tIdx = [];
      const arcSteps = 7;
      const rad = hw + 2.2;
      for (let i = i0; i <= i1; i++) {
        const s = spline.samples[i];
        const v = (i - i0) * 0.5;
        for (let a = 0; a <= arcSteps; a++) {
          const ang = (a / arcSteps) * Math.PI;
          const p = s.pos.clone()
            .addScaledVector(s.right, -Math.cos(ang) * rad)
            .add(new THREE.Vector3(0, Math.sin(ang) * 9.8, 0));
          tPos.push(p.x, p.y, p.z);
          tUv.push(a / arcSteps, v);
        }
        if (i < i1) {
          const row = (i - i0) * (arcSteps + 1);
          const next = (i - i0 + 1) * (arcSteps + 1);
          for (let a = 0; a < arcSteps; a++) {
            tIdx.push(row + a, next + a, row + a + 1, row + a + 1, next + a, next + a + 1);
          }
        }
      }
      const tGeo = new THREE.BufferGeometry();
      tGeo.setAttribute('position', new THREE.Float32BufferAttribute(tPos, 3));
      tGeo.setAttribute('uv', new THREE.Float32BufferAttribute(tUv, 2));
      tGeo.setIndex(tIdx);
      tGeo.computeVertexNormals();
      scene.add(new THREE.Mesh(tGeo, tunnelMat));

      // Overhead strip lights inside tunnel
      for (let i = i0 + 2; i < i1 - 1; i += 4) {
        const s = spline.samples[i];
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 1.4), stripMat);
        lamp.position.copy(s.pos).add(new THREE.Vector3(0, 9.2, 0));
        lamp.rotation.y = Math.atan2(-s.tangent.x, -s.tangent.z);
        scene.add(lamp);
      }
    }

    // 5. Instanced Mediterranean Cypress Trees & Lamp Posts (2 draw calls)
    const treeCount = 56;
    const trunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.18, 0.25, 2.2, 6),
      new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 }),
      treeCount
    );
    const foliageInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(1.1, 5.4, 7),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 }),
      treeCount
    );
    const dummy = new THREE.Object3D();
    for (let i = 0; i < treeCount; i++) {
      const dist = (i + 0.5) * (spline.totalLength / treeCount);
      const s = spline.sampleAt(dist);
      const p = s.pos.clone().addScaledVector(s.right, -hw - 1.8 - (i % 3) * 0.7);
      dummy.position.set(p.x, p.y + 1.1, p.z);
      dummy.scale.setScalar(0.85 + (i % 4) * 0.18);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(p.x, p.y + 4.4, p.z);
      dummy.updateMatrix();
      foliageInst.setMatrixAt(i, dummy.matrix);
    }
    scene.add(trunkInst, foliageInst);

    // 6. Checkpoints (25%, 50%, 75%) & Checkered Finish Gantry
    this.checkpoints = [0.25, 0.5, 0.75].map((pct) => ({
      dist: spline.totalLength * pct,
      passed: false
    }));
    const cpMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 });
    for (const cp of this.checkpoints) {
      const s = spline.sampleAt(cp.dist);
      const arch = new THREE.Mesh(new THREE.TorusGeometry(hw + 0.8, 0.24, 6, 16, Math.PI), cpMat);
      arch.position.copy(s.pos);
      arch.rotation.y = Math.atan2(-s.tangent.x, -s.tangent.z);
      scene.add(arch);
    }

    // Finish Gantry + Lighthouse
    const finSample = spline.sampleAt(spline.totalLength - 4);
    const gantry = new THREE.Group();
    gantry.position.copy(finSample.pos);
    gantry.rotation.y = Math.atan2(-finSample.tangent.x, -finSample.tangent.z);
    const pillarGeo = new THREE.BoxGeometry(0.7, 8.5, 0.7);
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.5, roughness: 0.4 });
    const pL = new THREE.Mesh(pillarGeo, pillarMat);
    pL.position.set(-hw - 0.4, 4.25, 0);
    const pR = new THREE.Mesh(pillarGeo, pillarMat);
    pR.position.set(hw + 0.4, 4.25, 0);
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(spline.roadWidth + 1.4, 1.8, 0.45),
      new THREE.MeshBasicMaterial({ map: createCheckeredTexture() })
    );
    banner.position.set(0, 7.6, 0);
    gantry.add(pL, pR, banner);
    scene.add(gantry);

    // 7. Animated Mediterranean Sea
    const waterTex = createSurfaceTexture('water', 24, 24);
    const seaGeo = new THREE.PlaneGeometry(540, 620, 26, 26);
    const sea = new THREE.Mesh(
      seaGeo,
      new THREE.MeshStandardMaterial({ map: waterTex, color: biome.seaColor, roughness: 0.18, metalness: 0.48 })
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(175, -2.5, 0);
    sea.userData.baseZ = Float32Array.from(seaGeo.attributes.position.array.filter((_, idx) => idx % 3 === 2));
    scene.add(sea);
    this.seaMesh = sea;
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    const biome = this._getBiome();
    this.cfg = this._buildStageConfig(this.level);
    this.trackLength = this.cfg.trackLength;

    const pts = createCoastalSplinePoints(this.cfg.lvl, this.trackLength);
    this.spline = new SplineTrack(pts, { roadWidth: 14.4, segments: 240 });
    this._buildCoastalEnvironment(scene, this.spline, this.cfg, biome);

    this.clouds = buildFloatingClouds(scene, { count: 10, radius: 85, yMin: 26, yMax: 40 });
    this.weather = biome.rain ? createWeatherSystem(scene, { type: 'rain', count: 220, area: 48 }) : null;

    // Player state
    this.dist = 4;
    this.latX = 0;
    this.latVel = 0;
    this.speed = 0;
    this.lean = 0;
    this.wheelie = 0;
    this.tucking = false;
    this.drifting = false;
    this.nitro = 100;
    this.hp = 100;
    this.invuln = 0;
    this.timeLeft = this.cfg.baseTime;
    this.driftScore = 0;
    this.driftMult = 1.0;
    this.nearMissCount = 0;
    this.nearMissCombo = 1;
    this.slipstreaming = false;
    this.camIdx = 0;
    this.animTime = 0;
    this._bannerText = '';
    this._bannerTimer = 0;
    this._lastGear = 1;

    this.playerRig = this._buildSuperbikeMesh({ bodyColor: 0xef4444, accentColor: 0xf8fafc, isPlayer: true });
    scene.add(this.playerRig.root);

    // Competitive AI Rivals (or Boss Duel)
    this.rivals = [];
    for (let i = 0; i < this.cfg.rivalCount; i++) {
      const isBoss = this.cfg.isBoss && i === 0;
      const pal = isBoss ? [this.cfg.boss.body, this.cfg.boss.accent] : RIVAL_PALETTES[i % RIVAL_PALETTES.length];
      const rig = this._buildSuperbikeMesh({ bodyColor: pal[0], accentColor: pal[1], isPlayer: false });
      scene.add(rig.root);
      this.rivals.push({
        rig,
        name: isBoss ? this.cfg.boss.name : `RIVAL-${i + 1}`,
        isBoss,
        dist: 12 + i * 7,
        latX: (i % 2 === 0 ? -2.6 : 2.6),
        targetLat: (i % 2 === 0 ? -2.6 : 2.6),
        speed: 45,
        basePace: isBoss ? (77 + this.cfg.lvl * 0.48) : (64 + (i % 4) * 3.5 + this.cfg.lvl * 0.36),
        lean: 0
      });
    }

    // Multi-Class Coastal Traffic (Scooters, Sports Cars, Tour Vans)
    this.traffic = [];
    const classes = ['scooter', 'car', 'van'];
    const lanes = [-4.6, -1.6, 1.6, 4.6];
    const spacing = Math.max(42, (this.trackLength - 180) / this.cfg.trafficCount);
    for (let i = 0; i < this.cfg.trafficCount; i++) {
      const kind = classes[i % classes.length];
      const built = this._buildTrafficMesh(kind);
      scene.add(built.mesh);
      const laneIdx = (i * 3 + 1) % lanes.length;
      const spdBase = kind === 'scooter' ? 24 : (kind === 'van' ? 28 : 37);
      this.traffic.push({
        kind,
        mesh: built.mesh,
        halfW: built.halfW,
        halfL: built.halfL,
        dist: 110 + i * spacing,
        latX: lanes[laneIdx],
        targetLat: lanes[laneIdx],
        laneTimer: 2 + (i % 5),
        speed: spdBase * this.cfg.trafficSpeedScale,
        nearMissed: false
      });
    }

    // Replace default BaseThreeGame overlay with RacingHud + Audio
    if (this.hud) {
      this.hud.destroy();
      this.hud = null;
    }
    this.racingHud = new RacingHud(this.canvas, {
      onCameraSwitch: () => { this.camIdx = (this.camIdx + 1) % CAM_MODES.length; },
      onToggleMute: () => this.audio?.toggleMute(),
      showMinimap: true
    });
    this.racingHud.setMinimapSpline(this.spline.getMinimapPoints(52));

    this.audio = new RacingAudioEngine(this.sound, { vehicleClass: 'moto' });
    this.audio.start();

    camera.position.set(0, 4.5, 8);
    this._sampleCache = { pos: new THREE.Vector3(), tangent: new THREE.Vector3(), right: new THREE.Vector3(), curvature: 0, progress: 0 };
  }

  _showBanner(text, dur = 1.6) {
    this._bannerText = text;
    this._bannerTimer = dur;
  }

  _inTunnel(progress) {
    return this.tunnelRanges?.some(([a, b]) => progress >= a && progress <= b) ?? false;
  }

  _placeOnSpline(obj, dist, latX, leanRad = 0) {
    const s = this.spline.sampleAt(dist, this._sampleCache);
    obj.position.copy(s.pos).addScaledVector(s.right, latX);
    obj.rotation.set(0, Math.atan2(-s.tangent.x, -s.tangent.z), 0);
    return s;
  }

  update(dt) {
    this.animTime += dt;
    if (this._bannerTimer > 0) {
      this._bannerTimer -= dt;
      if (this._bannerTimer <= 0) this._bannerText = '';
    }
    if (this.invuln > 0) this.invuln = Math.max(0, this.invuln - dt);

    if (this.input.consumePress('KeyC')) {
      this.camIdx = (this.camIdx + 1) % CAM_MODES.length;
    }

    const touch = this.racingHud?.touch || {};
    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']) || Boolean(touch.up);
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']) || Boolean(touch.down);
    const steer = (this.input.anyDown(['KeyD', 'ArrowRight']) || touch.right ? 1 : 0) -
                  (this.input.anyDown(['KeyA', 'ArrowLeft']) || touch.left ? 1 : 0);
    const wantTuck = this.input.anyDown(['ShiftLeft', 'ShiftRight']) || Boolean(touch.drift);
    const wantNitro = this.input.anyDown(['Space']) || Boolean(touch.nitro);

    const biome = this._getBiome();
    const curSample = this.spline.sampleAt(this.dist, this._sampleCache);
    const inTunnel = this._inTunnel(curSample.progress);

    // Slipstream check behind rivals/traffic
    this.slipstreaming = false;
    const allAhead = [...this.rivals, ...this.traffic];
    for (const v of allAhead) {
      const dz = v.dist - this.dist;
      if (dz > 2.5 && dz < 28 && Math.abs(v.latX - this.latX) < 1.65) {
        this.slipstreaming = true;
        break;
      }
    }
    if (this.slipstreaming && this.speed > 30) {
      this.nitro = Math.min(100, this.nitro + 22 * dt);
    }

    // Aero Tuck vs Wheelie/Nitrous Burst vs Rear-Brake Drift
    this.tucking = wantTuck && !brake && this.speed > 20;
    const boosting = wantNitro && this.nitro > 4 && this.speed > 20;
    this.drifting = brake && Math.abs(steer) > 0 && this.speed > 32;

    const baseMax = 82;
    const tuckMax = baseMax * 1.18; // +18% top speed in Aero Tuck
    const nitroMax = 114;
    const targetMax = boosting ? nitroMax : (this.tucking ? tuckMax : baseMax);

    if (boosting) {
      this.nitro = Math.max(0, this.nitro - 26 * dt);
      this.wheelie = THREE.MathUtils.lerp(this.wheelie, 0.34, 8 * dt);
      this.speed = Math.min(targetMax, this.speed + 52 * dt);
      if (Math.random() < 0.65) {
        const p = this.playerRig.root.position;
        this.fx3d?.spawn(p.x, p.y + 0.35, p.z, { count: 2, color: '#38bdf8', speed: 6 });
      }
    } else {
      this.wheelie = THREE.MathUtils.lerp(this.wheelie, 0, 8 * dt);
      this.nitro = Math.min(100, this.nitro + 3.2 * dt);
      if (throttle) {
        const accel = this.tucking ? 40 : 34;
        this.speed = Math.min(targetMax, this.speed + accel * dt);
      } else if (brake) {
        this.speed = Math.max(0, this.speed - (this.drifting ? 28 : 66) * dt);
      } else {
        this.speed = Math.max(0, this.speed - 11 * dt);
      }
    }

    // Counter-steer Lean Physics (up to ±35° = 0.61 rad)
    const maxLean = 0.61;
    const leanRate = this.tucking ? 4.2 : 6.0;
    const targetLean = steer * maxLean;
    this.lean = THREE.MathUtils.lerp(this.lean, targetLean, leanRate * dt);

    // Centrifugal curve drift + coastal crosswind gusts
    const grip = biome.wetGrip * (this.drifting ? 0.78 : 1.0);
    const steerAuthority = (this.tucking ? 15.5 : 22.0) * grip;
    const centrifugal = -curSample.curvature * (this.speed * this.speed) * 0.0036;
    const wind = inTunnel ? 0 : Math.sin(this.animTime * 1.1 + this.dist * 0.01) * biome.windStrength * 3.8;
    const targetLatVel = (this.lean / maxLean) * steerAuthority + centrifugal + wind;
    this.latVel = THREE.MathUtils.lerp(this.latVel, targetLatVel, 9.5 * dt);
    this.latX += this.latVel * dt;

    // Guardrail collision clamp
    const railLimit = 6.25;
    if (Math.abs(this.latX) > railLimit) {
      this.latX = Math.sign(this.latX) * railLimit;
      this.latVel *= -0.3;
      if (this.speed > 42 && this.invuln <= 0) {
        this.speed *= 0.84;
        this.hp = Math.max(0, this.hp - 7);
        this.invuln = 0.45;
        this.audio?.playCrash();
        const p = this.playerRig.root.position;
        this.fx3d?.spawn(p.x, p.y + 0.7, p.z, { count: 10, color: '#facc15', speed: 8 });
      }
    }

    this.dist += this.speed * dt;

    // Drift & High-Lean Apex scoring
    if (this.speed > 38 && (this.drifting || Math.abs(this.lean) > 0.36)) {
      const pts = (this.drifting ? 95 : 55) * dt * this.driftMult;
      this.driftScore += pts;
      this.driftMult = Math.min(3.5, this.driftMult + 0.25 * dt);
      if (this.drifting && Math.random() < 0.5) {
        const p = this.playerRig.root.position;
        this.fx3d?.spawn(p.x, p.y + 0.15, p.z, { count: 2, color: '#e2e8f0', speed: 3 });
      }
    } else {
      this.driftMult = Math.max(1.0, this.driftMult - 0.5 * dt);
    }

    // Update Player Superbike Mesh & Articulated Rider
    const pSample = this._placeOnSpline(this.playerRig.root, this.dist, this.latX);
    this.playerRig.wheeliePivot.rotation.x = this.wheelie;
    this.playerRig.leanGroup.rotation.z = -this.lean;
    const wheelSpin = (this.speed * dt) / 0.36;
    this.playerRig.frontWheel.rotation.x -= wheelSpin;
    this.playerRig.rearWheel.rotation.x -= wheelSpin;
    this.playerRig.riderGroup.position.y = this.tucking ? 0.82 : 1.0;
    this.playerRig.riderGroup.rotation.x = this.tucking ? 0.42 : 0.0;
    this.playerRig.riderGroup.position.x = this.lean * 0.28;
    this.playerRig.kneeL.rotation.z = this.lean < -0.15 ? 0.45 : 0;
    this.playerRig.kneeR.rotation.z = this.lean > 0.15 ? -0.45 : 0;
    this.playerRig.tailLightMat.emissiveIntensity = brake ? 3.2 : 1.1;
    for (const fl of this.playerRig.flames) {
      fl.visible = boosting || this.tucking;
      if (fl.visible) fl.scale.setScalar((boosting ? 1.25 : 0.65) + Math.random() * 0.35);
    }

    // Update AI Rivals
    for (const r of this.rivals) {
      const rSample = this.spline.sampleAt(r.dist, this._sampleCache);
      const gap = this.dist - r.dist;
      const rubber = r.isBoss
        ? THREE.MathUtils.clamp(gap * 0.38, -8, 16)
        : THREE.MathUtils.clamp(gap * 0.22, -10, 11);
      const cornerSlow = Math.max(0.76, 1 - Math.abs(rSample.curvature) * 0.35);
      const targetSpd = (r.basePace + rubber) * cornerSlow;
      r.speed = THREE.MathUtils.lerp(r.speed, targetSpd, 2.5 * dt);
      r.dist += r.speed * dt;
      r.targetLat = THREE.MathUtils.clamp(-rSample.curvature * 5.5, -4.6, 4.6);
      r.latX = THREE.MathUtils.lerp(r.latX, r.targetLat, 2.2 * dt);
      r.lean = THREE.MathUtils.lerp(r.lean, THREE.MathUtils.clamp((r.targetLat - r.latX) * 0.35, -0.5, 0.5), 6 * dt);
      this._placeOnSpline(r.rig.root, r.dist, r.latX);
      r.rig.leanGroup.rotation.z = -r.lean;
      r.rig.frontWheel.rotation.x -= (r.speed * dt) / 0.36;
      r.rig.rearWheel.rotation.x -= (r.speed * dt) / 0.36;
    }

    // Update Multi-Class Traffic & Collisions / Near-Misses
    const playerPos = this.playerRig.root.position;
    for (const t of this.traffic) {
      t.dist += t.speed * dt;
      t.laneTimer -= dt;
      if (t.laneTimer <= 0) {
        t.laneTimer = 3.5 + Math.random() * 3.5;
        const lanes = [-4.6, -1.6, 1.6, 4.6];
        t.targetLat = lanes[Math.floor(Math.random() * lanes.length)];
      }
      t.latX = THREE.MathUtils.lerp(t.latX, t.targetLat, 2.0 * dt);
      if (t.dist < this.dist - 24 && this.dist < this.trackLength - 180) {
        t.dist = Math.min(this.trackLength - 40, this.dist + 160 + Math.random() * 220);
        t.nearMissed = false;
      }
      this._placeOnSpline(t.mesh, t.dist, t.latX);

      const dDist = Math.abs(t.dist - this.dist);
      const dLat = Math.abs(t.latX - this.latX);
      if (dDist < t.halfL + 0.95 && dLat < t.halfW + 0.42) {
        if (this.invuln <= 0) {
          this.speed *= 0.52;
          this.hp = Math.max(0, this.hp - 18);
          this.invuln = 0.75;
          t.dist += 32;
          this.fx3d?.spawn(playerPos.x, playerPos.y + 0.9, playerPos.z, { count: 16, color: '#facc15', speed: 12 });
          this.audio?.playCrash();
          if (this.sound?.hit) this.sound.hit();
        }
      } else if (!t.nearMissed && dDist < t.halfL + 1.4 && dLat < t.halfW + 2.1 && this.speed > 48) {
        t.nearMissed = true;
        this.nearMissCount += 1;
        this.nitro = Math.min(100, this.nitro + 18);
        this._showBanner(`NEAR MISS x${this.nearMissCombo}! +NITRO`, 1.1);
        this.nearMissCombo = Math.min(6, this.nearMissCombo + 1);
        this.audio?.playPickup();
      }
    }

    // Checkpoints
    for (const cp of this.checkpoints) {
      if (!cp.passed && this.dist >= cp.dist) {
        cp.passed = true;
        this.timeLeft += 5.5;
        this._showBanner('CHECKPOINT! +5.5s', 1.2);
        this.audio?.playCheckpoint();
      }
    }

    // Camera modes (Chase, Low-Fork, Cockpit/Helmet)
    const camMode = CAM_MODES[this.camIdx];
    const cam = this.ctx3d.camera;
    const speedRatio = Math.min(1, this.speed / 100);
    const targetFov = camMode === 'LOW-FORK' ? 74 + speedRatio * 10 : (64 + speedRatio * 14);
    if (Math.abs(cam.fov - targetFov) > 0.2) {
      cam.fov = THREE.MathUtils.lerp(cam.fov, targetFov, 6 * dt);
      cam.updateProjectionMatrix();
    }

    const fwd = pSample.tangent;
    const right = pSample.right;
    if (camMode === 'CHASE') {
      cam.position.copy(playerPos)
        .addScaledVector(fwd, -6.8)
        .addScaledVector(right, -this.lean * 0.8)
        .add(new THREE.Vector3(0, 2.85, 0));
      const look = playerPos.clone().addScaledVector(fwd, 18).add(new THREE.Vector3(0, 1.2, 0));
      cam.lookAt(look);
      cam.rotateZ(-this.lean * 0.14);
    } else if (camMode === 'LOW-FORK') {
      cam.position.copy(playerPos).addScaledVector(fwd, 0.35).add(new THREE.Vector3(0, 0.95, 0));
      cam.lookAt(playerPos.clone().addScaledVector(fwd, 26).add(new THREE.Vector3(0, 0.8, 0)));
      cam.rotateZ(-this.lean * 0.28);
    } else {
      // COCKPIT / HELMET
      cam.position.copy(playerPos).addScaledVector(fwd, -0.05).add(new THREE.Vector3(this.lean * 0.22, 1.52, 0));
      cam.lookAt(playerPos.clone().addScaledVector(fwd, 28).add(new THREE.Vector3(0, 1.25, 0)));
      cam.rotateZ(-this.lean * 0.38);
    }

    // Environment follow (ocean, clouds, rain)
    if (this.seaMesh) {
      this.seaMesh.position.z = playerPos.z - 120;
      const posAttr = this.seaMesh.geometry.attributes.position;
      const baseZ = this.seaMesh.userData.baseZ;
      for (let i = 0; i < posAttr.count; i++) {
        posAttr.setZ(i, baseZ[i] + Math.sin(posAttr.getX(i) * 0.04 + this.animTime * 2.2) * 0.35);
      }
      posAttr.needsUpdate = true;
    }
    if (this.clouds) this.clouds.position.set(playerPos.x, 0, playerPos.z);
    if (this.weather) {
      this.weather.points.position.set(playerPos.x, playerPos.y, playerPos.z);
      this.weather.update(dt, this.animTime);
    }

    // Audio update
    const gear = Math.min(6, Math.max(1, Math.ceil((this.speed / 95) * 6)));
    if (gear !== this._lastGear) {
      if (gear > this._lastGear) this.audio?.playShift();
      this._lastGear = gear;
    }
    const rpmRatio = Math.min(1, 0.18 + ((this.speed % 18) / 18) * 0.72 + (boosting ? 0.15 : 0));
    this.audio?.update({
      speedRatio,
      rpmRatio,
      braking: brake,
      drifting: this.drifting,
      boosting,
      rain: biome.rain
    });

    // Timer & Score
    this.timeLeft -= dt;
    this.reportScore(this.dist * 0.65 + this.driftScore + this.nearMissCount * 150);

    // Win / Fail checks
    if (this.dist >= this.trackLength) {
      const pos = this._getPlayerRank();
      if (this.cfg.isBoss && pos > 1) {
        this.failGame();
      } else {
        const objMet = this._isObjectiveMet(pos);
        let stars = 1;
        if (objMet) stars = 2;
        if (objMet && (pos === 1 || this.timeLeft >= 10)) stars = 3;
        this.audio?.playVictory();
        this.finishStage(stars);
      }
    } else if (this.timeLeft <= 0 || this.hp <= 0) {
      this.failGame();
    }
  }

  _getPlayerRank() {
    let rank = 1;
    for (const r of this.rivals) {
      if (r.dist > this.dist) rank++;
    }
    return rank;
  }

  _isObjectiveMet(pos) {
    const o = this.cfg.objective;
    if (o === 'BOSS_DUEL') return pos === 1;
    if (o === 'SPRINT') return pos <= 3;
    if (o === 'DRIFT_TRIAL') return this.driftScore >= this.cfg.targetDrift;
    if (o === 'NEAR_MISS') return this.nearMissCount >= this.cfg.targetNearMiss;
    if (o === 'TIME_ATTACK') return this.timeLeft >= this.cfg.targetTimeLeft;
    return this.hp >= this.cfg.targetHp;
  }

  renderHud() {
    if (!this.racingHud) return;
    const biome = this._getBiome();
    const pos = this._getPlayerRank();
    const totalRacers = this.rivals.length + 1;
    const suffix = pos === 1 ? 'st' : (pos === 2 ? 'nd' : (pos === 3 ? 'rd' : 'th'));
    const leadRival = this.rivals.reduce((best, r) => (!best || r.dist > best.dist ? r : best), null);
    const gapSec = leadRival ? ((this.dist - leadRival.dist) / Math.max(25, this.speed || 45)).toFixed(1) : '0.0';
    const gapText = pos === 1 ? 'P1 LEAD' : `${gapSec}s`;

    const progress = Math.min(1, Math.max(0, this.dist / this.trackLength));
    const speedKmh = Math.round(this.speed * 3.1);
    const gear = this.speed < 2 ? 'N' : String(this._lastGear);
    const rpmRatio = Math.min(1, 0.15 + (this.speed / 100) * 0.85);
    const leanDeg = Math.round((this.lean / 0.61) * 35);
    const posture = this.wheelie > 0.14 ? 'WHEELIE!' : (this.tucking ? 'AERO TUCK' : (this.slipstreaming ? 'SLIPSTREAM' : `LEAN ${leanDeg}°`));

    let objStatus = this.cfg.objLabel;
    if (this.cfg.objective === 'DRIFT_TRIAL') objStatus = `DRIFT ${Math.round(this.driftScore)}/${this.cfg.targetDrift}`;
    else if (this.cfg.objective === 'NEAR_MISS') objStatus = `NEAR MISS ${this.nearMissCount}/${this.cfg.targetNearMiss}`;

    const playerXZ = { x: this.playerRig.root.position.x, z: this.playerRig.root.position.z };
    const rivalXZs = this.rivals.map((r) => ({ x: r.rig.root.position.x, z: r.rig.root.position.z }));

    this.racingHud.update({
      zone: `${biome.name} • LVL ${this.cfg.lvl}`,
      stageLabel: `STAGE ${this.cfg.lvl}/30 • ${this.cfg.objective.replace('_', ' ')}`,
      posText: `${pos}${suffix} / ${totalRacers}`,
      gapText,
      timeLeft: this.timeLeft,
      metaText: `${posture} • ${Math.round(progress * 100)}%`,
      progress,
      objectiveText: objStatus,
      speedKmh,
      rpmRatio,
      gear,
      nitro: this.nitro,
      tokens: this.nearMissCount,
      camName: CAM_MODES[this.camIdx],
      hp: this.hp,
      driftScore: this.drifting ? this.driftScore : 0,
      driftMult: this.driftMult,
      banner: this.paused ? 'PAUSED — PRESS P TO RESUME' : this._bannerText,
      playerXZ,
      rivalXZs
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
    this.seaMesh = null;
    this.clouds = null;
    this.weather = null;
    this.rivals = [];
    this.traffic = [];
    super.teardownScene();
  }
}

export default MotoHorizonCoastalRidge;
