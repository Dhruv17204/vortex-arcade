import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture, createWeatherSystem } from '../shared/v2/three-kit.js';
import { createSculptedRacingCar, animateVehicleRig } from '../shared/v2/racing-assets.js';
import { SplineTrack } from '../shared/v2/racing-spline.js';
import { RacingHud } from '../shared/v2/racing-hud.js';
import { RacingAudioEngine } from '../shared/v2/racing-audio.js';

const BIOMES = [
  {
    name: 'Pinecrest Cedar Trails',
    weather: 'ALPINE CRISP',
    bg: 0x2b4c6f,
    skyColor: 0xbae6fd,
    fogColor: 0x7dd3fc,
    groundColor: 0x3f4a3c,
    sunColor: 0xfff7ed,
    sunIntensity: 2.2,
    rimColor: 0x93c5fd,
    fogDensity: 0.0022,
    weatherType: 'snow',
    weatherCount: 90,
    roadColor: 0x6b5344,
    shoulderColor: 0x4b5548,
    cliffColor: 0x57534e,
    nightPod: false
  },
  {
    name: 'Monsoon Mudflats & Gorge',
    weather: 'MONSOON STORM',
    bg: 0x1e293b,
    skyColor: 0x475569,
    fogColor: 0x334155,
    groundColor: 0x2d241c,
    sunColor: 0xcbd5e1,
    sunIntensity: 1.55,
    rimColor: 0x60a5fa,
    fogDensity: 0.0042,
    weatherType: 'rain',
    weatherCount: 240,
    roadColor: 0x4a3728,
    shoulderColor: 0x3b2f24,
    cliffColor: 0x3f3f46,
    nightPod: false
  },
  {
    name: 'Alpine Scree & Switchbacks',
    weather: 'HIGHLAND DUSK',
    bg: 0x312338,
    skyColor: 0xfb923c,
    fogColor: 0x7c5869,
    groundColor: 0x3b3533,
    sunColor: 0xfdba74,
    sunIntensity: 1.85,
    rimColor: 0xf97316,
    fogDensity: 0.0031,
    weatherType: 'snow',
    weatherCount: 150,
    roadColor: 0x57534e,
    shoulderColor: 0x64748b,
    cliffColor: 0x44403c,
    nightPod: false
  },
  {
    name: 'Kailash Summit Blizzards',
    weather: 'SUMMIT BLIZZARD',
    bg: 0x0b1528,
    skyColor: 0x1e3a5f,
    fogColor: 0x1e293b,
    groundColor: 0x475569,
    sunColor: 0xe0f2fe,
    sunIntensity: 1.35,
    rimColor: 0x38bdf8,
    fogDensity: 0.0052,
    weatherType: 'snow',
    weatherCount: 280,
    roadColor: 0x64748b,
    shoulderColor: 0xcbd5e1,
    cliffColor: 0x334155,
    nightPod: true
  }
];

const BOSS_ROSTER = [
  { name: 'Marcus Lind', tint: 0xdc2626, accent: 0xfacc15 },
  { name: 'Tara Sherpa', tint: 0x0284c7, accent: 0x38bdf8 },
  { name: 'Viktor Kholod', tint: 0x4f46e5, accent: 0xe0f2fe },
  { name: 'Kenji Sato', tint: 0xea580c, accent: 0xfef08a },
  { name: 'Elena Vance', tint: 0x059669, accent: 0x6ee7b7 },
  { name: 'Kailash Apex', tint: 0x18181b, accent: 0xf59e0b }
];

const RIVAL_LIVERIES = [
  { tint: 0xef4444, accent: 0xfef08a },
  { tint: 0x2563eb, accent: 0x93c5fd },
  { tint: 0xf97316, accent: 0xfed7aa },
  { tint: 0xe2e8f0, accent: 0x38bdf8 }
];

const SURFACES = {
  TARMAC: { name: 'WET TARMAC', grip: 1.0, drag: 1.0, speedMult: 1.02, color: '#38bdf8', particle: '#94a3b8' },
  GRAVEL: { name: 'LOOSE GRAVEL', grip: 0.88, drag: 1.08, speedMult: 0.95, color: '#fbbf24', particle: '#a8a29e' },
  BRIDGE: { name: 'TIMBER BRIDGE', grip: 0.84, drag: 1.05, speedMult: 0.94, color: '#d97706', particle: '#b45309' },
  MUD: { name: 'ALPINE MUD', grip: 0.68, drag: 1.28, speedMult: 0.82, color: '#a16207', particle: '#78350f' },
  ICE: { name: 'BLACK ICE', grip: 0.45, drag: 0.92, speedMult: 0.90, color: '#7dd3fc', particle: '#e0f2fe' }
};

const MODE_ROTATION = ['SPRINT', 'DRIFT TRIAL', 'NEAR-MISS RUSH', 'TIME ATTACK', 'SURVIVAL'];
const CAM_MODES = ['CHASE', 'BUMPER', 'COCKPIT'];

function createHimalayanSplinePoints(level, totalLength) {
  const numPts = 40;
  const pts = [];
  const seed = level * 1.47;
  const biomeIdx = Math.min(3, Math.floor((level - 1) / 8));
  const curveAmp = 34 + Math.min(54, level * 1.85);
  const hairpinFreq = 2.4 + Math.min(3.6, level * 0.12);
  const elevScale = 8 + Math.min(24, level * 0.78);

  let z = 0;
  const stepZ = totalLength / (numPts - 1);
  for (let i = 0; i < numPts; i++) {
    const t = i / (numPts - 1);
    const env = Math.sin(t * Math.PI);
    const switchback = Math.sin(t * Math.PI * hairpinFreq + seed) * curveAmp
      + Math.cos(t * Math.PI * (hairpinFreq * 1.85) + seed * 0.5) * (curveAmp * 0.34);
    const x = env * switchback;

    // Elevation: climb, blind crests, and a gorge dip around the bridge (0.44..0.55)
    const climb = Math.sin(t * Math.PI * 1.15) * elevScale;
    const crest = Math.sin(t * Math.PI * (4 + biomeIdx)) * (2.2 + level * 0.12) * env;
    const gorgeDip = -Math.exp(-Math.pow((t - 0.495) / 0.08, 2)) * (3.5 + biomeIdx * 1.2);
    const y = Math.max(-2.5, climb + crest + gorgeDip);

    pts.push(new THREE.Vector3(x, y, z));
    z -= stepZ;
  }
  return pts;
}

function createRallyRoadTexture(baseHex, laneHex, shoulderHex) {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 512;
  const ctx = cv.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 512);

    // Subtle tire ruts
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(54, 0, 26, 512);
    ctx.fillRect(176, 0, 26, 512);

    // Aggregate speckle
    let s = 1337;
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    for (let i = 0; i < 3200; i++) {
      const x = rnd() * 256;
      const y = rnd() * 512;
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(x, y, 2, 3);
    }

    // Shoulder borders
    ctx.fillStyle = shoulderHex;
    ctx.fillRect(0, 0, 12, 512);
    ctx.fillRect(244, 0, 12, 512);

    // Dashed center rally line
    ctx.fillStyle = laneHex;
    for (let y = 12; y < 512; y += 64) {
      ctx.fillRect(125, y, 6, 28);
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class WildlandsRallyBeyondLimits extends BaseThreeGame {
  getControls() {
    return 'W/S or Arrows: Gas/Brake • A/D: Steer • Space: Drift • Shift: Nitro • E: Field Repair • C: Camera • P: Pause';
  }

  _getBiomeIndex() {
    const lvl = Math.max(1, this.level || 1);
    if (lvl <= 7) return 0;
    if (lvl <= 15) return 1;
    if (lvl <= 22) return 2;
    return 3;
  }

  _getBiome() {
    return BIOMES[this._getBiomeIndex()];
  }

  _getStageSpec() {
    const lvl = Math.max(1, Math.min(30, this.level || 1));
    const biome = this._getBiome();
    const isBoss = lvl % 5 === 0;
    const mode = isBoss ? 'BOSS DUEL' : MODE_ROTATION[(lvl - 1) % MODE_ROTATION.length];
    const trackLength = Math.round(2050 + lvl * 180);

    // Base par time is always comfortably winnable at ~55-62 m/s average speed
    let timeLimit = Math.round(trackLength / 47 + 22);
    if (mode === 'TIME ATTACK') timeLimit = Math.round(trackLength / 52 + 16);
    if (mode === 'BOSS DUEL') timeLimit = Math.round(trackLength / 45 + 24);

    const targetDrift = mode === 'DRIFT TRIAL' ? (400 + lvl * 45) : 0;
    const targetNearMiss = mode === 'NEAR-MISS RUSH' ? (3 + Math.floor(lvl * 0.35)) : 0;
    const bossDef = isBoss ? BOSS_ROSTER[Math.min(BOSS_ROSTER.length - 1, Math.floor(lvl / 5) - 1)] : null;
    const rivalCount = isBoss ? 1 : (2 + Math.min(3, Math.floor(lvl / 7)));

    return {
      level: lvl,
      biome,
      mode,
      isBoss,
      bossDef,
      rivalCount,
      trackLength,
      timeLimit,
      targetDrift,
      targetNearMiss
    };
  }

  getSceneOptions() {
    const b = this._getBiome();
    return {
      bg: b.bg,
      skyColor: b.skyColor,
      fogColor: b.fogColor,
      fogDensity: b.fogDensity,
      groundColor: b.groundColor,
      sunColor: b.sunColor,
      sunIntensity: b.sunIntensity,
      rimColor: b.rimColor,
      rimIntensity: 0.78,
      sunX: -32,
      sunY: 28,
      sunZ: 22,
      far: 260,
      bloom: false
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    const spec = this._getStageSpec();
    this.spec = spec;
    this.biome = spec.biome;
    this.biomeIdx = this._getBiomeIndex();

    this.trackLength = spec.trackLength;
    this.roadWidth = 14.0;
    this.roadHalf = this.roadWidth * 0.5;
    this.bridgeStart = 0.44;
    this.bridgeEnd = 0.55;

    // Replace default BaseThreeGame overlay HUD with RacingHud
    if (this.hud) {
      this.hud.destroy();
      this.hud = null;
    }

    // Build 3D Spline Track
    const splinePts = createHimalayanSplinePoints(spec.level, spec.trackLength);
    this.spline = new SplineTrack(splinePts, {
      roadWidth: this.roadWidth,
      segments: Math.min(460, Math.round(spec.trackLength / 14))
    });
    this.trackLength = this.spline.totalLength;

    this._buildTerrainAndRoad(scene);
    this._buildSceneryAndGantries(scene);
    this._buildHazards(scene);
    this._initSkidPool(scene);

    // Weather system
    this.weatherSys = createWeatherSystem(scene, {
      type: this.biome.weatherType,
      count: this.biome.weatherCount,
      area: 64
    });

    // Player state
    this.dist = 4;
    this.lat = 0;
    this.latVel = 0;
    this.speed = 0;
    this.yawOffset = 0;
    this.wheelSpin = 0;
    this.suspension = 100;
    this.repairsLeft = spec.mode === 'SURVIVAL' ? 3 : 2;
    this.repairCooldown = 0;
    this.nitro = 100;
    this.timeLeft = spec.timeLimit;
    this.driftScore = 0;
    this.totalDriftScore = 0;
    this.driftMult = 1;
    this.nearMisses = 0;
    this.gear = '1';
    this.rpmRatio = 0.2;
    this.camModeIdx = 0;
    this.shake = 0;
    this.animTime = 0;
    this.countdownTimer = 1.8;
    this.lastBeepStep = 3;
    this.bannerMsg = `${spec.mode}: ${this.biome.name.toUpperCase()}`;
    this.bannerTimer = 2.6;
    this.paceCall = 'CLEAR STRAIGHT';
    this._lastPaceKey = '';
    this.drafting = false;

    // Reusable temp sample objects
    this._sPlayer = { pos: new THREE.Vector3(), tangent: new THREE.Vector3(), right: new THREE.Vector3(), curvature: 0, progress: 0 };
    this._sAhead = { pos: new THREE.Vector3(), tangent: new THREE.Vector3(), right: new THREE.Vector3(), curvature: 0, progress: 0 };
    this._sRival = { pos: new THREE.Vector3(), tangent: new THREE.Vector3(), right: new THREE.Vector3(), curvature: 0, progress: 0 };
    this._camPos = new THREE.Vector3();
    this._camLook = new THREE.Vector3();
    this._desPos = new THREE.Vector3();
    this._desLook = new THREE.Vector3();

    // Player Vehicle Rig
    this.playerContainer = new THREE.Group();
    scene.add(this.playerContainer);
    this.playerRig = null;
    createSculptedRacingCar({
      variant: 'gt3',
      tintHex: 0x0f766e,
      bodyAccent: 0xfacc15,
      rimColor: 0xf8fafc,
      isHero: true
    }).then((rig) => {
      if (!this.ctx3d || this.ended) return;
      this._attachRallyPodLights(rig, this.biome.nightPod);
      this.playerContainer.add(rig);
      this.playerRig = rig;
    });

    // AI Rivals / Boss
    this.rivals = [];
    for (let i = 0; i < spec.rivalCount; i++) {
      const liv = spec.isBoss && spec.bossDef
        ? spec.bossDef
        : RIVAL_LIVERIES[i % RIVAL_LIVERIES.length];
      const container = new THREE.Group();
      scene.add(container);
      const rivalObj = {
        container,
        rig: null,
        name: spec.isBoss && spec.bossDef ? spec.bossDef.name : `RIVAL ${i + 1}`,
        dist: 14 + i * 18,
        lat: (i % 2 === 0 ? -2.6 : 2.6),
        targetLat: (i % 2 === 0 ? -2.4 : 2.4),
        speed: 44 + spec.level * 0.85 + i * 1.8,
        basePace: 48 + spec.level * 0.92 + (spec.isBoss ? 5.5 : i * 1.4),
        wheelSpin: 0,
        finished: false,
        nearMissed: false
      };
      createSculptedRacingCar({
        variant: 'gt3',
        tintHex: liv.tint,
        bodyAccent: liv.accent,
        rimColor: 0xe2e8f0,
        isHero: false
      }).then((rig) => {
        if (!this.ctx3d || this.ended) return;
        container.add(rig);
        rivalObj.rig = rig;
      });
      this.rivals.push(rivalObj);
    }

    // Audio & Motorsport HUD
    this.racingAudio = new RacingAudioEngine(this.sound, { vehicleClass: 'hypercar' });
    this.audioStarted = false;

    this.racingHud = new RacingHud(this.canvas, {
      onCameraSwitch: () => {
        this.camModeIdx = (this.camModeIdx + 1) % CAM_MODES.length;
      },
      onToggleMute: () => this.racingAudio?.toggleMute?.() ?? false,
      showMinimap: true
    });
    this.racingHud.setMinimapSpline(this.spline.getMinimapPoints(54));
    this._mountRepairButton();

    const s0 = this.spline.sampleAt(this.dist, this._sPlayer);
    this._camPos.copy(s0.pos).addScaledVector(s0.tangent, -10).add(new THREE.Vector3(0, 4.5, 0));
    camera.position.copy(this._camPos);
    camera.lookAt(s0.pos.clone().addScaledVector(s0.tangent, 18));
  }

  _attachRallyPodLights(rig, enableBeams) {
    const podMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.4, metalness: 0.6 });
    const lensMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.12, 0.16), podMat);
    bar.position.set(0, 0.72, 1.55);
    rig.add(bar);
    for (const ox of [-0.3, -0.1, 0.1, 0.3]) {
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 8), lensMat);
      lamp.rotation.x = Math.PI / 2;
      lamp.position.set(ox, 0.72, 1.64);
      rig.add(lamp);
    }
    if (enableBeams) {
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.12,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const beamGeo = new THREE.ConeGeometry(3.2, 22, 12, 1, true);
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.rotation.x = -Math.PI / 2;
      beam.position.set(0, 0.65, 12.5);
      rig.add(beam);
    }
  }

  _mountRepairButton() {
    if (!this.racingHud?.el) return;
    const btnWrap = this.racingHud.el.querySelector('.rh-cam-btn')?.parentElement;
    if (!btnWrap) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'rh-repair-btn';
    btn.textContent = `REPAIR [E] (${this.repairsLeft})`;
    btn.style.cssText = 'min-height:40px;min-width:74px;background:rgba(20,83,45,0.92);color:#4ade80;border:1.5px solid #22c55e;border-radius:8px;padding:6px 9px;font-size:10px;font-weight:800;cursor:pointer;touch-action:manipulation;';
    const onRepair = (e) => {
      e.preventDefault();
      this._triggerFieldRepair();
    };
    btn.addEventListener('click', onRepair);
    btnWrap.appendChild(btn);
    this._repairBtn = btn;
  }

  _buildTerrainAndRoad(scene) {
    const N = this.spline.segments;
    const hw = this.roadHalf;

    // 1. Segmented Multi-Surface Road Ribbon (vertex colors for Gravel / Mud / Tarmac / Bridge / Snow)
    const roadPos = [];
    const roadNorm = [];
    const roadUV = [];
    const roadCol = [];
    const roadIdx = [];

    const bankPos = [];
    const bankNorm = [];
    const bankCol = [];
    const bankIdx = [];

    const cGravel = new THREE.Color(this.biome.roadColor);
    const cMud = new THREE.Color(0x4a3520);
    const cTarmac = new THREE.Color(0x27272a);
    const cBridge = new THREE.Color(0x6b4423);
    const cSnow = new THREE.Color(0x94a3b8);
    const cShoulder = new THREE.Color(this.biome.shoulderColor);
    const cCliff = new THREE.Color(this.biome.cliffColor);

    const tmpColor = new THREE.Color();

    for (let i = 0; i <= N; i++) {
      const s = this.spline.samples[i];
      const u = s.u;
      const bank = THREE.MathUtils.clamp(-s.curvature * 0.14, -0.14, 0.14);
      const rightTilted = s.right.clone();
      rightTilted.y += bank;
      rightTilted.normalize();
      const nrm = new THREE.Vector3().crossVectors(rightTilted, s.tangent).normalize();

      const pL = s.pos.clone().addScaledVector(rightTilted, -hw);
      const pR = s.pos.clone().addScaledVector(rightTilted, hw);
      roadPos.push(pL.x, pL.y, pL.z, pR.x, pR.y, pR.z);
      roadNorm.push(nrm.x, nrm.y, nrm.z, nrm.x, nrm.y, nrm.z);
      const vCoord = u * (this.trackLength / 7.5);
      roadUV.push(0, vCoord, 1, vCoord);

      const surf = this._getSurfaceTypeAtProgress(u);
      if (surf === 'BRIDGE') tmpColor.copy(cBridge);
      else if (surf === 'MUD') tmpColor.copy(cMud);
      else if (surf === 'TARMAC') tmpColor.copy(cTarmac);
      else if (surf === 'ICE') tmpColor.copy(cSnow);
      else tmpColor.copy(cGravel);
      roadCol.push(tmpColor.r, tmpColor.g, tmpColor.b, tmpColor.r, tmpColor.g, tmpColor.b);

      // Terrain shoulders & outer gorge/cliff slopes (skip outer terrain on bridge!)
      const onBridge = u >= this.bridgeStart && u <= this.bridgeEnd;
      const outOffset = onBridge ? hw + 0.5 : hw + 28;
      const outDrop = onBridge ? -18 : (s.curvature > 0.12 ? -4.5 : 3.2);
      const bL = s.pos.clone().addScaledVector(rightTilted, -outOffset);
      bL.y += onBridge ? -16 : outDrop;
      const bR = s.pos.clone().addScaledVector(rightTilted, outOffset);
      bR.y += onBridge ? -16 : (s.curvature < -0.12 ? -4.5 : 3.2);

      bankPos.push(bL.x, bL.y, bL.z, pL.x, pL.y - 0.05, pL.z, pR.x, pR.y - 0.05, pR.z, bR.x, bR.y, bR.z);
      bankNorm.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
      bankCol.push(
        cCliff.r, cCliff.g, cCliff.b,
        cShoulder.r, cShoulder.g, cShoulder.b,
        cShoulder.r, cShoulder.g, cShoulder.b,
        cCliff.r, cCliff.g, cCliff.b
      );

      if (i < N) {
        const rb = i * 2;
        roadIdx.push(rb, rb + 1, rb + 2, rb + 1, rb + 3, rb + 2);
        const bb = i * 4;
        bankIdx.push(bb, bb + 1, bb + 4, bb + 1, bb + 5, bb + 4);
        bankIdx.push(bb + 2, bb + 3, bb + 6, bb + 3, bb + 7, bb + 6);
      }
    }

    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPos, 3));
    roadGeo.setAttribute('normal', new THREE.Float32BufferAttribute(roadNorm, 3));
    roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUV, 2));
    roadGeo.setAttribute('color', new THREE.Float32BufferAttribute(roadCol, 3));
    roadGeo.setIndex(roadIdx);

    const roadTex = createRallyRoadTexture('#d4d4d8', '#facc15', '#94a3b8');
    const roadMesh = new THREE.Mesh(roadGeo, new THREE.MeshStandardMaterial({
      map: roadTex,
      vertexColors: true,
      roughness: this.biomeIdx === 1 ? 0.42 : 0.84,
      metalness: this.biomeIdx === 1 ? 0.18 : 0.05
    }));
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    const bankGeo = new THREE.BufferGeometry();
    bankGeo.setAttribute('position', new THREE.Float32BufferAttribute(bankPos, 3));
    bankGeo.setAttribute('normal', new THREE.Float32BufferAttribute(bankNorm, 3));
    bankGeo.setAttribute('color', new THREE.Float32BufferAttribute(bankCol, 3));
    bankGeo.setIndex(bankIdx);
    const stoneTex = createSurfaceTexture('stone', 12, 80);
    const bankMesh = new THREE.Mesh(bankGeo, new THREE.MeshStandardMaterial({
      map: stoneTex,
      vertexColors: true,
      roughness: 0.94
    }));
    scene.add(bankMesh);

    // 2. Timber Suspension Bridge Guardrails & Towers
    const railMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
    const cableMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 });

    const bSteps = 22;
    for (let i = 0; i <= bSteps; i++) {
      const u = this.bridgeStart + (i / bSteps) * (this.bridgeEnd - this.bridgeStart);
      const s = this.spline.sampleAt(u * this.trackLength);
      if (i % 3 === 0) {
        for (const side of [-1, 1]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.5, 0.35), railMat);
          post.position.copy(s.pos).addScaledVector(s.right, side * (hw + 0.25));
          post.position.y += 0.75;
          scene.add(post);
        }
      }
      if (i === 0 || i === bSteps) {
        for (const side of [-1, 1]) {
          const tower = new THREE.Mesh(new THREE.BoxGeometry(0.8, 9.5, 0.8), railMat);
          tower.position.copy(s.pos).addScaledVector(s.right, side * (hw + 0.5));
          tower.position.y += 4.2;
          scene.add(tower);
        }
      }
      if (i < bSteps) {
        const sNext = this.spline.sampleAt((this.bridgeStart + ((i + 1) / bSteps) * (this.bridgeEnd - this.bridgeStart)) * this.trackLength);
        const segLen = s.pos.distanceTo(sNext.pos);
        for (const side of [-1, 1]) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, segLen + 0.2), cableMat);
          rail.position.lerpVectors(s.pos, sNext.pos, 0.5).addScaledVector(s.right, side * (hw + 0.25));
          rail.position.y += 1.2;
          rail.lookAt(sNext.pos.clone().addScaledVector(sNext.right, side * (hw + 0.25)).add(new THREE.Vector3(0, 1.2, 0)));
          scene.add(rail);
        }
      }
    }
  }

  _buildSceneryAndGantries(scene) {
    // Shared geometries/materials for 60 FPS cedar pines, cliff rocks & apex markers
    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.45, 2.8, 6);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3222, roughness: 0.95 });
    const foliageGeo1 = new THREE.ConeGeometry(2.1, 4.8, 6);
    const foliageGeo2 = new THREE.ConeGeometry(1.5, 3.8, 6);
    const foliageMat = new THREE.MeshStandardMaterial({
      color: this.biomeIdx === 3 ? 0x1e3a3a : 0x14532d,
      roughness: 0.9
    });
    const snowCapGeo = new THREE.ConeGeometry(1.1, 2.2, 6);
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.8 });

    const rockGeo = new THREE.DodecahedronGeometry(2.2, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: this.biome.cliffColor, roughness: 0.92 });
    const chevronMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const chevronGeo = new THREE.BoxGeometry(0.9, 1.4, 0.15);

    const step = 42;
    for (let d = 35; d < this.trackLength - 35; d += step) {
      const s = this.spline.sampleAt(d);
      const u = s.progress;
      if (u >= this.bridgeStart - 0.02 && u <= this.bridgeEnd + 0.02) continue;

      // Cedar pine clusters on both sides
      for (const side of [-1, 1]) {
        const treeOffset = this.roadHalf + 3.2 + ((d * 7) % 9);
        const treeGroup = new THREE.Group();
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = 1.4;
        const c1 = new THREE.Mesh(foliageGeo1, foliageMat);
        c1.position.y = 4.2;
        const c2 = new THREE.Mesh(foliageGeo2, foliageMat);
        c2.position.y = 6.5;
        treeGroup.add(trunk, c1, c2);
        if (this.biomeIdx >= 2) {
          const cap = new THREE.Mesh(snowCapGeo, snowMat);
          cap.position.y = 7.4;
          treeGroup.add(cap);
        }
        treeGroup.position.copy(s.pos).addScaledVector(s.right, side * treeOffset);
        const sc = 0.85 + ((d % 17) / 35);
        treeGroup.scale.setScalar(sc);
        scene.add(treeGroup);

        // Occasional cliff rock formation
        if (d % 84 === 35) {
          const rock = new THREE.Mesh(rockGeo, rockMat);
          rock.position.copy(s.pos).addScaledVector(s.right, -side * (this.roadHalf + 4.8));
          rock.position.y += 1.1;
          rock.scale.set(1.2, 1.6, 1.4);
          rock.rotation.set(d * 0.1, d * 0.2, 0);
          scene.add(rock);
        }
      }

      // Rally Apex Chevron markers on sharp turns
      if (Math.abs(s.curvature) > 0.22) {
        const outerSide = s.curvature > 0 ? -1 : 1;
        const sign = new THREE.Mesh(chevronGeo, chevronMat);
        sign.position.copy(s.pos).addScaledVector(s.right, outerSide * (this.roadHalf + 0.9));
        sign.position.y += 1.2;
        sign.lookAt(s.pos.clone().addScaledVector(s.tangent, -12));
        scene.add(sign);
      }
    }

    // Start & Finish Prayer-Flag Gantries
    this._buildGantry(scene, 6, 0x22c55e, 'START');
    this._buildGantry(scene, this.trackLength - 6, 0xfacc15, 'FINISH');
  }

  _buildGantry(scene, dist, accentHex, label) {
    const s = this.spline.sampleAt(dist);
    const gantry = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.4 });
    const bannerMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 0.45,
      roughness: 0.4
    });

    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.65, 7.5, 0.65), postMat);
      post.position.set(side * (this.roadHalf + 0.6), 3.75, 0);
      gantry.add(post);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(this.roadWidth + 2.2, 1.35, 0.6), bannerMat);
    beam.position.set(0, 7.1, 0);
    gantry.add(beam);

    // Checkered / Prayer flag pennants hanging from beam
    const flagColors = [0x38bdf8, 0xfacc15, 0xef4444, 0xf8fafc, 0x22c55e];
    for (let i = -5; i <= 5; i++) {
      const flag = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.5, 0.08),
        new THREE.MeshBasicMaterial({ color: label === 'FINISH' ? (i % 2 === 0 ? 0xffffff : 0x111827) : flagColors[Math.abs(i) % flagColors.length] })
      );
      flag.position.set(i * 1.2, 6.1, 0);
      gantry.add(flag);
    }

    gantry.position.copy(s.pos);
    gantry.lookAt(s.pos.clone().add(s.tangent));
    scene.add(gantry);
  }

  _buildHazards(scene) {
    this.hazards = [];
    const iceMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      roughness: 0.06,
      metalness: 0.35,
      transparent: true,
      opacity: 0.86
    });
    const mudMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.32 });
    const boulderGeo = new THREE.DodecahedronGeometry(1.05, 0);
    const boulderMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.9 });

    const spacing = Math.max(85, 165 - this.spec.level * 2.4);
    let idx = 0;
    for (let d = 140; d < this.trackLength - 130; d += spacing) {
      const s = this.spline.sampleAt(d);
      const u = s.progress;
      if (u >= this.bridgeStart - 0.01 && u <= this.bridgeEnd + 0.01) continue;

      idx++;
      const lat = (((idx * 73) % 11) / 5 - 1) * (this.roadHalf - 2.4);
      let type = 'ICE';
      if (this.biomeIdx === 1 && idx % 2 === 0) type = 'MUD';
      else if (idx % 3 === 0) type = 'BOULDER';
      else if (this.biomeIdx === 0 && idx % 2 === 1) type = 'BOULDER';

      let mesh = null;
      if (type === 'ICE') {
        mesh = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 16), iceMat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.copy(s.pos).addScaledVector(s.right, lat);
        mesh.position.y += 0.06;
        mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), s.tangent);
        mesh.rotateX(-Math.PI / 2);
      } else if (type === 'MUD') {
        mesh = new THREE.Mesh(new THREE.CircleGeometry(3.4, 12), mudMat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.copy(s.pos).addScaledVector(s.right, lat);
        mesh.position.y += 0.05;
      } else {
        mesh = new THREE.Mesh(boulderGeo, boulderMat);
        mesh.position.copy(s.pos).addScaledVector(s.right, lat);
        mesh.position.y += 0.85;
        mesh.rotation.set(idx, idx * 0.7, 0);
      }
      scene.add(mesh);
      this.hazards.push({ type, dist: d, lat, mesh, hit: false, nearMissed: false });
    }
  }

  _initSkidPool(scene) {
    this.skids = [];
    this.skidIdx = 0;
    const geo = new THREE.PlaneGeometry(0.42, 1.9);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x0f172a,
      transparent: true,
      opacity: 0.45,
      depthWrite: false
    });
    for (let i = 0; i < 90; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.visible = false;
      scene.add(m);
      this.skids.push(m);
    }
  }

  _spawnSkid(pos, tangent, right, latOffset) {
    const m = this.skids[this.skidIdx];
    this.skidIdx = (this.skidIdx + 1) % this.skids.length;
    m.visible = true;
    m.position.copy(pos).addScaledVector(right, latOffset);
    m.position.y += 0.04;
    m.lookAt(m.position.clone().add(tangent));
  }

  _getSurfaceTypeAtProgress(u) {
    if (u >= this.bridgeStart && u <= this.bridgeEnd) return 'BRIDGE';
    if (this.biomeIdx === 0) {
      if (u < 0.25) return 'TARMAC';
      if (u > 0.78) return 'ICE';
      return 'GRAVEL';
    }
    if (this.biomeIdx === 1) {
      if (u < 0.2) return 'TARMAC';
      if (u > 0.35 && u < 0.82) return 'MUD';
      return 'GRAVEL';
    }
    if (this.biomeIdx === 2) {
      if (u > 0.68) return 'ICE';
      if (u > 0.3 && u < 0.43) return 'MUD';
      return 'GRAVEL';
    }
    // Biome 3: Kailash Summit Blizzards
    if (u > 0.55) return 'ICE';
    return 'GRAVEL';
  }

  _getSurface() {
    const u = Math.max(0, Math.min(1, this.dist / this.trackLength));
    return SURFACES[this._getSurfaceTypeAtProgress(u)];
  }

  _triggerFieldRepair() {
    if (this.ended || this.paused) return;
    if (this.repairsLeft <= 0 || this.repairCooldown > 0 || this.suspension >= 98) return;
    this.repairsLeft--;
    this.repairCooldown = 1.5;
    this.suspension = 100;
    if (this._repairBtn) this._repairBtn.textContent = `REPAIR [E] (${this.repairsLeft})`;
    const p = this.playerContainer.position;
    this.fx3d?.spawn(p.x, p.y + 1.1, p.z, { count: 18, color: '#4ade80', speed: 10 });
    this.racingAudio?.playPickup();
    if (this.sound?.score) this.sound.score();
    this.bannerMsg = 'FIELD REPAIR COMPLETE (+100% SUSPENSION)';
    this.bannerTimer = 1.6;
  }

  _damageSuspension(amount, msg = '') {
    if (this.ended) return;
    this.suspension = Math.max(0, this.suspension - amount);
    this.shake = Math.min(0.65, this.shake + amount * 0.015);
    this.racingAudio?.playCrash();
    if (msg) {
      this.bannerMsg = msg;
      this.bannerTimer = 1.3;
    }
    if (this.suspension <= 0) {
      this.failGame();
    }
  }

  _updatePaceNotes() {
    const lookDist = Math.min(this.trackLength - 5, this.dist + 105);
    const sAhead = this.spline.sampleAt(lookDist, this._sAhead);
    let call = 'CLEAR STRAIGHT';
    let key = 'CLEAR';

    if (this.dist > this.trackLength - 140) {
      call = 'FINISH ARCH AHEAD — FLAT OUT!';
      key = 'FINISH';
    } else if (sAhead.progress >= this.bridgeStart - 0.03 && sAhead.progress <= this.bridgeStart + 0.02) {
      call = 'NARROW TIMBER BRIDGE AHEAD';
      key = 'BRIDGE';
    } else {
      // Check upcoming hazards within 95m
      for (const h of this.hazards) {
        const dh = h.dist - this.dist;
        if (dh > 18 && dh < 95) {
          call = h.type === 'ICE'
            ? 'CAUTION: BLACK ICE AHEAD'
            : (h.type === 'BOULDER' ? 'CAUTION: BOULDER SCREE' : 'DEEP MUD RUTS AHEAD');
          key = `HAZ_${h.type}`;
          break;
        }
      }
      if (key === 'CLEAR') {
        const c = sAhead.curvature;
        const absC = Math.abs(c);
        const dir = c > 0 ? 'LEFT' : 'RIGHT';
        if (absC > 0.42) {
          call = `${dir} 2 HAIRPIN — BRAKE!`;
          key = `${dir}_2`;
        } else if (absC > 0.26) {
          call = `${dir} 3 SHARP`;
          key = `${dir}_3`;
        } else if (absC > 0.14) {
          call = `${dir} 4 MEDIUM`;
          key = `${dir}_4`;
        } else if (sAhead.tangent.y < -0.09) {
          call = 'CREST JUMP AHEAD';
          key = 'CREST';
        }
      }
    }

    this.paceCall = call;
    if (key !== this._lastPaceKey && key !== 'CLEAR') {
      this._lastPaceKey = key;
      this.racingAudio?.playCheckpoint();
    } else if (key === 'CLEAR') {
      this._lastPaceKey = 'CLEAR';
    }
  }

  update(dt) {
    this.animTime += dt;
    if (this.repairCooldown > 0) this.repairCooldown = Math.max(0, this.repairCooldown - dt);
    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.bannerTimer === 0) this.bannerMsg = '';
    }
    this.shake = Math.max(0, this.shake - dt * 1.8);

    // Camera toggle & Field Repair hotkeys
    if (this.input.consumePress('KeyC')) {
      this.camModeIdx = (this.camModeIdx + 1) % CAM_MODES.length;
    }
    if (this.input.consumePress('KeyE')) {
      this._triggerFieldRepair();
    }

    // Countdown before race launch
    if (this.countdownTimer > 0) {
      this.countdownTimer = Math.max(0, this.countdownTimer - dt);
      const step = Math.ceil(this.countdownTimer * 1.67);
      if (step < this.lastBeepStep && step >= 1) {
        this.lastBeepStep = step;
        this.racingAudio?.playTone(440, 440, 0.1, 'triangle', 0.2);
      }
      if (this.countdownTimer === 0) {
        this.racingAudio?.playTone(880, 1040, 0.18, 'triangle', 0.25);
        this.bannerMsg = 'GO! FULL THROTTLE!';
        this.bannerTimer = 1.1;
      }
      this._positionEntities(0, 0, false, false);
      this._updateCamera(dt, false);
      return;
    }

    // Read desktop + RacingHud touch inputs
    const t = this.racingHud?.touch || {};
    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']) || !!t.up;
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']) || !!t.down;
    const steerLeft = this.input.anyDown(['KeyA', 'ArrowLeft']) || !!t.left;
    const steerRight = this.input.anyDown(['KeyD', 'ArrowRight']) || !!t.right;
    const handbrake = this.input.anyDown(['Space']) || !!t.drift;
    const wantNitro = this.input.anyDown(['ShiftLeft', 'ShiftRight']) || !!t.nitro;

    if (!this.audioStarted && (throttle || brake || steerLeft || steerRight)) {
      this.audioStarted = true;
      this.racingAudio?.start();
    }

    const surf = this._getSurface();
    const dmgPenalty = 0.60 + 0.40 * (this.suspension / 100);
    const boosting = wantNitro && this.nitro > 4 && this.speed > 15;
    if (boosting) {
      this.nitro = Math.max(0, this.nitro - 26 * dt);
    } else {
      this.nitro = Math.min(100, this.nitro + 3.5 * dt);
    }

    // Slipstream drafting check
    this.drafting = false;
    for (const r of this.rivals) {
      const dz = r.dist - this.dist;
      if (dz > 5 && dz < 26 && Math.abs(r.lat - this.lat) < 2.3) {
        this.drafting = true;
        this.nitro = Math.min(100, this.nitro + 10 * dt);
        break;
      }
    }

    const baseTop = (74 + Math.min(16, this.spec.level * 0.52)) * surf.speedMult * dmgPenalty;
    const maxSpd = baseTop * (boosting ? 1.24 : (this.drafting ? 1.09 : 1.0));
    const accel = (36 + this.spec.level * 0.35) * surf.grip * (boosting ? 1.45 : 1.0);
    const brakeDecel = 58 * Math.max(0.5, surf.grip);

    if (throttle) this.speed = Math.min(maxSpd, this.speed + accel * dt);
    else if (brake) this.speed = Math.max(0, this.speed - brakeDecel * dt);
    else this.speed = Math.max(0, this.speed - 13 * surf.drag * dt);

    // Off-road shoulder drag
    const offRoad = Math.abs(this.lat) > this.roadHalf - 0.35;
    if (offRoad) {
      this.speed = Math.max(0, this.speed - 22 * dt);
      if (this.speed > 25) {
        this.suspension = Math.max(0, this.suspension - 4.5 * dt);
        if (this.suspension <= 0) {
          this.failGame();
          return;
        }
      }
    }

    // Steering, Drift & Counter-Steer Yaw Physics
    const steerIn = (steerRight ? 1 : 0) - (steerLeft ? 1 : 0);
    const sNow = this.spline.sampleAt(this.dist, this._sPlayer);
    const drifting = (handbrake || surf === SURFACES.ICE) && this.speed > 18 && Math.abs(steerIn) > 0;

    // Centrifugal force on curves
    const curvePush = sNow.curvature * (this.speed * this.speed) * 0.0042;
    const steerAuthority = (14.5 + (handbrake ? 4.5 : 0)) * surf.grip * (0.45 + 0.55 * Math.min(1, this.speed / 35));
    const targetLatVel = steerIn * steerAuthority + curvePush;
    const response = drifting ? 4.2 : (8.5 * surf.grip);
    this.latVel += (targetLatVel - this.latVel) * Math.min(1, response * dt);

    // Counter-steer yaw & drift scoring
    const targetYaw = drifting
      ? steerIn * 0.42 + Math.sign(this.latVel) * 0.14
      : steerIn * 0.14;
    this.yawOffset += (targetYaw - this.yawOffset) * Math.min(1, 7.5 * dt);

    if (drifting) {
      this.driftScore += Math.abs(this.yawOffset) * this.speed * 0.42 * dt;
      this.driftMult = Math.min(4.0, 1 + this.driftScore / 180);
      this.nitro = Math.min(100, this.nitro + 12 * dt);
      if (Math.random() < 0.65) {
        this._spawnSkid(sNow.pos, sNow.tangent, sNow.right, this.lat - 0.72);
        this._spawnSkid(sNow.pos, sNow.tangent, sNow.right, this.lat + 0.72);
      }
    } else if (this.driftScore > 8) {
      this.totalDriftScore += Math.round(this.driftScore * this.driftMult);
      this.driftScore = 0;
      this.driftMult = 1;
    }

    this.lat += this.latVel * dt;
    const wallLimit = this.roadHalf + (sNow.progress >= this.bridgeStart && sNow.progress <= this.bridgeEnd ? -0.6 : 1.8);
    if (Math.abs(this.lat) > wallLimit) {
      this.lat = Math.sign(this.lat) * wallLimit;
      if (Math.abs(this.latVel) > 6) {
        this._damageSuspension(7, 'GUARDRAIL IMPACT!');
        this.speed *= 0.82;
      }
      this.latVel *= -0.35;
    }

    this.dist += this.speed * dt;
    this.wheelSpin += (this.speed * dt) / 0.34;

    // Update hazards & near-misses
    for (const h of this.hazards) {
      const dh = this.dist - h.dist;
      if (h.type === 'BOULDER') {
        if (!h.hit && Math.abs(dh) < 2.4 && Math.abs(this.lat - h.lat) < 1.95) {
          h.hit = true;
          this.speed *= 0.56;
          this._damageSuspension(18, 'BOULDER COLLISION!');
          const p = this.playerContainer.position;
          this.fx3d?.spawn(p.x, p.y + 0.8, p.z, { count: 16, color: '#f97316', speed: 12 });
        } else if (!h.hit && !h.nearMissed && dh > 2.5 && dh < 6 && Math.abs(this.lat - h.lat) < 3.4 && this.speed > 32) {
          h.nearMissed = true;
          this.nearMisses++;
          this.nitro = Math.min(100, this.nitro + 14);
          this.racingAudio?.playPickup();
        }
      } else if (h.type === 'ICE') {
        if (Math.abs(dh) < 7.5 && Math.abs(this.lat - h.lat) < 2.9) {
          this.latVel += Math.sin(this.animTime * 9) * 14 * dt;
          if (Math.random() < 0.25) {
            this.suspension = Math.max(0, this.suspension - 8 * dt);
            if (this.suspension <= 0) { this.failGame(); return; }
          }
        }
      } else if (h.type === 'MUD') {
        if (Math.abs(dh) < 3.2 && Math.abs(this.lat - h.lat) < 3.1) {
          this.speed = Math.max(12, this.speed - 28 * dt);
        }
      }
    }

    // Update AI Rivals
    for (const r of this.rivals) {
      if (r.finished) continue;
      const sr = this.spline.sampleAt(r.dist, this._sRival);
      const cornerSlow = Math.max(0.68, 1 - Math.abs(sr.curvature) * 0.72);
      const gap = this.dist - r.dist;
      const rubber = this.spec.isBoss
        ? THREE.MathUtils.clamp(gap * 0.16, -6, 11)
        : THREE.MathUtils.clamp(gap * 0.1, -4, 7);
      const targetSpd = r.basePace * cornerSlow + rubber;
      r.speed += (targetSpd - r.speed) * Math.min(1, 2.5 * dt);
      r.dist += r.speed * dt;
      r.wheelSpin += (r.speed * dt) / 0.34;
      r.lat += (r.targetLat - r.lat) * Math.min(1, 1.5 * dt);

      if (!r.nearMissed && Math.abs(this.dist - r.dist) < 4 && Math.abs(this.lat - r.lat) < 3.2 && this.speed > r.speed + 8) {
        r.nearMissed = true;
        this.nearMisses++;
        this.nitro = Math.min(100, this.nitro + 15);
      }

      if (r.dist >= this.trackLength) {
        r.finished = true;
        if (this.spec.isBoss) {
          this.failGame();
          return;
        }
      }
    }

    // Pace notes, particles & audio
    this._updatePaceNotes();
    this._positionEntities(steerIn, drifting, brake, boosting);
    this._updateCamera(dt, boosting);

    if (this.weatherSys) {
      this.weatherSys.points.position.copy(this.playerContainer.position);
      this.weatherSys.update(dt, this.animTime);
    }

    if (this.speed > 20 && Math.random() < 0.45) {
      const p = this.playerContainer.position;
      this.fx3d?.spawn(p.x, p.y + 0.25, p.z, {
        count: drifting ? 3 : 2,
        color: surf.particle,
        speed: 4.5,
        gravity: 5
      });
    }

    const speedRatio = Math.min(1, this.speed / 95);
    const gearNum = Math.min(6, Math.max(1, Math.floor(speedRatio * 6) + 1));
    this.gear = this.speed < 2 ? 'N' : String(gearNum);
    this.rpmRatio = Math.min(1, 0.18 + ((speedRatio * 6) % 1) * 0.72 + (boosting ? 0.15 : 0));
    this.racingAudio?.update({
      speedRatio,
      rpmRatio: this.rpmRatio,
      braking: brake,
      drifting,
      boosting,
      rain: this.biome.weatherType === 'rain'
    });

    this.timeLeft -= dt;
    const scoreVal = this.dist * 0.55 + this.totalDriftScore + this.nearMisses * 120 + this.suspension * 5;
    this.reportScore(scoreVal);

    // Win / Fail checks
    if (this.dist >= this.trackLength) {
      const finalDrift = this.totalDriftScore + Math.round(this.driftScore * this.driftMult);
      if (this.spec.mode === 'DRIFT TRIAL' && finalDrift < this.spec.targetDrift) {
        this.failGame();
        return;
      }
      if (this.spec.mode === 'NEAR-MISS RUSH' && this.nearMisses < this.spec.targetNearMiss) {
        this.failGame();
        return;
      }
      const rank = this._getPlayerRank();
      if (this.spec.isBoss && rank > 1) {
        this.failGame();
        return;
      }
      this.racingAudio?.playVictory();
      let stars = 1;
      if (this.suspension >= 65 && (this.timeLeft >= this.spec.timeLimit * 0.18 || rank === 1)) stars = 3;
      else if (this.suspension >= 30 || rank <= 2) stars = 2;
      this.finishStage(stars);
    } else if (this.timeLeft <= 0) {
      this.failGame();
    }
  }

  _positionEntities(steerIn, drifting, brake, boosting) {
    const s = this.spline.sampleAt(this.dist, this._sPlayer);
    this.playerContainer.position.copy(s.pos).addScaledVector(s.right, this.lat);
    const lookTarget = this.playerContainer.position.clone().add(s.tangent);
    this.playerContainer.lookAt(lookTarget);
    this.playerContainer.rotateY(-this.yawOffset);

    if (this.playerRig) {
      animateVehicleRig(this.playerRig, {
        wheelSpin: this.wheelSpin,
        steer: -steerIn,
        braking: brake,
        boosting,
        roll: -steerIn * 0.06 - (drifting ? Math.sign(this.yawOffset) * 0.05 : 0),
        pitch: brake ? 0.03 : (boosting ? -0.025 : 0),
        bounceY: this.speed > 12 ? Math.sin(this.dist * 0.35) * 0.03 : 0,
        showCockpit: CAM_MODES[this.camModeIdx] === 'COCKPIT',
        speedKmh: this.speed * 2.55,
        gear: this.gear,
        rpmRatio: this.rpmRatio,
        nitro: this.nitro
      });
    }

    for (const r of this.rivals) {
      const sr = this.spline.sampleAt(r.dist, this._sRival);
      r.container.position.copy(sr.pos).addScaledVector(sr.right, r.lat);
      r.container.lookAt(r.container.position.clone().add(sr.tangent));
      if (r.rig) {
        animateVehicleRig(r.rig, {
          wheelSpin: r.wheelSpin,
          steer: -sr.curvature * 0.4,
          speedKmh: r.speed * 2.55
        });
      }
    }
  }

  _updateCamera(dt, boosting) {
    const cam = this.ctx3d.camera;
    const mode = CAM_MODES[this.camModeIdx];
    const s = this.spline.sampleAt(this.dist, this._sPlayer);
    const pPos = this.playerContainer.position;

    if (mode === 'COCKPIT') {
      this._desPos.copy(pPos).addScaledVector(s.tangent, 0.35).add(new THREE.Vector3(0, 1.18, 0));
      this._desLook.copy(pPos).addScaledVector(s.tangent, 22).add(new THREE.Vector3(0, 0.9, 0));
      this._camPos.copy(this._desPos);
      this._camLook.copy(this._desLook);
    } else if (mode === 'BUMPER') {
      this._desPos.copy(pPos).addScaledVector(s.tangent, 1.85).add(new THREE.Vector3(0, 0.85, 0));
      this._desLook.copy(pPos).addScaledVector(s.tangent, 26).add(new THREE.Vector3(0, 0.75, 0));
      this._camPos.lerp(this._desPos, Math.min(1, 16 * dt));
      this._camLook.lerp(this._desLook, Math.min(1, 16 * dt));
    } else {
      this._desPos.copy(pPos).addScaledVector(s.tangent, -8.8).add(new THREE.Vector3(0, 4.1, 0));
      this._desLook.copy(pPos).addScaledVector(s.tangent, 18).add(new THREE.Vector3(0, 1.2, 0));
      this._camPos.lerp(this._desPos, Math.min(1, 9.5 * dt));
      this._camLook.lerp(this._desLook, Math.min(1, 11 * dt));
    }

    if (this.shake > 0.01) {
      this._camPos.x += (Math.random() - 0.5) * this.shake;
      this._camPos.y += (Math.random() - 0.5) * this.shake * 0.7;
    }

    const targetFov = boosting ? 76 : (mode === 'BUMPER' ? 72 : 64);
    if (Math.abs(cam.fov - targetFov) > 0.2) {
      cam.fov += (targetFov - cam.fov) * Math.min(1, 6 * dt);
      cam.updateProjectionMatrix();
    }

    cam.position.copy(this._camPos);
    cam.lookAt(this._camLook);
  }

  _getPlayerRank() {
    let rank = 1;
    for (const r of this.rivals) {
      if (r.dist > this.dist) rank++;
    }
    return rank;
  }

  renderHud() {
    if (!this.racingHud) return;
    const surf = this._getSurface();
    const rank = this._getPlayerRank();
    const totalRacers = this.rivals.length + 1;
    const ord = rank === 1 ? '1st' : (rank === 2 ? '2nd' : (rank === 3 ? '3rd' : `${rank}th`));
    const progress = Math.min(1, this.dist / this.trackLength);
    const finalDrift = this.totalDriftScore + Math.round(this.driftScore * this.driftMult);

    let objText = `${Math.round(progress * 100)}% • ${this.paceCall}`;
    if (this.spec.mode === 'DRIFT TRIAL') {
      objText = `DRIFT: ${finalDrift} / ${this.spec.targetDrift} • ${this.paceCall}`;
    } else if (this.spec.mode === 'NEAR-MISS RUSH') {
      objText = `NEAR MISS: ${this.nearMisses} / ${this.spec.targetNearMiss} • ${this.paceCall}`;
    } else if (this.spec.isBoss && this.spec.bossDef) {
      objText = `VS ${this.spec.bossDef.name.toUpperCase()} • ${this.paceCall}`;
    }

    const rivalXZs = this.rivals.map((r) => ({ x: r.container.position.x, z: r.container.position.z }));
    const cdVal = this.countdownTimer > 0 ? String(Math.max(1, Math.ceil(this.countdownTimer * 1.67))) : '';
    const banner = this.paused
      ? 'PAUSED — PRESS P TO RESUME'
      : (this.bannerMsg || (this.paceCall !== 'CLEAR STRAIGHT' ? `ELENA: ${this.paceCall}` : ''));

    this.racingHud.update({
      zone: `${this.biome.name.toUpperCase()} • ${surf.name}`,
      stageLabel: `STAGE ${this.spec.level} / 30 • ${this.spec.mode}`,
      posText: `${ord} / ${totalRacers}`,
      gapText: this.drafting ? 'SLIPSTREAM' : (rank === 1 ? 'P1 LEAD' : 'CHASE'),
      timeLeft: this.timeLeft,
      metaText: `${this.biome.weather} • REPAIRS: ${this.repairsLeft} [E]`,
      progress,
      objectiveText: objText,
      speedKmh: this.speed * 2.55,
      rpmRatio: this.rpmRatio,
      gear: this.gear,
      nitro: this.nitro,
      tokens: this.nearMisses,
      camName: CAM_MODES[this.camModeIdx],
      hp: this.suspension,
      driftScore: this.driftScore,
      driftMult: this.driftMult,
      countdownText: cdVal,
      banner,
      playerXZ: { x: this.playerContainer.position.x, z: this.playerContainer.position.z },
      rivalXZs
    });
  }

  teardownScene() {
    if (this.racingAudio) {
      this.racingAudio.stop();
      this.racingAudio = null;
    }
    if (this.racingHud) {
      this.racingHud.destroy();
      this.racingHud = null;
    }
    this._repairBtn = null;
    super.teardownScene();
  }
}

export default WildlandsRallyBeyondLimits;
