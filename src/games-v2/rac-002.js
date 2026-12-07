import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import {
  createRoadTexture,
  createSurfaceTexture,
  createWeatherSystem
} from '../shared/v2/three-kit.js';
import {
  createSculptedRacingCar,
  createGltfVehicle,
  animateVehicleRig,
  loadCachedGLTF
} from '../shared/v2/racing-assets.js';
import { SplineTrack } from '../shared/v2/racing-spline.js';
import { RacingHud } from '../shared/v2/racing-hud.js';
import { RacingAudioEngine } from '../shared/v2/racing-audio.js';

const BIOMES = [
  {
    id: 'dubai',
    name: 'DUBAI GLASS-TOWER EXPRESSWAY',
    weather: 'GOLDEN HAZE',
    bg: 0xc26d1f,
    skyColor: 0xfde68a,
    fogColor: 0xea9a48,
    groundColor: 0x92400e,
    sunColor: 0xfffbeb,
    sunIntensity: 2.35,
    fogDensity: 0.0022,
    tarmacRatio: 0.62,
    stormChance: 0.25
  },
  {
    id: 'oasis',
    name: 'OASIS RESORT CORRIDOR',
    weather: 'DESERT SUNSET',
    bg: 0x9a3412,
    skyColor: 0xfdba74,
    fogColor: 0xd97706,
    groundColor: 0x78350f,
    sunColor: 0xfef08a,
    sunIntensity: 2.2,
    fogDensity: 0.0025,
    tarmacRatio: 0.52,
    stormChance: 0.45
  },
  {
    id: 'badlands',
    name: 'RED DUNE BADLANDS',
    weather: 'HEAT-STORM FRONT',
    bg: 0x7c2d12,
    skyColor: 0xfca5a5,
    fogColor: 0xc2410c,
    groundColor: 0x451a03,
    sunColor: 0xffedd5,
    sunIntensity: 2.05,
    fogDensity: 0.0031,
    tarmacRatio: 0.38,
    stormChance: 0.72
  }
];

const BOSS_ROSTER = {
  5:  { name: 'MIRAGE SOVEREIGN',  variant: 'prototype', tint: 0xe11d48, accent: 0xfacc15, rim: 0xfef3c7 },
  10: { name: 'OASIS PHANTOM',     variant: 'coupe',     tint: 0x0284c7, accent: 0x38bdf8, rim: 0xe0f2fe },
  15: { name: 'DUNE VIPER',        variant: 'muscle',    tint: 0xd97706, accent: 0xfde047, rim: 0x1e293b },
  20: { name: 'SOLARIS APEX',      variant: 'prototype', tint: 0x7c3aed, accent: 0xf472b6, rim: 0xfef08a },
  25: { name: 'SANDSTORM WARDEN',  variant: 'muscle',    tint: 0x0f766e, accent: 0xfacc15, rim: 0xe2e8f0 },
  30: { name: 'CROWN EMPEROR',     variant: 'prototype', tint: 0x18181b, accent: 0xf59e0b, rim: 0xfde047 }
};

const RIVAL_DEFS = [
  { name: 'Falcon-GT', variant: 'coupe',     tint: 0x0284c7, accent: 0x38bdf8, rim: 0xe2e8f0 },
  { name: 'Scorpio-X', variant: 'prototype', tint: 0xe11d48, accent: 0xfda4af, rim: 0xfef3c7 },
  { name: 'Mirage-R',  variant: 'muscle',    tint: 0x10b981, accent: 0x6ee7b7, rim: 0xe2e8f0 },
  { name: 'Sirocco-7', variant: 'coupe',     tint: 0x8b5cf6, accent: 0x38bdf8, rim: 0xf1f5f9 },
  { name: 'Khamseen',  variant: 'prototype', tint: 0xeab308, accent: 0xffffff, rim: 0x334155 }
];

const TRAFFIC_MODELS = [
  'cars/suv-luxury.glb',
  'cars/sedan-sports.glb',
  'cars/taxi.glb',
  'cars/truck.glb',
  'cars/hatchback-sports.glb'
];

const CAM_MODES = ['CHASE', 'FAR CHASE', 'BUMPER', 'COCKPIT'];

function buildStageSpec(level, profile = null) {
  const lvl = Math.max(1, Math.min(30, Math.floor(level || 1)));
  const actIdx = Math.floor((lvl - 1) / 5);
  const biome = BIOMES[actIdx % BIOMES.length];
  const isBoss = lvl % 5 === 0;
  const modes = ['SPRINT', 'DRIFT', 'NEARMISS', 'TIME', 'SURVIVAL'];
  const mode = isBoss ? 'BOSS' : modes[(lvl - 1) % modes.length];

  const trackLength = 2400 + lvl * 185;
  const tarmacRatio = Math.max(0.32, Math.min(0.68, biome.tarmacRatio - (lvl - 1) * 0.004));
  const rivals = isBoss ? 1 : Math.min(5, 3 + Math.floor(lvl / 10));
  const traffic = Math.min(24, 8 + Math.floor(lvl * 0.55));
  const speedMul = profile?.speedMultiplier || 1;

  const spec = {
    level: lvl,
    actIdx,
    biome,
    mode,
    isBoss,
    bossDef: isBoss ? BOSS_ROSTER[lvl] : null,
    trackLength,
    tarmacRatio,
    rivals,
    traffic,
    speedMul,
    driftTarget: mode === 'DRIFT' ? (900 + lvl * 65) : 0,
    nearMissTarget: mode === 'NEARMISS' ? (4 + Math.floor(lvl / 4)) : 0,
    minHull: mode === 'SURVIVAL' ? Math.min(72, 50 + Math.floor(lvl * 0.7)) : 0,
    stormIntensity: Math.min(1.0, biome.stormChance + lvl * 0.012),
    checkpointCount: Math.min(14, 10 + Math.floor(lvl / 8)),
    timeLimit: Math.round((trackLength / 52) + (mode === 'TIME' ? 18 : 28))
  };

  if (mode === 'SPRINT') spec.title = `${biome.name.split(' ')[0]} SPRINT`;
  else if (mode === 'DRIFT') spec.title = `DRIFT TRIAL (${spec.driftTarget})`;
  else if (mode === 'NEARMISS') spec.title = `NEAR-MISS RUSH (${spec.nearMissTarget})`;
  else if (mode === 'TIME') spec.title = 'CANYON TIME ATTACK';
  else if (mode === 'SURVIVAL') spec.title = `HEAT-STORM SURVIVAL (${spec.minHull}%+ HULL)`;
  else spec.title = `BOSS DUEL: ${spec.bossDef.name}`;

  return spec;
}

function createDesertSplinePoints(level, totalLength, tarmacRatio) {
  const numPts = 36;
  const pts = [];
  const seed = level * 1.43;
  const stepZ = totalLength / (numPts - 1);
  const curveAmp = Math.min(76, 32 + level * 1.5);

  for (let i = 0; i < numPts; i++) {
    const t = i / (numPts - 1);
    const env = Math.sin(t * Math.PI);
    const x = env * (
      Math.sin(t * Math.PI * (2.2 + (level % 3) * 0.45) + seed * 0.5) * curveAmp +
      Math.cos(t * Math.PI * 4.4 + seed) * (10 + level * 0.4)
    );
    // Undulating dunes in the sand section, smooth elevated overpass in tarmac section
    let y = 0;
    if (t < tarmacRatio) {
      const flyover = Math.exp(-Math.pow((t - tarmacRatio * 0.48) / 0.11, 2)) * 8.5;
      y = flyover;
    } else {
      const sandT = (t - tarmacRatio) / Math.max(0.1, 1 - tarmacRatio);
      const duneWaves = Math.sin(sandT * Math.PI * 5.0 + seed) * 3.8 + Math.sin(sandT * Math.PI * 10.0) * 1.4;
      y = Math.max(0, 2.2 + duneWaves * Math.sin(sandT * Math.PI));
    }
    pts.push(new THREE.Vector3(x, y, -i * stepZ));
  }
  return pts;
}

function createDuneBuggyRig(bodyHex = 0xef4444, accentHex = 0xfde047) {
  const root = new THREE.Group();
  const chassisPivot = new THREE.Group();
  root.add(chassisPivot);

  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.35 });
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: bodyHex, metalness: 0.55, roughness: 0.25, clearcoat: 0.85, clearcoatRoughness: 0.1
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex, emissive: accentHex, emissiveIntensity: 0.45, roughness: 0.3
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.92, metalness: 0.05 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef3c7, emissiveIntensity: 2.6 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0x450a0a, emissive: 0xef4444, emissiveIntensity: 1.8 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });

  // Lower skid plate & tub
  const tub = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.46, 3.65), bodyMat);
  tub.position.set(0, 0.76, 0);
  tub.castShadow = true;
  chassisPivot.add(tub);

  // Hood & nose cone
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.32, 1.25), bodyMat);
  hood.position.set(0, 0.92, 1.35);
  hood.rotation.x = 0.16;
  chassisPivot.add(hood);

  // Tubular Roll Cage
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.1, 1.55), frameMat);
  roof.position.set(0, 1.66, -0.15);
  chassisPivot.add(roof);

  const pillarGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.82, 8);
  for (const [px, pz, rx] of [[-0.6, 0.55, 0.35], [0.6, 0.55, 0.35], [-0.6, -0.88, -0.25], [0.6, -0.88, -0.25]]) {
    const p = new THREE.Mesh(pillarGeo, frameMat);
    p.position.set(px, 1.3, pz);
    p.rotation.x = rx;
    chassisPivot.add(p);
  }

  // Roof LED Light Bar
  const lightBar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.12, 0.16), headMat);
  lightBar.position.set(0, 1.75, 0.55);
  chassisPivot.add(lightBar);

  // Rear Desert Wing & Twin Spare/Exhaust
  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.08, 0.42), accentMat);
  wing.position.set(0, 1.46, -1.78);
  wing.rotation.x = 0.12;
  chassisPivot.add(wing);

  // Tail lights
  const brakeMeshes = [];
  for (const bx of [-0.55, 0.55]) {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), tailMat.clone());
    tl.position.set(bx, 0.92, -1.85);
    chassisPivot.add(tl);
    brakeMeshes.push(tl.material);
  }

  // Nitrous Flames
  const nitroFlames = [];
  const flameGeo = new THREE.ConeGeometry(0.14, 0.85, 8);
  flameGeo.rotateX(-Math.PI / 2);
  for (const fx of [-0.32, 0.32]) {
    const fl = new THREE.Mesh(flameGeo, flameMat);
    fl.position.set(fx, 0.78, -2.25);
    fl.visible = false;
    chassisPivot.add(fl);
    nitroFlames.push(fl);
  }

  // Long-travel suspension arms + oversized knobby off-road wheels
  const wheels = [];
  const frontSteerPivots = [];
  const wheelGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.36, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.38, 10);
  rimGeo.rotateZ(Math.PI / 2);
  const armGeo = new THREE.BoxGeometry(0.55, 0.09, 0.12);

  for (const [wx, wz, isFront] of [[-1.08, 1.38, true], [1.08, 1.38, true], [-1.12, -1.36, false], [1.12, -1.36, false]]) {
    const arm = new THREE.Mesh(armGeo, accentMat);
    arm.position.set(wx * 0.65, 0.58, wz);
    arm.rotation.z = wx > 0 ? -0.22 : 0.22;
    chassisPivot.add(arm);

    const steerPivot = new THREE.Group();
    steerPivot.position.set(wx, 0.48, wz);
    root.add(steerPivot);
    if (isFront) frontSteerPivots.push(steerPivot);

    const wGroup = new THREE.Group();
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, rimMat);
    wGroup.add(tire, rim);
    steerPivot.add(wGroup);
    wheels.push(wGroup);
  }

  root.userData.rig = {
    chassisPivot,
    wheels,
    frontSteerPivots,
    brakeMeshes,
    nitroFlames,
    cockpitRig: null,
    exteriorHideInCockpit: []
  };
  return root;
}

class SkidmarkPool {
  constructor(scene, maxCount = 160) {
    this.idx = 0;
    this.maxCount = maxCount;
    const geo = new THREE.PlaneGeometry(0.32, 1.35);
    geo.rotateX(-Math.PI / 2);
    this.mat = new THREE.MeshBasicMaterial({ color: 0x0b0f17, transparent: true, opacity: 0.45, depthWrite: false });
    this.mesh = new THREE.InstancedMesh(geo, this.mat, maxCount);
    this.mesh.frustumCulled = false;
    this.dummy = new THREE.Object3D();
    for (let i = 0; i < maxCount; i++) {
      this.dummy.scale.set(0, 0, 0);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    scene.add(this.mesh);
  }

  spawn(pos, tangent, right, isSand = false) {
    this.mat.color.setHex(isSand ? 0x78350f : 0x0b0f17);
    for (const off of [-0.72, 0.72]) {
      this.dummy.position.copy(pos).addScaledVector(right, off);
      this.dummy.position.y += 0.04;
      this.dummy.lookAt(this.dummy.position.clone().add(tangent));
      this.dummy.scale.set(1, 1, 1);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(this.idx, this.dummy.matrix);
      this.idx = (this.idx + 1) % this.maxCount;
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

export class DesertCrownHyperdrive extends BaseThreeGame {
  getControls() {
    return 'WASD / Arrows: Drive • Space: Drift • Shift: Slipstream Boost • E: Switch Hypercar/Buggy • C: Camera • P: Pause • R: Restart';
  }

  getSceneOptions() {
    const spec = buildStageSpec(this.level, this.profile);
    const b = spec.biome;
    return {
      bg: b.bg,
      fogColor: b.fogColor,
      fogDensity: b.fogDensity,
      skyColor: b.skyColor,
      groundColor: b.groundColor,
      sunColor: b.sunColor,
      sunIntensity: b.sunIntensity,
      rimColor: 0x38bdf8,
      rimIntensity: 0.7,
      far: 290,
      bloom: false
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.stageSpec = buildStageSpec(this.level, this.profile);
    const spec = this.stageSpec;
    this.trackLength = spec.trackLength;
    this.tarmacLimit = this.trackLength * spec.tarmacRatio;
    this.roadWidth = 20;

    // Reusable scratch vectors/samples to avoid per-frame GC
    this._sTmp1 = { pos: new THREE.Vector3(), tangent: new THREE.Vector3(), right: new THREE.Vector3(), curvature: 0, progress: 0 };
    this._sTmp2 = { pos: new THREE.Vector3(), tangent: new THREE.Vector3(), right: new THREE.Vector3(), curvature: 0, progress: 0 };
    this._v1 = new THREE.Vector3();
    this._v2 = new THREE.Vector3();
    this._v3 = new THREE.Vector3();

    // 1. Curved 3D Spline Track
    const pts = createDesertSplinePoints(this.level, this.trackLength, spec.tarmacRatio);
    this.spline = new SplineTrack(pts, { roadWidth: this.roadWidth, segments: 300 });
    this.trackLength = this.spline.totalLength;
    this.tarmacLimit = this.trackLength * spec.tarmacRatio;

    this._buildDesertTrackAndScenery(scene, spec);

    // 2. Player Dual-Vehicle Setup (Hypercar + Dune Buggy)
    this.playerContainer = new THREE.Group();
    scene.add(this.playerContainer);
    this.mode = 'HYPERCAR';
    this.switchCooldown = 0;
    this.lastSurface = 'TARMAC';

    // Immediate placeholder/buggy rig so frame 0 is never empty
    this.buggyMesh = createDuneBuggyRig(0xef4444, 0xfde047);
    this.buggyMesh.visible = false;
    this.playerContainer.add(this.buggyMesh);

    this.hyperMesh = createDuneBuggyRig(0xf8fafc, 0xf59e0b); // temporary until async sculpted car resolves
    this.playerContainer.add(this.hyperMesh);

    createSculptedRacingCar({
      variant: 'prototype',
      tintHex: 0xf8fafc,
      bodyAccent: 0xf59e0b,
      rimColor: 0xfacc15,
      isHero: true
    }).then((mesh) => {
      if (!this.ctx3d || this.ended) return;
      if (this.hyperMesh) this.playerContainer.remove(this.hyperMesh);
      this.hyperMesh = mesh;
      this.hyperMesh.visible = this.mode === 'HYPERCAR';
      this.playerContainer.add(this.hyperMesh);
    });

    // 3. Canyon Checkpoint Raid Gates + Finish Arch
    this._buildCheckpointsAndFinish(scene, spec);

    // 4. Competitive AI Rivals / Boss Duel
    this._buildRivals(scene, spec);

    // 5. Multi-Class Desert Traffic
    this._buildTraffic(scene, spec);

    // 6. Badlands Boulder Hazards
    this._buildHazards(scene, spec);

    // 7. Skidmarks & Heat-Storm Particle Weather
    this.skids = new SkidmarkPool(scene, 140);
    this.lastSkidS = 0;
    this.weather = createWeatherSystem(scene, { type: 'embers', count: 160, area: 52 });

    // 8. Gameplay State
    this.s = 12;
    this.lat = -3.2;
    this.vLat = 0;
    this.speed = 0;
    this.wheelSpin = 0;
    this.steerSmoothed = 0;
    this.driftAngle = 0;
    this.driftScore = 0;
    this.totalDriftScore = 0;
    this.driftMult = 1;
    this.nearMissCount = 0;
    this.slipstream = 30;
    this.checkpoints = 0;
    this.integrity = 100;
    this.timeLeft = spec.timeLimit;
    this.animTime = 0;
    this.countdownTimer = 2.4;
    this.bannerMsg = spec.title;
    this.bannerTimer = 2.2;
    this.camModeIdx = 0;
    this.camPos = new THREE.Vector3();
    this.camLook = new THREE.Vector3();
    this.shakeTimer = 0;
    this.stormTimer = 8;
    this.stormActive = 0;
    this.stormDir = 1;
    this.airY = 0;
    this.airVy = 0;

    // 9. Audio & RacingHud + Dedicated Mobile Vehicle-Switch Button
    this.racingAudio = new RacingAudioEngine(this.sound, { vehicleClass: 'hypercar' });
    this.racingHud = new RacingHud(this.canvas, {
      onCameraSwitch: () => this._cycleCamera(),
      onToggleMute: () => this.racingAudio?.toggleMute?.(),
      onTuneSpec: () => this._triggerVehicleSwitch(),
      showMinimap: true
    });
    this.racingHud.setMinimapSpline(this.spline.getMinimapPoints(54));
    this._mountSwitchButton();

    this._syncInitialCamera(camera);
  }

  _mountSwitchButton() {
    const parent = this.canvas?.parentElement;
    if (!parent) return;
    parent.querySelectorAll('.rac002-switch-btn').forEach((n) => n.remove());
    if (this._switchResizeObserver) {
      this._switchResizeObserver.disconnect();
      this._switchResizeObserver = null;
    }
    if (this._onSwitchResize) {
      window.removeEventListener('resize', this._onSwitchResize);
      this._onSwitchResize = null;
    }

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'rac002-switch-btn';
    btn.textContent = 'HYPERCAR [E]';
    btn.style.cssText = [
      'position:absolute', 'right:16px', 'bottom:104px',
      'z-index:26', 'min-width:128px', 'min-height:38px', 'padding:7px 14px',
      'border-radius:10px', 'font-family:"Inter",system-ui,sans-serif',
      'font-size:11px', 'font-weight:900', 'letter-spacing:0.06em',
      'color:#fffbeb', 'background:rgba(15,23,42,0.9)',
      'border:1.5px solid #f59e0b', 'cursor:pointer', 'touch-action:manipulation',
      'box-shadow:0 4px 14px rgba(0,0,0,0.45)'
    ].join(';');
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this._triggerVehicleSwitch();
    });
    parent.appendChild(btn);
    this._switchBtn = btn;

    const syncSwitchBtnLayout = () => {
      if (!this._switchBtn) return;
      const compact = (parent.clientWidth || window.innerWidth) < 560;
      if (compact) {
        this._switchBtn.style.right = '8px';
        this._switchBtn.style.bottom = '156px';
        this._switchBtn.style.minWidth = '110px';
        this._switchBtn.style.minHeight = '34px';
        this._switchBtn.style.padding = '5px 10px';
        this._switchBtn.style.fontSize = '10px';
      } else {
        this._switchBtn.style.right = '16px';
        this._switchBtn.style.bottom = '104px';
        this._switchBtn.style.minWidth = '128px';
        this._switchBtn.style.minHeight = '38px';
        this._switchBtn.style.padding = '7px 14px';
        this._switchBtn.style.fontSize = '11px';
      }
    };

    this._onSwitchResize = syncSwitchBtnLayout;
    window.addEventListener('resize', syncSwitchBtnLayout);
    if (typeof ResizeObserver !== 'undefined') {
      this._switchResizeObserver = new ResizeObserver(syncSwitchBtnLayout);
      this._switchResizeObserver.observe(parent);
    }
    syncSwitchBtnLayout();
  }

  _buildDesertTrackAndScenery(scene, spec) {
    const N = this.spline.segments;
    const hw = this.roadWidth * 0.5;
    const splitIdx = Math.floor(N * spec.tarmacRatio);

    // Build Tarmac Expressway Ribbon (0..splitIdx) & Red Dune Ribbon (splitIdx..N)
    const buildRibbon = (startI, endI, mat, yOff = 0) => {
      const pos = [];
      const nrm = [];
      const uvs = [];
      const idx = [];
      for (let i = startI; i <= endI; i++) {
        const s = this.spline.samples[i];
        const bank = THREE.MathUtils.clamp(-s.curvature * 0.14, -0.14, 0.14);
        const r = s.right.clone();
        r.y += bank;
        r.normalize();
        const pL = s.pos.clone().addScaledVector(r, -hw);
        const pR = s.pos.clone().addScaledVector(r, hw);
        const up = new THREE.Vector3().crossVectors(r, s.tangent).normalize();
        pos.push(pL.x, pL.y + yOff, pL.z, pR.x, pR.y + yOff, pR.z);
        nrm.push(up.x, up.y, up.z, up.x, up.y, up.z);
        const v = (i / N) * (this.spline.totalLength / 8);
        uvs.push(0, v, 1, v);
        if (i < endI) {
          const b = (i - startI) * 2;
          idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(idx);
      const m = new THREE.Mesh(geo, mat);
      m.receiveShadow = true;
      scene.add(m);
    };

    const roadTex = createRoadTexture({ asphalt: '#1f2937', edge: '#f59e0b', dash: '#fde68a', lanes: 8, repeatY: 1 });
    const tarmacMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.42, metalness: 0.16 });
    buildRibbon(0, splitIdx, tarmacMat, 0);

    const sandTex = createSurfaceTexture('sand', 1, 1);
    const sandRoadMat = new THREE.MeshStandardMaterial({ map: sandTex, color: 0xd97706, roughness: 0.92, metalness: 0.04 });
    buildRibbon(splitIdx, N, sandRoadMat, 0);

    // Wide Desert Floor Plane beneath the spline
    const floorTex = createSurfaceTexture('sand', 40, 120);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(1400, this.trackLength + 1000),
      new THREE.MeshStandardMaterial({ map: floorTex, color: 0xc26d1f, roughness: 0.95 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -1.8, -this.trackLength * 0.5);
    floor.receiveShadow = true;
    scene.add(floor);

    // Roadside Scenery along the spline: Glass Towers, Oasis Lagoons/Palms, Red Dune Canyon Walls
    const glassMatA = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.88, roughness: 0.14, emissive: 0x0369a1, emissiveIntensity: 0.35 });
    const glassMatB = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.9, roughness: 0.12, emissive: 0xf59e0b, emissiveIntensity: 0.25 });
    const canyonMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.92 });
    const duneMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.9 });
    const waterMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.1, metalness: 0.75, emissive: 0x0891b2, emissiveIntensity: 0.3 });
    const gantryMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 });

    const stepS = 68;
    const palmPositions = [];
    for (let sDist = 45; sDist < this.trackLength - 40; sDist += stepS) {
      const sample = this.spline.sampleAt(sDist);
      const t = sDist / this.trackLength;
      const inTarmac = t < spec.tarmacRatio;
      const idx = Math.round(sDist / stepS);

      if (inTarmac) {
        if (spec.biome.id === 'oasis' && idx % 2 === 0) {
          // Oasis turquoise lagoon + resort villas
          for (const side of [-1, 1]) {
            const lagoon = new THREE.Mesh(new THREE.BoxGeometry(24, 0.3, 46), waterMat);
            lagoon.position.copy(sample.pos).addScaledVector(sample.right, side * 26);
            lagoon.position.y -= 0.4;
            lagoon.lookAt(lagoon.position.clone().add(sample.tangent));
            scene.add(lagoon);
            palmPositions.push(sample.pos.clone().addScaledVector(sample.right, side * 14));
          }
        } else {
          // Dubai Glass Towers
          for (const side of [-1, 1]) {
            const h = 28 + ((idx * 17) % 42);
            const w = 11 + ((idx * 7) % 6);
            const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), (idx + side) % 2 === 0 ? glassMatA : glassMatB);
            tower.position.copy(sample.pos).addScaledVector(sample.right, side * (hw + 14 + (idx % 3) * 4));
            tower.position.y = h * 0.5 - 1.8;
            tower.lookAt(tower.position.clone().add(sample.tangent));
            scene.add(tower);
          }
        }

        // Cantilevered Expressway Gantries every 3rd segment
        if (idx % 3 === 0) {
          const gantry = new THREE.Group();
          const bar = new THREE.Mesh(new THREE.BoxGeometry(this.roadWidth + 4, 0.7, 1.2), gantryMat);
          bar.position.y = 7.4;
          gantry.add(bar);
          for (const px of [-hw - 1.2, hw + 1.2]) {
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.8, 8.2, 0.8), gantryMat);
            post.position.set(px, 3.8, 0);
            gantry.add(post);
          }
          gantry.position.copy(sample.pos);
          gantry.lookAt(sample.pos.clone().add(sample.tangent));
          scene.add(gantry);
        }
      } else {
        // Red Dune Badlands: sculpted canyon cliffs & sand ridges
        for (const side of [-1, 1]) {
          const h = 10 + ((idx * 11) % 16);
          const ridge = new THREE.Mesh(new THREE.DodecahedronGeometry(11 + (idx % 5), 1), idx % 2 === 0 ? canyonMat : duneMat);
          ridge.scale.set(1.3, h / 12, 1.8);
          ridge.position.copy(sample.pos).addScaledVector(sample.right, side * (hw + 14));
          ridge.position.y += h * 0.25 - 1.5;
          scene.add(ridge);
        }
      }
    }

    // Async CC0 Palms for Oasis sections
    if (palmPositions.length > 0) {
      loadCachedGLTF('nature/tree_palm.glb').then((palmProto) => {
        if (!palmProto || !this.ctx3d || this.ended) return;
        for (const p of palmPositions.slice(0, 18)) {
          const palm = palmProto.clone(true);
          palm.scale.setScalar(2.4);
          palm.position.copy(p);
          scene.add(palm);
        }
      }).catch(() => {});
    }
  }

  _buildCheckpointsAndFinish(scene, spec) {
    this.gates = [];
    const count = spec.checkpointCount;
    const torusGeo = new THREE.TorusGeometry(3.6, 0.28, 10, 24);
    const pillarGeo = new THREE.CylinderGeometry(0.18, 0.18, 16, 8);
    const gateMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78 });
    const pillarMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.32 });

    for (let i = 1; i <= count; i++) {
      const sDist = (i / (count + 1)) * this.trackLength;
      const sample = this.spline.sampleAt(sDist);
      const lat = Math.sin(i * 1.65 + this.level) * 5.8;

      const group = new THREE.Group();
      const ring = new THREE.Mesh(torusGeo, gateMat);
      ring.position.y = 2.6;
      const pL = new THREE.Mesh(pillarGeo, pillarMat);
      pL.position.set(-3.8, 8, 0);
      const pR = new THREE.Mesh(pillarGeo, pillarMat);
      pR.position.set(3.8, 8, 0);
      group.add(ring, pL, pR);

      group.position.copy(sample.pos).addScaledVector(sample.right, lat);
      group.lookAt(group.position.clone().add(sample.tangent));
      scene.add(group);
      this.gates.push({ mesh: group, s: sDist, lat, cleared: false });
    }

    // Finish Line Arch
    const finSample = this.spline.sampleAt(this.trackLength - 6);
    const finArch = new THREE.Group();
    const archMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.65 });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(this.roadWidth + 2, 1.4, 1.6), archMat);
    bar.position.y = 8.2;
    finArch.add(bar);
    for (const px of [-this.roadWidth * 0.5, this.roadWidth * 0.5]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.1, 8.6, 1.1), archMat);
      col.position.set(px, 4.3, 0);
      finArch.add(col);
    }
    finArch.position.copy(finSample.pos);
    finArch.lookAt(finSample.pos.clone().add(finSample.tangent));
    scene.add(finArch);
  }

  _buildRivals(scene, spec) {
    this.rivals = [];
    const count = spec.rivals;
    for (let i = 0; i < count; i++) {
      const def = spec.isBoss ? spec.bossDef : RIVAL_DEFS[i % RIVAL_DEFS.length];
      const container = new THREE.Group();
      scene.add(container);

      const baseSpeed = (76 + this.level * 0.65) * spec.speedMul * (spec.isBoss ? 1.07 : (0.94 + i * 0.03));
      const r = {
        name: def.name,
        container,
        rig: null,
        s: 26 + i * 16,
        lat: [-4.5, 4.5, -1.8, 2.2, -6.2][i % 5],
        targetLat: 0,
        speed: baseSpeed * 0.6,
        baseSpeed,
        wheelSpin: 0
      };
      r.targetLat = r.lat;
      this.rivals.push(r);

      createSculptedRacingCar({
        variant: def.variant,
        tintHex: def.tint,
        bodyAccent: def.accent,
        rimColor: def.rim,
        isHero: false
      }).then((mesh) => {
        if (!this.ctx3d || this.ended) return;
        container.add(mesh);
        r.rig = mesh;
      });
    }
  }

  _buildTraffic(scene, spec) {
    this.traffic = [];
    const count = spec.traffic;
    for (let i = 0; i < count; i++) {
      const container = new THREE.Group();
      scene.add(container);
      const laneX = [-7.2, -2.6, 2.6, 7.2][i % 4];
      const ts = 130 + i * ((this.trackLength - 210) / Math.max(1, count));
      const mPath = TRAFFIC_MODELS[i % TRAFFIC_MODELS.length];
      const tr = {
        container,
        rig: null,
        s: ts,
        lat: laneX,
        speed: 22 + (i % 4) * 4.5,
        passed: false,
        wheelSpin: 0
      };
      this.traffic.push(tr);

      createGltfVehicle(mPath, {
        scale: mPath.includes('truck') ? 1.8 : 1.7,
        addLights: false,
        isHero: false,
        isRival: false
      }).then((mesh) => {
        if (!this.ctx3d || this.ended) return;
        container.add(mesh);
        tr.rig = mesh;
      });
    }
  }

  _buildHazards(scene, spec) {
    this.hazards = [];
    const rockGeo = new THREE.DodecahedronGeometry(1.15, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.9 });
    const count = Math.min(10, 3 + Math.floor(this.level / 4));
    for (let i = 0; i < count; i++) {
      const frac = spec.tarmacRatio + ((i + 0.5) / count) * (0.94 - spec.tarmacRatio);
      const sPos = frac * this.trackLength;
      const sample = this.spline.sampleAt(sPos);
      const lat = [-6.4, 0, 6.4, -3.2, 3.2][i % 5];
      const mesh = new THREE.Mesh(rockGeo, rockMat);
      mesh.position.copy(sample.pos).addScaledVector(sample.right, lat);
      mesh.position.y += 0.65;
      mesh.castShadow = true;
      scene.add(mesh);
      this.hazards.push({ s: sPos, lat, mesh, hit: false });
    }
  }

  _syncInitialCamera(camera) {
    const cur = this.spline.sampleAt(this.s);
    const pw = cur.pos.clone().addScaledVector(cur.right, this.lat);
    this.playerContainer.position.copy(pw);
    this.playerContainer.lookAt(pw.clone().add(cur.tangent));
    this.camPos.copy(pw).addScaledVector(cur.tangent, -7.8).add(new THREE.Vector3(0, 3.0, 0));
    this.camLook.copy(pw).addScaledVector(cur.tangent, 22).add(new THREE.Vector3(0, 1.3, 0));
    camera.position.copy(this.camPos);
    camera.lookAt(this.camLook);
  }

  _cycleCamera() {
    this.camModeIdx = (this.camModeIdx + 1) % CAM_MODES.length;
    this.racingAudio?.playTone?.(680, 840, 0.05);
  }

  _triggerVehicleSwitch() {
    if (this.switchCooldown > 0 || this.ended) return;
    this.mode = this.mode === 'HYPERCAR' ? 'BUGGY' : 'HYPERCAR';
    if (this.hyperMesh) this.hyperMesh.visible = this.mode === 'HYPERCAR';
    if (this.buggyMesh) this.buggyMesh.visible = this.mode === 'BUGGY';
    this.switchCooldown = 0.35;
    this.racingAudio?.playShift?.();

    const p = this.playerContainer.position;
    this.fx3d?.spawn(p.x, p.y + 1.0, p.z, { count: 14, color: this.mode === 'BUGGY' ? '#f97316' : '#38bdf8', speed: 8, gravity: 3 });
    if (this._switchBtn) {
      this._switchBtn.textContent = `${this.mode} [E]`;
      this._switchBtn.style.borderColor = this.mode === 'BUGGY' ? '#f97316' : '#38bdf8';
    }
  }

  _showBanner(text, sec = 1.6) {
    this.bannerMsg = text;
    this.bannerTimer = sec;
  }

  update(dt) {
    this.animTime += dt;
    this.racingAudio?.start();

    if (this.switchCooldown > 0) this.switchCooldown = Math.max(0, this.switchCooldown - dt);
    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.bannerTimer <= 0) this.bannerMsg = '';
    }
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);

    if (this.input.consumePress('KeyC')) this._cycleCamera();
    if (this.input.consumePress('KeyE')) this._triggerVehicleSwitch();

    // Countdown sequence
    if (this.countdownTimer > 0) {
      this.countdownTimer = Math.max(0, this.countdownTimer - dt);
      this.weather?.update(dt, this.animTime);
      this._updateCamera(dt, false);
      this._pushHudState();
      return;
    }

    const touch = this.racingHud?.touch || {};
    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']) || !!touch.up;
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']) || !!touch.down;
    const driftKey = this.input.anyDown(['Space']) || !!touch.drift;
    const boostKey = this.input.anyDown(['ShiftLeft', 'ShiftRight']) || !!touch.nitro;
    const steerInput = ((this.input.anyDown(['KeyD', 'ArrowRight']) || touch.right) ? 1 : 0)
                     - ((this.input.anyDown(['KeyA', 'ArrowLeft']) || touch.left) ? 1 : 0);
    this.steerSmoothed = THREE.MathUtils.lerp(this.steerSmoothed, steerInput, Math.min(1, dt * 11));

    const onTarmac = this.s < this.tarmacLimit;
    const curSurface = onTarmac ? 'TARMAC' : 'SAND';
    if (curSurface !== this.lastSurface) {
      this.lastSurface = curSurface;
      const mismatch = (onTarmac && this.mode === 'BUGGY') || (!onTarmac && this.mode === 'HYPERCAR');
      if (mismatch) {
        this._showBanner(onTarmac ? 'TARMAC EXPRESSWAY — PRESS E FOR HYPERCAR!' : 'RED DUNE BADLANDS — PRESS E FOR BUGGY!', 2.0);
      }
    }

    // Surface-specific vehicle physics
    let topSpeed = 94 + this.level * 0.45;
    let accel = 42;
    let grip = 1.0;
    if (onTarmac && this.mode === 'BUGGY') {
      topSpeed = 68 + this.level * 0.3;
      accel = 33;
      grip = 0.88;
    } else if (!onTarmac && this.mode === 'HYPERCAR') {
      topSpeed = 50 + this.level * 0.22;
      accel = 21;
      grip = 0.64;
    } else if (!onTarmac && this.mode === 'BUGGY') {
      topSpeed = 88 + this.level * 0.42;
      accel = 39;
      grip = 0.95;
    }

    // Heat-storm crosswind hazard
    this.stormTimer -= dt;
    if (this.stormTimer <= 0 && this.stormActive <= 0) {
      this.stormTimer = Math.max(5.5, 13 - this.stageSpec.stormIntensity * 6);
      if (Math.random() < this.stageSpec.stormIntensity) {
        this.stormActive = 3.2;
        this.stormDir = Math.random() < 0.5 ? -1 : 1;
        this._showBanner('HEAT-STORM CROSSWIND — COUNTER-STEER!', 1.8);
      }
    }
    let crosswind = 0;
    if (this.stormActive > 0) {
      this.stormActive = Math.max(0, this.stormActive - dt);
      crosswind = this.stormDir * (4.8 + this.level * 0.14) * (this.mode === 'HYPERCAR' ? 1.15 : 0.75);
    }

    const boosting = boostKey && this.slipstream > 4;
    if (boosting) {
      this.speed = Math.min(topSpeed * 1.28, this.speed + 56 * dt);
      this.slipstream = Math.max(0, this.slipstream - 28 * dt);
    } else if (throttle) {
      this.speed = Math.min(topSpeed, this.speed + accel * dt);
    } else if (brake) {
      this.speed = Math.max(0, this.speed - 66 * dt);
    } else {
      this.speed = Math.max(0, this.speed - (onTarmac ? 12 : 22) * dt);
    }

    // Drift & lateral dynamics
    const speedRatio = Math.min(1, this.speed / Math.max(1, topSpeed));
    const isDrifting = driftKey && this.speed > 26 && Math.abs(this.steerSmoothed) > 0.12;
    const targetDrift = isDrifting ? -this.steerSmoothed * 0.42 : 0;
    this.driftAngle = THREE.MathUtils.lerp(this.driftAngle, targetDrift, Math.min(1, dt * 8));

    const steerRate = (16 + grip * 7) * (0.45 + speedRatio * 0.55) * (isDrifting ? 1.24 : 1.0);
    const targetVLat = this.steerSmoothed * steerRate + crosswind;
    this.vLat = THREE.MathUtils.lerp(this.vLat, targetVLat, Math.min(1, dt * (isDrifting ? 5.5 : 10)));
    this.lat += this.vLat * dt;

    const maxLat = this.roadWidth * 0.48;
    if (Math.abs(this.lat) > maxLat) {
      this.lat = Math.sign(this.lat) * maxLat;
      this.vLat *= -0.25;
      this.speed *= 0.97;
    }

    if (isDrifting) {
      const pts = (220 + this.speed * 2.2) * dt;
      this.driftScore += pts;
      this.totalDriftScore += pts;
      this.driftMult = Math.min(5, 1 + this.driftScore / 420);
      this.slipstream = Math.min(100, this.slipstream + 18 * dt);
    } else if (this.driftScore > 0) {
      this.driftScore = 0;
      this.driftMult = 1;
    }

    this.s += this.speed * dt;
    this.wheelSpin += this.speed * dt * 1.45;

    // Sample spline & apply dune suspension / air-time
    const cur = this.spline.sampleAt(this.s, this._sTmp1);
    const pw = this._v1.copy(cur.pos).addScaledVector(cur.right, this.lat);

    let bounceY = 0;
    if (!onTarmac) {
      const duneWave = Math.sin(this.s * 0.22) * (this.mode === 'BUGGY' ? 0.08 : 0.28);
      bounceY = duneWave;
      if (cur.curvature && Math.abs(cur.curvature) > 0.35 && this.speed > 65 && this.airY <= 0.01) {
        this.airVy = 3.2;
      }
    }
    if (this.airY > 0 || this.airVy > 0) {
      this.airY += this.airVy * dt;
      this.airVy -= 18 * dt;
      if (this.airY <= 0) {
        this.airY = 0;
        this.airVy = 0;
      }
    }

    this.playerContainer.position.copy(pw);
    this.playerContainer.position.y += this.airY;
    const lookTarget = this._v2.copy(pw).add(cur.tangent);
    this.playerContainer.lookAt(lookTarget);

    const activeMesh = this.mode === 'HYPERCAR' ? this.hyperMesh : this.buggyMesh;
    const activeRig = activeMesh?.userData?.rig;
    if (activeRig) {
      animateVehicleRig(activeMesh, {
        wheelSpin: this.wheelSpin,
        steer: this.steerSmoothed,
        braking: brake,
        boosting,
        roll: -this.steerSmoothed * (this.mode === 'BUGGY' ? 0.09 : 0.055),
        pitch: throttle ? -0.02 : (brake ? 0.035 : 0),
        bounceY,
        showCockpit: CAM_MODES[this.camModeIdx] === 'COCKPIT' && this.mode === 'HYPERCAR',
        speedKmh: this.speed * 3.1,
        gear: this.speed < 2 ? 'N' : String(Math.min(6, Math.max(1, Math.ceil(speedRatio * 6)))),
        rpmRatio: Math.min(1, 0.2 + speedRatio * 0.78),
        nitro: this.slipstream
      });
      activeMesh.rotation.y = this.driftAngle;
    }

    // Skidmarks & Particles
    if ((isDrifting || !onTarmac) && this.s - this.lastSkidS > 2.2 && this.speed > 18) {
      this.skids.spawn(pw, cur.tangent, cur.right, !onTarmac);
      this.lastSkidS = this.s;
    }
    if (boosting && Math.random() < 0.7) {
      this.fx3d?.spawn(pw.x, pw.y + 0.6, pw.z, { count: 2, color: '#38bdf8', speed: 7, gravity: 1 });
    } else if (!onTarmac && this.speed > 20 && Math.random() < 0.45) {
      this.fx3d?.spawn(pw.x, pw.y + 0.3, pw.z, { count: 2, color: '#d97706', speed: 4.5, gravity: 5 });
    }

    // Update Rivals, Drafting Slipstream, Traffic, Hazards & Checkpoints
    this._updateRivals(dt);
    this._updateTraffic(dt);
    this._updateHazards(pw);
    this._updateCheckpoints(pw);

    this.weather?.update(dt, this.animTime);
    if (this.weather?.points) {
      this.weather.points.position.set(pw.x, pw.y, pw.z);
    }

    this._updateCamera(dt, boosting);

    this.racingAudio?.update({
      speedRatio,
      rpmRatio: 0.2 + speedRatio * 0.78,
      braking: brake,
      drifting: isDrifting,
      boosting,
      rain: this.stormActive > 0
    });

    this.timeLeft -= dt;
    this.reportScore(this.s * 0.48 + this.checkpoints * 200 + this.totalDriftScore * 0.25 + this.nearMissCount * 150);

    this._pushHudState();
    this._checkEndConditions();
  }

  _updateRivals(dt) {
    for (const r of this.rivals) {
      const rs = this.spline.sampleAt(r.s, this._sTmp2);
      const cornerSlow = Math.max(0.76, 1 - Math.abs(rs.curvature) * 0.28);
      const gap = this.s - r.s;
      const rubberBand = THREE.MathUtils.clamp(gap * 0.09, -8, 12);
      const targetSpd = r.baseSpeed * cornerSlow + rubberBand;
      r.speed = THREE.MathUtils.lerp(r.speed, targetSpd, Math.min(1, dt * 2.5));
      r.s += r.speed * dt;
      r.wheelSpin += r.speed * dt * 1.4;

      if (Math.random() < 0.015) {
        r.targetLat = (Math.random() - 0.5) * (this.roadWidth * 0.72);
      }
      r.lat = THREE.MathUtils.lerp(r.lat, r.targetLat, Math.min(1, dt * 2.0));

      const rw = this._v2.copy(rs.pos).addScaledVector(rs.right, r.lat);
      r.container.position.copy(rw);
      r.container.lookAt(this._v3.copy(rw).add(rs.tangent));
      if (r.rig) {
        animateVehicleRig(r.rig, { wheelSpin: r.wheelSpin, boosting: gap > 25 });
      }

      // Heat-haze slipstream drafting behind rival
      const distAhead = r.s - this.s;
      if (distAhead > 4 && distAhead < 42 && Math.abs(this.lat - r.lat) < 3.4 && this.speed > 25) {
        this.slipstream = Math.min(100, this.slipstream + 34 * dt);
      }

      // Rival collision check
      if (Math.abs(r.s - this.s) < 3.8 && Math.abs(r.lat - this.lat) < 2.1) {
        this.lat += Math.sign(this.lat - r.lat || 1) * 1.4;
        this.speed *= 0.86;
        this.integrity = Math.max(0, this.integrity - 8);
        this.shakeTimer = 0.22;
        this.racingAudio?.playCrash?.();
        this.fx3d?.spawn(rw.x, rw.y + 0.9, rw.z, { count: 10, color: '#facc15', speed: 8, gravity: 6 });
      }
    }
  }

  _updateTraffic(dt) {
    for (const tr of this.traffic) {
      tr.s += tr.speed * dt;
      if (tr.s > this.trackLength) tr.s -= this.trackLength;
      tr.wheelSpin += tr.speed * dt * 1.4;

      const ts = this.spline.sampleAt(tr.s, this._sTmp2);
      const tw = this._v2.copy(ts.pos).addScaledVector(ts.right, tr.lat);
      tr.container.position.copy(tw);
      tr.container.lookAt(this._v3.copy(tw).add(ts.tangent));
      if (tr.rig) animateVehicleRig(tr.rig, { wheelSpin: tr.wheelSpin });

      const ds = tr.s - this.s;
      const dLat = Math.abs(tr.lat - this.lat);

      // Slipstream behind traffic
      if (ds > 4 && ds < 32 && dLat < 2.8 && this.speed > 35) {
        this.slipstream = Math.min(100, this.slipstream + 22 * dt);
      }

      // Near-Miss detection
      if (!tr.passed && ds < -2 && ds > -6 && dLat < 3.3 && dLat >= 1.9 && this.speed > 42) {
        tr.passed = true;
        this.nearMissCount++;
        this.slipstream = Math.min(100, this.slipstream + 16);
        this._showBanner(`NEAR MISS! +16 BOOST`, 1.0);
        this.racingAudio?.playPickup?.();
      }

      // Traffic collision
      if (Math.abs(ds) < 3.9 && dLat < 2.0) {
        this.speed *= 0.58;
        this.lat += Math.sign(this.lat - tr.lat || 1) * 1.8;
        this.integrity = Math.max(0, this.integrity - 16);
        this.shakeTimer = 0.3;
        tr.s += 14;
        this.racingAudio?.playCrash?.();
        this.fx3d?.spawn(tw.x, tw.y + 1.0, tw.z, { count: 14, color: '#f97316', speed: 9, gravity: 7 });
      }
    }
  }

  _updateHazards(pw) {
    for (const h of this.hazards) {
      if (!h.hit && Math.abs(h.s - this.s) < 3.2 && Math.abs(h.lat - this.lat) < 2.3) {
        h.hit = true;
        h.mesh.visible = false;
        const dmg = this.mode === 'BUGGY' ? 8 : 18;
        this.integrity = Math.max(0, this.integrity - dmg);
        this.speed *= this.mode === 'BUGGY' ? 0.85 : 0.65;
        this.shakeTimer = 0.26;
        this.racingAudio?.playCrash?.();
        this.fx3d?.spawn(pw.x, pw.y + 0.8, pw.z, { count: 12, color: '#d97706', speed: 8, gravity: 8 });
      }
    }
  }

  _updateCheckpoints(pw) {
    for (const g of this.gates) {
      if (!g.cleared && Math.abs(g.s - this.s) < 5.5 && Math.abs(g.lat - this.lat) < 4.8) {
        g.cleared = true;
        g.mesh.visible = false;
        this.checkpoints++;
        this.timeLeft += 4.0;
        this.slipstream = Math.min(100, this.slipstream + 25);
        this.racingAudio?.playCheckpoint?.();
        if (this.sound?.score) this.sound.score();
        this.fx3d?.spawn(pw.x, pw.y + 1.8, pw.z, { count: 16, color: '#38bdf8', speed: 10, gravity: 2 });
      }
    }
  }

  _updateCamera(dt, boosting) {
    const cam = this.ctx3d.camera;
    const cur = this.spline.sampleAt(this.s, this._sTmp1);
    const pw = this._v1.copy(cur.pos).addScaledVector(cur.right, this.lat);
    pw.y += this.airY;

    const mode = CAM_MODES[this.camModeIdx];
    const desiredPos = new THREE.Vector3();
    const desiredLook = new THREE.Vector3();

    if (mode === 'COCKPIT') {
      desiredPos.copy(pw).addScaledVector(cur.tangent, 0.35).add(new THREE.Vector3(0, 1.38, 0));
      desiredLook.copy(pw).addScaledVector(cur.tangent, 26).add(new THREE.Vector3(0, 1.25, 0));
    } else if (mode === 'BUMPER') {
      desiredPos.copy(pw).addScaledVector(cur.tangent, 2.1).add(new THREE.Vector3(0, 0.85, 0));
      desiredLook.copy(pw).addScaledVector(cur.tangent, 28).add(new THREE.Vector3(0, 0.85, 0));
    } else if (mode === 'FAR CHASE') {
      desiredPos.copy(pw).addScaledVector(cur.tangent, -10.5).add(new THREE.Vector3(0, 4.2, 0));
      desiredLook.copy(pw).addScaledVector(cur.tangent, 22).add(new THREE.Vector3(0, 1.3, 0));
    } else {
      desiredPos.copy(pw).addScaledVector(cur.tangent, -7.6).add(new THREE.Vector3(0, 2.9, 0));
      desiredLook.copy(pw).addScaledVector(cur.tangent, 22).add(new THREE.Vector3(0, 1.25, 0));
    }

    if (this.shakeTimer > 0) {
      desiredPos.x += (Math.random() - 0.5) * 0.6;
      desiredPos.y += (Math.random() - 0.5) * 0.4;
    }

    const lerpRate = mode === 'COCKPIT' || mode === 'BUMPER' ? 1 : Math.min(1, dt * 9);
    this.camPos.lerp(desiredPos, lerpRate);
    this.camLook.lerp(desiredLook, lerpRate);
    cam.position.copy(this.camPos);
    cam.lookAt(this.camLook);

    const targetFov = 64 + (this.speed / 120) * 10 + (boosting ? 6 : 0);
    if (Math.abs(cam.fov - targetFov) > 0.2) {
      cam.fov = THREE.MathUtils.lerp(cam.fov, targetFov, Math.min(1, dt * 6));
      cam.updateProjectionMatrix();
    }
  }

  _getPlace() {
    let ahead = 0;
    for (const r of this.rivals) {
      if (r.s > this.s) ahead++;
    }
    return ahead + 1;
  }

  _checkEndConditions() {
    if (this.integrity <= 0 || this.timeLeft <= 0) {
      this.failGame();
      return;
    }
    if (this.s >= this.trackLength) {
      const spec = this.stageSpec;
      const place = this._getPlace();
      if (spec.isBoss && place > 1) {
        this.failGame();
        return;
      }
      if (spec.mode === 'SURVIVAL' && this.integrity < spec.minHull) {
        this.failGame();
        return;
      }

      let stars = 1;
      const cpRatio = this.checkpoints / Math.max(1, spec.checkpointCount);
      if (spec.mode === 'DRIFT') {
        stars = this.totalDriftScore >= spec.driftTarget * 1.25 ? 3 : (this.totalDriftScore >= spec.driftTarget ? 2 : 1);
      } else if (spec.mode === 'NEARMISS') {
        stars = this.nearMissCount >= spec.nearMissTarget + 2 ? 3 : (this.nearMissCount >= spec.nearMissTarget ? 2 : 1);
      } else {
        if (place === 1 && cpRatio >= 0.7) stars = 3;
        else if (place <= 2 || cpRatio >= 0.55) stars = 2;
      }

      this.racingAudio?.playVictory?.();
      this.finishStage(stars);
    }
  }

  _pushHudState() {
    const spec = this.stageSpec;
    const onTarmac = this.s < this.tarmacLimit;
    const mismatch = (onTarmac && this.mode === 'BUGGY') || (!onTarmac && this.mode === 'HYPERCAR');
    const place = this._getPlace();
    const totalRacers = this.rivals.length + 1;
    const suffix = place === 1 ? 'st' : (place === 2 ? 'nd' : (place === 3 ? 'rd' : 'th'));
    const surfaceLabel = onTarmac ? 'TARMAC EXPRESSWAY' : 'RED DUNE BADLANDS';

    let objText = `GATES: ${this.checkpoints}/${spec.checkpointCount}`;
    if (spec.mode === 'DRIFT') objText = `DRIFT: ${Math.round(this.totalDriftScore)} / ${spec.driftTarget}`;
    else if (spec.mode === 'NEARMISS') objText = `NEAR MISS: ${this.nearMissCount} / ${spec.nearMissTarget}`;
    else if (spec.mode === 'SURVIVAL') objText = `HULL MIN: ${spec.minHull}% (NOW ${Math.round(this.integrity)}%)`;

    const cdText = this.countdownTimer > 0
      ? (this.countdownTimer > 1.6 ? '3' : (this.countdownTimer > 0.8 ? '2' : '1'))
      : '';

    this._lastHudState = {
      zone: `${spec.biome.name} • ${surfaceLabel}`,
      stageLabel: `STAGE ${this.level} / 30 • ${spec.title}`,
      posText: `${place}${suffix} / ${totalRacers}`,
      gapText: mismatch ? 'PRESS [E] SWITCH!' : `${this.mode} OPTIMAL`,
      timeLeft: this.timeLeft,
      metaText: `${spec.biome.weather}${this.stormActive > 0 ? ' • CROSSWIND!' : ''}`,
      progress: this.s / this.trackLength,
      objectiveText: objText,
      speedKmh: this.speed * 3.1,
      rpmRatio: Math.min(1, 0.2 + (this.speed / 110) * 0.78),
      gear: this.speed < 2 ? 'N' : String(Math.min(6, Math.max(1, Math.ceil((this.speed / 100) * 6)))),
      nitro: this.slipstream,
      tokens: this.checkpoints,
      camName: CAM_MODES[this.camModeIdx],
      hp: this.integrity,
      driftScore: this.driftScore,
      driftMult: this.driftMult,
      countdownText: cdText,
      playerXZ: { x: this.playerContainer.position.x, z: this.playerContainer.position.z },
      rivalXZs: this.rivals.map((r) => ({ x: r.container.position.x, z: r.container.position.z }))
    };
  }

  renderHud() {
    if (!this.racingHud) return;
    if (this.paused) this.racingAudio?.update({ speedRatio: 0, rpmRatio: 0.15 });
    this.racingHud.update({
      ...(this._lastHudState || { zone: 'DUBAI EXPRESSWAY', stageLabel: `STAGE ${this.level} / 30` }),
      banner: this.paused ? 'PAUSED — PRESS P TO RESUME' : (this.bannerMsg || '')
    });
  }

  teardownScene() {
    if (this._switchResizeObserver) {
      this._switchResizeObserver.disconnect();
      this._switchResizeObserver = null;
    }
    if (this._onSwitchResize) {
      window.removeEventListener('resize', this._onSwitchResize);
      this._onSwitchResize = null;
    }
    if (this._switchBtn) {
      this._switchBtn.remove();
      this._switchBtn = null;
    }
    this.racingAudio?.stop();
    this.racingAudio = null;
    this.racingHud?.destroy();
    this.racingHud = null;
    super.teardownScene();
  }
}

export default DesertCrownHyperdrive;
