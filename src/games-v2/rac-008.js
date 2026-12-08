import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture, getGlowSpriteTexture } from '../shared/v2/three-kit.js';
import { createCockpitRig } from '../shared/v2/racing-assets.js';
import { RacingHud } from '../shared/v2/racing-hud.js';
import { RacingAudioEngine } from '../shared/v2/racing-audio.js';

const BIOMES = [
  {
    name: 'LOW ORBIT TETHER',
    weather: 'ION CLEAR',
    bg: 0x030712,
    fogColor: 0x0c1938,
    fogDensity: 0.0028,
    skyColor: 0x38bdf8,
    groundColor: 0x1e1b4b,
    sunColor: 0xe0f2fe,
    rimColor: 0x22d3ee,
    accent: 0x38bdf8,
    spireTint: 0x334155,
    planetColor: 0x1d4ed8,
    haloColor: 0x38bdf8
  },
  {
    name: 'STRATOSPHERIC MAG-TUBE',
    weather: 'AURORA SURGE',
    bg: 0x09061a,
    fogColor: 0x1e1445,
    fogDensity: 0.0030,
    skyColor: 0x818cf8,
    groundColor: 0x2e1065,
    sunColor: 0xe9d5ff,
    rimColor: 0xa855f7,
    accent: 0xa855f7,
    spireTint: 0x3b3355,
    planetColor: 0x4c1d95,
    haloColor: 0xc084fc
  },
  {
    name: 'GEOSTATIONARY CORKSCREW',
    weather: 'PLASMA DRIFT',
    bg: 0x021210,
    fogColor: 0x0b2b26,
    fogDensity: 0.0031,
    skyColor: 0x2dd4bf,
    groundColor: 0x064e3b,
    sunColor: 0xccfbf1,
    rimColor: 0x10b981,
    accent: 0x2dd4bf,
    spireTint: 0x284340,
    planetColor: 0x0f766e,
    haloColor: 0x5eead4
  },
  {
    name: 'ION-STORM SPIRE',
    weather: 'SOLAR FLARE',
    bg: 0x170907,
    fogColor: 0x3b130e,
    fogDensity: 0.0033,
    skyColor: 0xfb923c,
    groundColor: 0x450a0a,
    sunColor: 0xfef3c7,
    rimColor: 0xf43f5e,
    accent: 0xfb923c,
    spireTint: 0x472d28,
    planetColor: 0x9a3412,
    haloColor: 0xfdba74
  },
  {
    name: 'LAGRANGE APEX',
    weather: 'ZERO-G ZENITH',
    bg: 0x090514,
    fogColor: 0x261038,
    fogDensity: 0.0032,
    skyColor: 0xf472b6,
    groundColor: 0x1e1b4b,
    sunColor: 0xfef08a,
    rimColor: 0x38bdf8,
    accent: 0xfacc15,
    spireTint: 0x3c2e4f,
    planetColor: 0x701a75,
    haloColor: 0xf472b6
  }
];

const STAGE_MODES = ['SPRINT', 'RING_CHAIN', 'NEAR_MISS_RUSH', 'TIME_ATTACK', 'MAG_SURVIVAL'];

const BOSS_NAMES = [
  'VANGUARD-X',
  'HELIX-PRIME',
  'AETHER-VIPER',
  'SOLAR-REAVER',
  'APEX-VALKYRIE',
  'OMEGA-SOVEREIGN'
];

const RIVAL_COLORS = [
  { body: 0xf43f5e, accent: 0xfda4af },
  { body: 0xf59e0b, accent: 0xfde047 },
  { body: 0x10b981, accent: 0x6ee7b7 },
  { body: 0xa855f7, accent: 0xe879f9 },
  { body: 0xec4899, accent: 0xf9a8d4 },
  { body: 0x06b6d4, accent: 0x67e8f9 },
  { body: 0xeab308, accent: 0xfef08a },
  { body: 0xef4444, accent: 0xfca5a5 },
  { body: 0x6366f1, accent: 0xa5b4fc }
];

const CAMERA_MODES = ['CHASE', 'COCKPIT', 'FAR'];

export class GravityRacersOrbitalSpire extends BaseThreeGame {
  getControls() {
    return 'W/S or ↑/↓: Throttle/Brake • A/D or ←/→: 360° Spire Strafe • Space: Mag-Drift • Shift: Plasma Boost • Q/E: 180° Polarity Invert • C: Camera • P: Pause • R: Restart';
  }

  _getBiome() {
    const idx = Math.min(BIOMES.length - 1, Math.floor((Math.max(1, this.level) - 1) / 6));
    return BIOMES[idx];
  }

  _getStageConfig() {
    const lvl = Math.max(1, Math.min(30, this.level || 1));
    const biome = this._getBiome();
    const isBoss = lvl % 5 === 0;
    const mode = isBoss ? 'BOSS_DUEL' : STAGE_MODES[(lvl - 1) % STAGE_MODES.length];

    const trackLength = 2600 + lvl * 240;
    const speedBonus = this.profile?.speedMult ? (this.profile.speedMult - 1) * 14 : 0;
    const maxCruise = 92 + lvl * 1.4 + speedBonus;
    const maxBoost = 122 + lvl * 1.8 + speedBonus;
    const maxSurge = 134 + lvl * 1.9 + speedBonus;

    const parTime = Math.round(54 + lvl * 1.65 + (this.profile?.timeBonus || 0));
    const ringCount = 18 + Math.floor(lvl * 0.6);
    const padCount = 14 + Math.floor(lvl * 0.5);
    const hazardCount = 8 + Math.floor(lvl * 1.1);
    const rivalCount = isBoss ? 1 : Math.min(9, 5 + Math.floor((lvl - 1) / 7));

    const corkscrewAmp = 2.5 + Math.min(14, lvl * 0.45);
    const corkscrewFreq = 0.0022 + Math.min(0.0028, lvl * 0.00009);

    const targetRings = Math.min(ringCount, 6 + Math.floor(lvl * 0.35));
    const targetNearMiss = 3 + Math.floor(lvl * 0.25);
    const bossName = isBoss ? BOSS_NAMES[Math.min(BOSS_NAMES.length - 1, Math.floor(lvl / 5) - 1)] : '';

    return {
      lvl,
      biome,
      isBoss,
      mode,
      bossName,
      trackLength,
      maxCruise,
      maxBoost,
      maxSurge,
      parTime,
      ringCount,
      padCount,
      hazardCount,
      rivalCount,
      corkscrewAmp,
      corkscrewFreq,
      targetRings,
      targetNearMiss
    };
  }

  getSceneOptions() {
    const biome = this._getBiome();
    return {
      bg: biome.bg,
      fogColor: biome.fogColor,
      fogDensity: biome.fogDensity,
      skyColor: biome.skyColor,
      groundColor: biome.groundColor,
      sunColor: biome.sunColor,
      rimColor: biome.rimColor,
      far: 980,
      bloomStrength: 0.34,
      bloomThreshold: 0.96
    };
  }

  _getSpireCenter(z) {
    const s = Math.max(0, -z);
    const fade = Math.min(1, s / 180);
    const { corkscrewAmp, corkscrewFreq } = this.cfg;
    const phase = s * corkscrewFreq;
    return {
      x: Math.sin(phase) * corkscrewAmp * fade,
      y: (Math.cos(phase) - 1) * corkscrewAmp * 0.65 * fade
    };
  }

  _getSpireTangent(z) {
    const c1 = this._getSpireCenter(z);
    const c2 = this._getSpireCenter(z - 4);
    const dx = c2.x - c1.x;
    const dy = c2.y - c1.y;
    const dz = -4;
    const len = Math.hypot(dx, dy, dz) || 1;
    return { x: dx / len, y: dy / len, z: dz / len };
  }

  _createAntiGravCraft({ bodyColor = 0x6366f1, accentColor = 0x22d3ee, isBoss = false, scale = 1 } = {}) {
    const group = new THREE.Group();
    const hullMat = new THREE.MeshPhysicalMaterial({
      color: bodyColor,
      metalness: 0.68,
      roughness: 0.22,
      clearcoat: 0.92,
      clearcoatRoughness: 0.12
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.8,
      roughness: 0.35
    });
    const canopyMat = new THREE.MeshPhysicalMaterial({
      color: 0x091326,
      metalness: 0.2,
      roughness: 0.08,
      clearcoat: 1.0,
      emissive: accentColor,
      emissiveIntensity: 0.18
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: isBoss ? 1.4 : 0.95,
      roughness: 0.25,
      metalness: 0.4
    });

    // Central spine fuselage
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.46, 2.3, 6), hullMat);
    nose.rotation.x = -Math.PI / 2;
    nose.scale.set(1.25, 1, 0.52);
    nose.position.set(0, 0.14, -1.25);
    group.add(nose);

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 2.3), hullMat);
    body.position.set(0, 0.14, 0.25);
    group.add(body);

    // Tinted canopy
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 1.35), canopyMat);
    canopy.position.set(0, 0.40, -0.15);
    group.add(canopy);

    // Swept split wings
    const wingGeo = new THREE.BoxGeometry(1.45, 0.10, 0.95);
    const leftWing = new THREE.Mesh(wingGeo, hullMat);
    leftWing.position.set(-1.15, 0.08, 0.55);
    leftWing.rotation.y = 0.28;
    leftWing.rotation.z = -0.08;
    group.add(leftWing);

    const rightWing = new THREE.Mesh(wingGeo, hullMat);
    rightWing.position.set(1.15, 0.08, 0.55);
    rightWing.rotation.y = -0.28;
    rightWing.rotation.z = 0.08;
    group.add(rightWing);

    // Forward canards
    const canardGeo = new THREE.BoxGeometry(0.68, 0.07, 0.42);
    const leftCanard = new THREE.Mesh(canardGeo, accentMat);
    leftCanard.position.set(-0.68, 0.10, -1.1);
    leftCanard.rotation.y = 0.35;
    group.add(leftCanard);

    const rightCanard = new THREE.Mesh(canardGeo, accentMat);
    rightCanard.position.set(0.68, 0.10, -1.1);
    rightCanard.rotation.y = -0.35;
    group.add(rightCanard);

    // Lateral strafe-tilting thruster pods
    const podGeo = new THREE.CylinderGeometry(0.20, 0.24, 1.05, 8);
    podGeo.rotateX(Math.PI / 2);
    const leftPod = new THREE.Mesh(podGeo, darkMat);
    leftPod.position.set(-1.55, 0.04, 0.72);
    group.add(leftPod);

    const rightPod = new THREE.Mesh(podGeo, darkMat);
    rightPod.position.set(1.55, 0.04, 0.72);
    group.add(rightPod);

    // Ventral magnetic repulsor coil
    const repulsor = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.07, 8, 16), accentMat);
    repulsor.rotation.x = Math.PI / 2;
    repulsor.position.set(0, -0.14, 0.1);
    group.add(repulsor);

    // Twin exhaust plumes
    const plumeMat = new THREE.MeshBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const plumeGeo = new THREE.ConeGeometry(0.20, 1.4, 8);
    plumeGeo.rotateX(Math.PI / 2);
    plumeGeo.translate(0, 0, 0.7);
    const leftPlume = new THREE.Mesh(plumeGeo, plumeMat);
    leftPlume.position.set(-0.34, 0.14, 1.35);
    group.add(leftPlume);

    const rightPlume = new THREE.Mesh(plumeGeo, plumeMat);
    rightPlume.position.set(0.34, 0.14, 1.35);
    group.add(rightPlume);

    // Taillight / brake bar
    const brakeMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    const brakeBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.09, 0.08), brakeMat);
    brakeBar.position.set(0, 0.24, 1.41);
    group.add(brakeBar);

    if (isBoss) {
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.45, 1.6), accentMat);
      crest.position.set(0, 0.46, 0.6);
      group.add(crest);
    }

    group.scale.setScalar(scale);
    group.userData = {
      leftPod,
      rightPod,
      leftPlume,
      rightPlume,
      plumeMat,
      brakeMat,
      repulsor
    };
    return group;
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;

    // Replace default BaseThreeGame overlay HUD with RacingHud
    if (this.hud) {
      this.hud.destroy();
      this.hud = null;
    }

    this.cfg = this._getStageConfig();
    const { biome } = this.cfg;

    this.trackLength = this.cfg.trackLength;
    this.radius = 8.5;
    this.z = 0;
    this.angle = 0;
    this.angVel = 0;
    this.strafeTilt = 0;
    this.slipAngle = 0;
    this.speed = 0;
    this.plasma = 100;
    this.hull = 100;
    this.timeLeft = this.cfg.parTime;
    this.totalTime = this.cfg.parTime;
    this.raceTime = 0;
    this.countdown = 2.1;
    this.lastCdStep = 4;

    this.camIndex = 0;
    this.camShake = 0;
    this.driftCharge = 0;
    this.driftMult = 1;
    this.isDrifting = false;
    this.invertCooldown = 0;
    this.invertAnim = 0;
    this.invertDir = 1;

    this.ringsCleared = 0;
    this.nearMissCount = 0;
    this.tokens = 0;
    this.drafting = false;
    this.bannerTimer = 0;
    this.bannerMsg = '';
    this.sectorIdx = 0;

    // 1. Corkscrew Orbital Spire Hull
    const spireLen = this.trackLength + 320;
    const heightSegs = Math.min(360, Math.ceil(spireLen / 26));
    const spireGeo = new THREE.CylinderGeometry(this.radius, this.radius, spireLen, 28, heightSegs, true);
    spireGeo.rotateX(Math.PI / 2);
    spireGeo.translate(0, 0, -this.trackLength / 2);
    const sPos = spireGeo.attributes.position;
    for (let i = 0; i < sPos.count; i++) {
      const vz = sPos.getZ(i);
      const c = this._getSpireCenter(vz);
      sPos.setX(i, sPos.getX(i) + c.x);
      sPos.setY(i, sPos.getY(i) + c.y);
    }
    spireGeo.computeVertexNormals();

    const spireTex = createSurfaceTexture('cyber', 10, Math.round(spireLen / 22));
    const spireMat = new THREE.MeshStandardMaterial({
      map: spireTex,
      color: biome.spireTint,
      roughness: 0.32,
      metalness: 0.74
    });
    const spire = new THREE.Mesh(spireGeo, spireMat);
    scene.add(spire);

    // 2. Glowing Magnetic Lane Rails along the corkscrew
    const railMat = new THREE.MeshBasicMaterial({ color: biome.accent, transparent: true, opacity: 0.75 });
    const railPtsCount = Math.min(180, Math.ceil(this.trackLength / 50));
    for (let rIdx = 0; rIdx < 4; rIdx++) {
      const rAng = (rIdx * Math.PI) / 2;
      const pts = [];
      for (let j = 0; j <= railPtsCount; j++) {
        const rz = -(j / railPtsCount) * this.trackLength;
        const c = this._getSpireCenter(rz);
        pts.push(new THREE.Vector3(
          c.x + Math.sin(rAng) * (this.radius + 0.06),
          c.y + Math.cos(rAng) * (this.radius + 0.06),
          rz
        ));
      }
      const railGeo = new THREE.BufferGeometry().setFromPoints(pts);
      scene.add(new THREE.Line(railGeo, railMat));
    }

    // 3. Zero-G Rings (helical placement following corkscrew)
    this.rings = [];
    const ringGeo = new THREE.TorusGeometry(2.15, 0.19, 8, 20);
    const ringInnerGeo = new THREE.TorusGeometry(1.55, 0.06, 6, 16);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.35,
      roughness: 0.2
    });
    const ringInnerMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    for (let i = 1; i <= this.cfg.ringCount; i++) {
      const rz = -i * (this.trackLength / (this.cfg.ringCount + 1));
      const rAng = (i * 1.15 + this.level * 0.35) % (Math.PI * 2);
      const c = this._getSpireCenter(rz);
      const ringGroup = new THREE.Group();
      const outer = new THREE.Mesh(ringGeo, ringMat);
      const inner = new THREE.Mesh(ringInnerGeo, ringInnerMat);
      ringGroup.add(outer);
      ringGroup.add(inner);
      ringGroup.position.set(
        c.x + Math.sin(rAng) * (this.radius + 1.35),
        c.y + Math.cos(rAng) * (this.radius + 1.35),
        rz
      );
      ringGroup.rotation.z = -rAng;
      scene.add(ringGroup);
      this.rings.push({ mesh: ringGroup, inner, ang: rAng, z: rz, hit: false });
    }

    // 4. Chevron Plasma-Pad Boost Strips
    this.pads = [];
    const padGeo = new THREE.BoxGeometry(2.3, 0.14, 9.5);
    const padMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x22d3ee,
      emissiveIntensity: 1.4,
      roughness: 0.2
    });
    for (let i = 1; i <= this.cfg.padCount; i++) {
      const pz = -(i - 0.35) * (this.trackLength / (this.cfg.padCount + 0.5));
      const pAng = (i * 2.1 + 0.6) % (Math.PI * 2);
      const c = this._getSpireCenter(pz);
      const pad = new THREE.Mesh(padGeo, padMat);
      pad.position.set(
        c.x + Math.sin(pAng) * (this.radius + 0.08),
        c.y + Math.cos(pAng) * (this.radius + 0.08),
        pz
      );
      pad.rotation.z = -pAng;
      scene.add(pad);
      this.pads.push({ mesh: pad, ang: pAng, z: pz, cooldown: 0 });
    }

    // 5. Orbital Maintenance Drones / Hazards
    this.hazards = [];
    const hazBodyGeo = new THREE.OctahedronGeometry(1.15, 0);
    const hazRingGeo = new THREE.TorusGeometry(1.45, 0.1, 6, 12);
    const hazMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 1.1,
      metalness: 0.5,
      roughness: 0.3
    });
    const hazRingMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    for (let i = 1; i <= this.cfg.hazardCount; i++) {
      const hz = -160 - i * ((this.trackLength - 260) / (this.cfg.hazardCount + 1));
      const hAng = (i * 2.47 + this.level * 0.7) % (Math.PI * 2);
      const c = this._getSpireCenter(hz);
      const hGroup = new THREE.Group();
      hGroup.add(new THREE.Mesh(hazBodyGeo, hazMat));
      const hHalo = new THREE.Mesh(hazRingGeo, hazRingMat);
      hHalo.rotation.x = Math.PI / 2;
      hGroup.add(hHalo);
      hGroup.position.set(
        c.x + Math.sin(hAng) * (this.radius + 0.95),
        c.y + Math.cos(hAng) * (this.radius + 0.95),
        hz
      );
      hGroup.rotation.z = -hAng;
      scene.add(hGroup);
      this.hazards.push({
        mesh: hGroup,
        ang: hAng,
        baseAng: hAng,
        z: hz,
        orbitDir: (i % 2 === 0 ? 1 : -1) * (0.25 + (this.level * 0.015)),
        hit: false,
        nearMissed: false
      });
    }

    // 6. Sector Checkpoint Arches & Finish Summit Gantry
    const archGeo = new THREE.TorusGeometry(this.radius + 2.4, 0.36, 8, 32);
    const archMat = new THREE.MeshStandardMaterial({
      color: biome.accent,
      emissive: biome.accent,
      emissiveIntensity: 0.85,
      metalness: 0.7,
      roughness: 0.25
    });
    for (let s = 1; s <= 3; s++) {
      const sz = -(s / 4) * this.trackLength;
      const c = this._getSpireCenter(sz);
      const arch = new THREE.Mesh(archGeo, archMat);
      arch.position.set(c.x, c.y, sz);
      scene.add(arch);
    }

    // Summit Finish Gantry
    const fc = this._getSpireCenter(-this.trackLength);
    const finishGroup = new THREE.Group();
    const finishOuter = new THREE.Mesh(
      new THREE.TorusGeometry(this.radius + 3.2, 0.65, 10, 36),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 1.5, metalness: 0.8 })
    );
    const finishInner = new THREE.Mesh(
      new THREE.TorusGeometry(this.radius + 2.1, 0.25, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    finishGroup.add(finishOuter, finishInner);
    finishGroup.position.set(fc.x, fc.y, -this.trackLength);
    scene.add(finishGroup);
    this.finishGroup = finishGroup;

    // 7. Distant Planetary Horizon + Space-Elevator Counterweight Cables + Starfield
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(170, 28, 20),
      new THREE.MeshBasicMaterial({ color: biome.planetColor, fog: false })
    );
    planet.position.set(-140, -230, -this.trackLength * 0.55);
    scene.add(planet);

    const halo = new THREE.Mesh(
      new THREE.RingGeometry(172, 198, 40),
      new THREE.MeshBasicMaterial({ color: biome.haloColor, side: THREE.DoubleSide, transparent: true, opacity: 0.32, fog: false })
    );
    halo.position.copy(planet.position);
    halo.lookAt(0, 0, 0);
    scene.add(halo);

    // Space-elevator counterweight cables flanking the spire
    const cableMat = new THREE.MeshBasicMaterial({ color: biome.accent, transparent: true, opacity: 0.28 });
    for (const side of [-1, 1]) {
      const cable = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, spireLen, 6),
        cableMat
      );
      cable.rotation.x = Math.PI / 2;
      cable.position.set(side * 38, 12, -this.trackLength / 2);
      scene.add(cable);
    }

    // Circular-sprite Starfield
    const starGeo = new THREE.BufferGeometry();
    const starCount = 700;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 320;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 320;
      starPos[i * 3 + 2] = 60 - Math.random() * (this.trackLength + 300);
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({
      color: 0xe0f2fe,
      size: 1.4,
      map: getGlowSpriteTexture(),
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    })));

    // 8. Player Craft & Cockpit Rig
    this.player = this._createAntiGravCraft({
      bodyColor: 0x6366f1,
      accentColor: 0x22d3ee,
      isBoss: false,
      scale: 1
    });
    scene.add(this.player);

    this.cockpitRig = createCockpitRig(0x6366f1);
    this.cockpitRig.visible = false;
    scene.add(this.cockpitRig);

    // 9. AI Rivals / Boss Craft
    this.rivals = [];
    for (let i = 0; i < this.cfg.rivalCount; i++) {
      const isBoss = this.cfg.isBoss;
      const pal = isBoss ? { body: 0x991b1b, accent: 0xfacc15 } : RIVAL_COLORS[i % RIVAL_COLORS.length];
      const mesh = this._createAntiGravCraft({
        bodyColor: pal.body,
        accentColor: pal.accent,
        isBoss,
        scale: isBoss ? 1.28 : 0.96
      });
      scene.add(mesh);
      const startAng = ((i + 1) * (Math.PI * 2)) / (this.cfg.rivalCount + 1);
      const startZ = -18 - i * 14;
      const basePace = isBoss
        ? this.cfg.maxCruise * 0.99
        : this.cfg.maxCruise * (0.82 + (i % 4) * 0.045);
      this.rivals.push({
        mesh,
        ang: startAng,
        targetAng: startAng,
        z: startZ,
        speed: 0,
        basePace,
        isBoss,
        name: isBoss ? this.cfg.bossName : `ORB-${i + 1}`
      });
    }

    // 10. Racing Audio & RacingHud
    this.racingAudio = new RacingAudioEngine(this.sound, { vehicleClass: 'hyperloop' });
    this.racingHud = new RacingHud(this.canvas, {
      onCameraSwitch: () => this._cycleCamera(),
      onToggleMute: () => this.racingAudio?.toggleMute?.() ?? false,
      showMinimap: true
    });
    this._mountInvertButton();

    // Populate minimap spline along corkscrew spire
    const mapPts = [];
    for (let i = 0; i <= 40; i++) {
      const mz = -(i / 40) * this.trackLength;
      const mc = this._getSpireCenter(mz);
      mapPts.push({ x: mc.x, z: mz * 0.04 });
    }
    this.racingHud.setMinimapSpline(mapPts);

    camera.position.set(0, this.radius + 5, 10);
  }

  _mountInvertButton() {
    this._hudCleanups = [];
    const el = this.racingHud?.el;
    if (!el) return;
    const rightCol = el.querySelector('.rh-cam-btn')?.parentElement;
    if (rightCol) {
      const invBtn = document.createElement('button');
      invBtn.type = 'button';
      invBtn.textContent = 'INVERT [Q]';
      invBtn.style.cssText = 'background:rgba(14,32,54,0.92);color:#22d3ee;border:1px solid rgba(34,211,238,0.48);border-radius:8px;padding:6px 9px;min-height:40px;font-size:10px;font-weight:800;cursor:pointer;';
      const onInv = (e) => {
        e.preventDefault();
        this._triggerInvert(1);
      };
      invBtn.addEventListener('pointerdown', onInv);
      rightCol.appendChild(invBtn);
      this._hudCleanups.push(() => invBtn.removeEventListener('pointerdown', onInv));
    }
  }

  _cycleCamera() {
    this.camIndex = (this.camIndex + 1) % CAMERA_MODES.length;
    this._showBanner(`CAMERA: ${CAMERA_MODES[this.camIndex]}`, 1.1);
  }

  _showBanner(msg, dur = 1.6) {
    this.bannerMsg = msg;
    this.bannerTimer = dur;
  }

  _triggerInvert(dir = 1) {
    if (this.invertCooldown > 0 || this.countdown > 0) return;
    this.invertCooldown = 1.15;
    this.invertAnim = 0.28;
    this.invertDir = dir;
    this.racingAudio?.playShift?.();
    this.fx3d?.spawn(this.player.position.x, this.player.position.y, this.z, {
      count: 14,
      color: '#22d3ee',
      speed: 10,
      gravity: 0
    });
  }

  update(dt) {
    const t = this.racingHud?.touch || {};

    if (this.input.consumePress('KeyC')) this._cycleCamera();
    if (this.input.consumePress('KeyQ')) this._triggerInvert(-1);
    if (this.input.consumePress('KeyE')) this._triggerInvert(1);

    if (this.bannerTimer > 0) this.bannerTimer = Math.max(0, this.bannerTimer - dt);
    if (this.camShake > 0) this.camShake = Math.max(0, this.camShake - dt * 2.5);
    if (this.invertCooldown > 0) this.invertCooldown = Math.max(0, this.invertCooldown - dt);

    // 3-2-1-ORBIT Countdown
    if (this.countdown > 0) {
      this.countdown -= dt;
      const step = Math.ceil(this.countdown / 0.7);
      if (step !== this.lastCdStep && step >= 1 && step <= 3) {
        this.lastCdStep = step;
        this.racingAudio?.playTone(440 + (3 - step) * 110, 440, 0.09, 'triangle', 0.2);
      }
      if (this.countdown <= 0) {
        this.countdown = 0;
        this.racingAudio?.start();
        this.racingAudio?.playCheckpoint?.();
        this._showBanner(this.cfg.isBoss ? `BOSS DUEL: ${this.cfg.bossName}!` : `STAGE ${this.cfg.lvl}: ${this.cfg.mode.replace('_', ' ')}`, 2.0);
        this.speed = 38;
      }
      this._syncTransforms(dt, false, false, false, 0);
      return;
    }

    if (!this.racingAudio?.started) this.racingAudio?.start();

    this.raceTime += dt;
    this.timeLeft -= dt;

    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']) || Boolean(t.up);
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']) || Boolean(t.down);
    const boostKey = this.input.anyDown(['ShiftLeft', 'ShiftRight']) || Boolean(t.nitro);
    const boost = boostKey && this.plasma > 4;
    const driftKey = this.input.anyDown(['Space']) || Boolean(t.drift);
    const strafe = (this.input.anyDown(['KeyD', 'ArrowRight']) || t.right ? 1 : 0) -
                   (this.input.anyDown(['KeyA', 'ArrowLeft']) || t.left ? 1 : 0);

    // Mag-Drift state & Drift-Release Mini-Turbo
    const wasDrifting = this.isDrifting;
    this.isDrifting = driftKey && this.speed > 28;
    if (this.isDrifting) {
      this.driftCharge += dt;
      this.driftMult = Math.min(3.0, 1 + this.driftCharge * 0.9);
      this.slipAngle = THREE.MathUtils.lerp(this.slipAngle, strafe * 0.42, dt * 8);
      if (Math.random() < 0.6) {
        this.fx3d?.spawn(this.player.position.x, this.player.position.y, this.z + 1.2, {
          count: 2,
          color: '#facc15',
          speed: 5,
          gravity: 0
        });
      }
    } else {
      if (wasDrifting && this.driftCharge > 0.55) {
        const bonusSpd = Math.min(18, 8 + this.driftCharge * 6);
        this.speed = Math.min(this.cfg.maxSurge, this.speed + bonusSpd);
        this.plasma = Math.min(100, this.plasma + 14);
        this.racingAudio?.playPickup?.();
        this._showBanner(`MAG-TURBO +${Math.round(bonusSpd * 3.6)} KM/H`, 0.9);
      }
      this.driftCharge = 0;
      this.driftMult = 1;
      this.slipAngle = THREE.MathUtils.lerp(this.slipAngle, 0, dt * 10);
    }

    // Longitudinal Speed & Plasma Economy
    if (boost) {
      this.speed = Math.min(this.cfg.maxBoost, this.speed + 68 * dt);
      this.plasma = Math.max(0, this.plasma - 26 * dt);
      this.fx3d?.spawn(this.player.position.x, this.player.position.y, this.z + 2.0, {
        count: 3,
        color: '#22d3ee',
        speed: 9,
        gravity: 0
      });
    } else if (throttle) {
      this.speed = Math.min(this.cfg.maxCruise, this.speed + 44 * dt);
      this.plasma = Math.min(100, this.plasma + 7.5 * dt);
    } else if (brake) {
      this.speed = Math.max(18, this.speed - 78 * dt);
    } else {
      // Gentle auto-cruise coasting so mobile players can steer effortlessly
      const coastFloor = Math.max(42, this.cfg.maxCruise * 0.55);
      if (this.speed > coastFloor) {
        this.speed = Math.max(coastFloor, this.speed - 14 * dt);
      } else {
        this.speed = Math.min(coastFloor, this.speed + 24 * dt);
      }
      this.plasma = Math.min(100, this.plasma + 9.5 * dt);
    }

    // Angular Momentum around 360-degree spire
    const angAccel = this.isDrifting ? 11.5 : 8.2;
    const maxAngVel = this.isDrifting ? 3.3 : 2.35;
    if (strafe !== 0) {
      this.angVel = THREE.MathUtils.clamp(this.angVel + strafe * angAccel * dt, -maxAngVel, maxAngVel);
    } else {
      this.angVel *= Math.exp(-5.4 * dt);
    }
    this.angle += this.angVel * dt;
    this.strafeTilt = THREE.MathUtils.lerp(this.strafeTilt, strafe * 0.24, dt * 9);

    // Polarity 180° Snap-Inversion animation
    let invertHop = 0;
    if (this.invertAnim > 0) {
      const stepDt = Math.min(this.invertAnim, dt);
      this.angle += (Math.PI / 0.28) * stepDt * this.invertDir;
      this.invertAnim -= stepDt;
      const prog = 1 - this.invertAnim / 0.28;
      invertHop = Math.sin(prog * Math.PI) * 2.1;
    }

    this.z -= this.speed * dt;

    // Sector milestone notifications
    const newSector = Math.min(3, Math.floor((Math.abs(this.z) / this.trackLength) * 4));
    if (newSector > this.sectorIdx && newSector < 4) {
      this.sectorIdx = newSector;
      this.racingAudio?.playCheckpoint?.();
      this._showBanner(`SECTOR ${newSector} CLEARED`, 1.2);
    }

    // Zero-G Rings
    const px = this.player.position.x;
    const py = this.player.position.y;
    for (const rg of this.rings) {
      if (!rg.hit) {
        rg.inner.rotation.z += dt * 2.8;
        if (Math.abs(rg.z - this.z) < 4.2) {
          const diff = Math.abs(Math.atan2(Math.sin(rg.ang - this.angle), Math.cos(rg.ang - this.angle)));
          if (diff < 0.38) {
            rg.hit = true;
            rg.mesh.visible = false;
            this.ringsCleared++;
            this.tokens++;
            this.plasma = Math.min(100, this.plasma + 24);
            this.speed = Math.min(this.cfg.maxSurge, this.speed + 18);
            this.fx3d?.spawn(px, py, this.z, { count: 18, color: '#38bdf8', speed: 12, gravity: 0 });
            this.racingAudio?.playPickup?.();
            if (this.sound?.score) this.sound.score();
          }
        }
      }
    }

    // Chevron Plasma Pads
    for (const pd of this.pads) {
      if (pd.cooldown > 0) pd.cooldown -= dt;
      if (pd.cooldown <= 0 && Math.abs(pd.z - this.z) < 5.5) {
        const diff = Math.abs(Math.atan2(Math.sin(pd.ang - this.angle), Math.cos(pd.ang - this.angle)));
        if (diff < 0.30) {
          pd.cooldown = 1.5;
          this.speed = Math.min(this.cfg.maxSurge, this.speed + 22);
          this.plasma = Math.min(100, this.plasma + 16);
          this.fx3d?.spawn(px, py, this.z, { count: 12, color: '#22d3ee', speed: 10, gravity: 0 });
          this.racingAudio?.playCheckpoint?.();
        }
      }
    }

    // Orbital Maintenance Drones (Collisions & Near-Misses)
    for (const hz of this.hazards) {
      hz.ang += hz.orbitDir * dt;
      hz.mesh.rotation.y += dt * 2.6;
      const hc = this._getSpireCenter(hz.z);
      hz.mesh.position.set(
        hc.x + Math.sin(hz.ang) * (this.radius + 0.95),
        hc.y + Math.cos(hz.ang) * (this.radius + 0.95),
        hz.z
      );
      hz.mesh.rotation.z = -hz.ang;

      const zDiff = Math.abs(hz.z - this.z);
      if (zDiff < 3.6 && !hz.hit) {
        const diff = Math.abs(Math.atan2(Math.sin(hz.ang - this.angle), Math.cos(hz.ang - this.angle)));
        if (diff < 0.21 && zDiff < 2.4 && invertHop < 0.9) {
          hz.hit = true;
          hz.mesh.visible = false;
          const dmg = 14 + Math.floor(this.level * 0.35);
          this.hull = Math.max(0, this.hull - dmg);
          this.speed = Math.max(24, this.speed * 0.62);
          this.camShake = 0.65;
          this.fx3d?.spawn(px, py, this.z, { count: 22, color: '#ef4444', speed: 14, gravity: 0 });
          this.racingAudio?.playCrash?.();
          this._showBanner(`HULL IMPACT -${dmg}%`, 1.1);
        } else if (!hz.nearMissed && diff < 0.44 && this.speed > 55) {
          hz.nearMissed = true;
          this.nearMissCount++;
          this.plasma = Math.min(100, this.plasma + 12);
          this.fx3d?.spawn(px, py, this.z, { count: 8, color: '#facc15', speed: 8, gravity: 0 });
          this.racingAudio?.playPickup?.();
        }
      }
    }

    // AI Rivals & Slipstream Drafting
    this.drafting = false;
    for (const rv of this.rivals) {
      const gap = rv.z - this.z; // negative means rival is ahead
      const rubber = rv.isBoss
        ? THREE.MathUtils.clamp(gap * 0.08, -10, 18)
        : THREE.MathUtils.clamp(gap * 0.06, -12, 14);
      const targetSpd = Math.min(this.cfg.maxBoost * 0.98, rv.basePace + rubber);
      rv.speed = THREE.MathUtils.lerp(rv.speed, targetSpd, dt * 1.8);
      rv.z -= rv.speed * dt;

      if (Math.random() < dt * 0.8) {
        rv.targetAng += (Math.random() - 0.5) * 1.6;
      }
      rv.ang = THREE.MathUtils.lerp(rv.ang, rv.targetAng, dt * 1.6);

      const rc = this._getSpireCenter(rv.z);
      const rr = this.radius + 0.68;
      rv.mesh.position.set(rc.x + Math.sin(rv.ang) * rr, rc.y + Math.cos(rv.ang) * rr, rv.z);
      rv.mesh.rotation.z = -rv.ang;

      // Drafting check
      const angDiff = Math.abs(Math.atan2(Math.sin(rv.ang - this.angle), Math.cos(rv.ang - this.angle)));
      const aheadDist = this.z - rv.z;
      if (aheadDist > 4 && aheadDist < 24 && angDiff < 0.28) {
        this.drafting = true;
        this.plasma = Math.min(100, this.plasma + 14 * dt);
        this.speed = Math.min(this.cfg.maxSurge, this.speed + 12 * dt);
      }

      // Rival bump
      if (Math.abs(rv.z - this.z) < 2.6 && angDiff < 0.19) {
        const push = Math.sin(this.angle - rv.ang) >= 0 ? 1 : -1;
        this.angVel += push * 1.6;
        rv.targetAng -= push * 0.35;
        this.hull = Math.max(0, this.hull - 4 * dt * 10);
        this.camShake = Math.max(this.camShake, 0.25);
      }
    }

    this._syncTransforms(dt, boost, brake, throttle, invertHop, strafe);

    // Audio update
    this.racingAudio?.update({
      speedRatio: THREE.MathUtils.clamp(this.speed / this.cfg.maxBoost, 0, 1),
      rpmRatio: THREE.MathUtils.clamp((this.speed - 20) / (this.cfg.maxBoost - 20), 0.12, 1),
      braking: brake,
      drifting: this.isDrifting,
      boosting: boost
    });

    // Score
    const distScore = Math.abs(this.z) * 0.55;
    const bonusScore = this.ringsCleared * 160 + this.nearMissCount * 120;
    this.reportScore(distScore + bonusScore);

    // Win / Fail checks
    if (this.hull <= 0 || this.timeLeft <= 0) {
      this.failGame();
      return;
    }

    if (Math.abs(this.z) >= this.trackLength) {
      const rank = this._getPlayerRank();
      const objOk = this._checkStageObjective(rank);
      if (objOk) {
        this.racingAudio?.playVictory?.();
        const stars = rank === 1 && this.timeLeft > 14 ? 3 : (rank <= 2 ? 2 : 1);
        this.finishStage(stars);
      } else {
        this.failGame();
      }
    }
  }

  _getPlayerRank() {
    let rank = 1;
    for (const rv of this.rivals) {
      if (rv.z < this.z) rank++;
    }
    return rank;
  }

  _checkStageObjective(rank) {
    switch (this.cfg.mode) {
      case 'BOSS_DUEL':
        return rank === 1;
      case 'RING_CHAIN':
        return this.ringsCleared >= this.cfg.targetRings;
      case 'NEAR_MISS_RUSH':
        return this.nearMissCount >= this.cfg.targetNearMiss;
      case 'TIME_ATTACK':
        return this.timeLeft >= 10;
      case 'MAG_SURVIVAL':
        return this.hull >= 35;
      case 'SPRINT':
      default:
        return rank <= 3;
    }
  }

  _syncTransforms(dt, boost, brake, throttle, invertHop = 0, strafe = 0) {
    const c = this._getSpireCenter(this.z);
    const tang = this._getSpireTangent(this.z);
    const r = this.radius + 0.68 + invertHop + Math.sin(this.raceTime * 9) * 0.04;
    const px = c.x + Math.sin(this.angle) * r;
    const py = c.y + Math.cos(this.angle) * r;

    this.player.position.set(px, py, this.z);
    this.player.rotation.z = -this.angle - this.strafeTilt + this.slipAngle;
    this.player.rotation.x = tang.y * 0.6;
    this.player.rotation.y = -tang.x * 0.6;

    // Animate craft pods, plumes & brakes
    const ud = this.player.userData;
    if (ud?.leftPod) {
      ud.leftPod.rotation.z = THREE.MathUtils.lerp(ud.leftPod.rotation.z, strafe * 0.35, dt * 10);
      ud.rightPod.rotation.z = THREE.MathUtils.lerp(ud.rightPod.rotation.z, strafe * 0.35, dt * 10);
      const plumeScale = boost ? 1.85 : (throttle ? 1.15 : 0.65);
      ud.leftPlume.scale.set(1, 1, plumeScale + Math.random() * 0.15);
      ud.rightPlume.scale.set(1, 1, plumeScale + Math.random() * 0.15);
      ud.plumeMat.color.setHex(boost ? 0x38bdf8 : 0x22d3ee);
      ud.brakeMat.color.setHex(brake ? 0xff2244 : 0x991b1b);
    }

    // Camera modes
    const camMode = CAMERA_MODES[this.camIndex];
    const cam = this.ctx3d.camera;
    const targetFov = boost ? 80 : (this.drafting ? 72 : 64);
    cam.fov = THREE.MathUtils.lerp(cam.fov, targetFov, dt * 6);
    cam.updateProjectionMatrix();

    const shakeX = this.camShake > 0 ? (Math.random() - 0.5) * this.camShake * 0.8 : 0;
    const shakeY = this.camShake > 0 ? (Math.random() - 0.5) * this.camShake * 0.8 : 0;

    if (camMode === 'COCKPIT') {
      this.player.visible = false;
      this.cockpitRig.visible = true;
      const cr = this.radius + 1.05 + invertHop;
      const cx = c.x + Math.sin(this.angle) * cr;
      const cy = c.y + Math.cos(this.angle) * cr;
      cam.position.set(cx + shakeX, cy + shakeY, this.z - 0.2);
      cam.up.set(Math.sin(this.angle), Math.cos(this.angle), 0);
      const lookC = this._getSpireCenter(this.z - 28);
      cam.lookAt(
        lookC.x + Math.sin(this.angle) * (this.radius + 1.0),
        lookC.y + Math.cos(this.angle) * (this.radius + 1.0),
        this.z - 28
      );
      this.cockpitRig.position.copy(cam.position);
      this.cockpitRig.quaternion.copy(cam.quaternion);
    } else {
      this.player.visible = true;
      this.cockpitRig.visible = false;
      const isFar = camMode === 'FAR';
      const camR = this.radius + (isFar ? 8.2 : 4.9) + invertHop * 0.4;
      const camBack = isFar ? 16.5 : 9.6;
      const camC = this._getSpireCenter(this.z + camBack);
      cam.position.set(
        camC.x + Math.sin(this.angle) * camR + shakeX,
        camC.y + Math.cos(this.angle) * camR + shakeY,
        this.z + camBack
      );
      cam.up.set(Math.sin(this.angle), Math.cos(this.angle), 0);
      const lookC = this._getSpireCenter(this.z - 20);
      cam.lookAt(
        lookC.x + Math.sin(this.angle) * (this.radius + 1.1),
        lookC.y + Math.cos(this.angle) * (this.radius + 1.1),
        this.z - 20
      );
    }
  }

  _getObjectiveLabel() {
    switch (this.cfg.mode) {
      case 'BOSS_DUEL': {
        const boss = this.rivals[0];
        const diffM = boss ? Math.round(boss.z - this.z) : 0;
        return `DUEL ${this.cfg.bossName}: ${diffM <= 0 ? `BEHIND ${Math.abs(diffM)}m` : `AHEAD +${diffM}m`}`;
      }
      case 'RING_CHAIN':
        return `ZERO-G RINGS: ${this.ringsCleared}/${this.cfg.targetRings}`;
      case 'NEAR_MISS_RUSH':
        return `NEAR MISSES: ${this.nearMissCount}/${this.cfg.targetNearMiss}`;
      case 'TIME_ATTACK':
        return `PAR BUFFER: ${Math.max(0, this.timeLeft - 10).toFixed(1)}s`;
      case 'MAG_SURVIVAL':
        return `HULL TARGET: ${Math.round(this.hull)}% (MIN 35%)`;
      case 'SPRINT':
      default:
        return `FINISH TOP 3 • RINGS: ${this.ringsCleared}/${this.cfg.ringCount}`;
    }
  }

  renderHud() {
    if (!this.racingHud) return;
    const progress = THREE.MathUtils.clamp(Math.abs(this.z) / this.trackLength, 0, 1);
    const rank = this._getPlayerRank();
    const totalRacers = this.rivals.length + 1;
    const ord = rank === 1 ? '1st' : (rank === 2 ? '2nd' : (rank === 3 ? '3rd' : `${rank}th`));

    let countdownText = '';
    let countdownColor = '#ffc94a';
    if (this.countdown > 0) {
      const step = Math.ceil(this.countdown / 0.7);
      countdownText = step >= 1 ? String(step) : 'ORBIT!';
      countdownColor = step >= 1 ? '#ffc94a' : '#22d3ee';
    }

    const banner = this.paused
      ? 'PAUSED — PRESS P TO RESUME'
      : (this.bannerTimer > 0 ? this.bannerMsg : '');

    const pc = this._getSpireCenter(this.z);
    const rivalXZs = this.rivals.map((rv) => {
      const rc = this._getSpireCenter(rv.z);
      return { x: rc.x, z: rv.z * 0.04 };
    });

    this.racingHud.update({
      zone: this.cfg.biome.name,
      stageLabel: `STAGE ${this.cfg.lvl} / 30 • ${this.cfg.mode.replace(/_/g, ' ')}`,
      posText: `${ord} / ${totalRacers}`,
      gapText: this.drafting ? 'SLIPSTREAM' : (rank === 1 ? 'P1 LEAD' : `${Math.round((1 - progress) * this.trackLength)}m LEFT`),
      timeLeft: this.timeLeft,
      metaText: `${this.cfg.biome.weather} • ${Math.round(progress * 100)}% CLIMB`,
      progress,
      objectiveText: this._getObjectiveLabel(),
      speedKmh: this.speed * 3.6,
      rpmRatio: THREE.MathUtils.clamp(this.speed / this.cfg.maxBoost, 0.08, 1),
      gear: this.speed > this.cfg.maxCruise ? 'OV' : String(Math.min(6, Math.max(1, Math.ceil(this.speed / 24)))),
      nitro: this.plasma,
      tokens: this.tokens,
      camName: CAMERA_MODES[this.camIndex],
      hp: this.hull,
      driftScore: this.isDrifting ? this.driftCharge * 100 : 0,
      driftMult: this.driftMult,
      countdownText,
      countdownColor,
      banner,
      playerXZ: { x: pc.x, z: this.z * 0.04 },
      rivalXZs
    });
  }

  teardownScene() {
    for (const fn of (this._hudCleanups || [])) fn();
    this._hudCleanups = [];
    this.racingAudio?.stop();
    this.racingAudio = null;
    this.racingHud?.destroy();
    this.racingHud = null;
    super.teardownScene();
  }
}

export default GravityRacersOrbitalSpire;
