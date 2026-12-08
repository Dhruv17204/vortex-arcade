import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createRoadTexture, createSurfaceTexture } from '../shared/v2/three-kit.js';
import { SplineTrack, createStageSplinePoints } from '../shared/v2/racing-spline.js';
import { RacingHud } from '../shared/v2/racing-hud.js';
import { RacingAudioEngine } from '../shared/v2/racing-audio.js';
import { buildCitySkyline, createWeatherSystem } from '../shared/v2/aaa-3d-assets.js';

const BIOMES = [
  {
    name: 'NEON RAIN SPIRE',
    bg: 0x050214,
    fogColor: 0x1e1b4b,
    fogDensity: 0.0072,
    skyColor: 0x818cf8,
    groundColor: 0x0f172a,
    sunColor: 0x38bdf8,
    accent: 0x22d3ee,
    railHex: 0x22d3ee,
    archHex: 0x38bdf8,
    rain: true
  },
  {
    name: 'VIOLET MAG-VIADUCT',
    bg: 0x0c031c,
    fogColor: 0x2e1065,
    fogDensity: 0.0068,
    skyColor: 0xc084fc,
    groundColor: 0x130926,
    sunColor: 0xe879f9,
    accent: 0xa855f7,
    railHex: 0x38bdf8,
    archHex: 0xc084fc,
    rain: false
  },
  {
    name: 'REACTOR CORE LOOP',
    bg: 0x120509,
    fogColor: 0x450a1a,
    fogDensity: 0.007,
    skyColor: 0xfb7185,
    groundColor: 0x1a080e,
    sunColor: 0xf43f5e,
    accent: 0xf43f5e,
    railHex: 0x22d3ee,
    archHex: 0xf43f5e,
    rain: false
  },
  {
    name: 'TYPHOON SKYBRIDGE',
    bg: 0x03111c,
    fogColor: 0x083344,
    fogDensity: 0.0076,
    skyColor: 0x22d3ee,
    groundColor: 0x061926,
    sunColor: 0x67e8f9,
    accent: 0x06b6d4,
    railHex: 0x67e8f9,
    archHex: 0x22d3ee,
    rain: true
  },
  {
    name: 'ORBITAL HYPER-APEX',
    bg: 0x050816,
    fogColor: 0x172554,
    fogDensity: 0.0062,
    skyColor: 0x93c5fd,
    groundColor: 0x090f24,
    sunColor: 0xfacc15,
    accent: 0xfacc15,
    railHex: 0x38bdf8,
    archHex: 0xfacc15,
    rain: false
  }
];

const BOSS_ROSTER = [
  { name: 'VORTEX-01', body: 0xf43f5e, accent: 0xfacc15 },
  { name: 'CHROME VALKYRIE', body: 0xe2e8f0, accent: 0xa855f7 },
  { name: 'REACTOR PHANTOM', body: 0xf97316, accent: 0x22d3ee },
  { name: 'TYPHOON APEX', body: 0x06b6d4, accent: 0xf43f5e },
  { name: 'SOLAR SOVEREIGN', body: 0xfacc15, accent: 0xef4444 },
  { name: 'OMEGA HYPERION', body: 0xc084fc, accent: 0x38bdf8 }
];

const CAM_MODES = ['CHASE', 'COCKPIT', 'FAR'];
const RAIL_LANES = [-5.2, 0, 5.2];

export class NeonVelocityHyperloop extends BaseThreeGame {
  getControls() {
    return 'W/Up: Gas • S/Down: Brake • A/D: Steer • Space: Air-Brake Drift • Shift: Overdrive • C: Cam • P: Pause';
  }

  _getBiome() {
    const lvl = Math.max(1, Math.min(30, this.level || 1));
    const idx = Math.floor((lvl - 1) / 6) % BIOMES.length;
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
      sunColor: b.sunColor
    };
  }

  _buildStageConfig(lvl) {
    const isBoss = lvl % 5 === 0;
    const trackLength = 2400 + lvl * 225;
    const parTime = Math.round(trackLength / 76 + Math.max(12, 26 - lvl * 0.45));
    const objectiveTypes = ['SPRINT', 'CHAIN_TRIAL', 'NEAR_MISS', 'TIME_ATTACK', 'SHIELD_SURVIVAL'];
    const objective = isBoss ? 'BOSS_DUEL' : objectiveTypes[(lvl - 1) % objectiveTypes.length];

    const targetChain = 4 + Math.floor(lvl * 0.3);
    const targetNearMiss = 3 + Math.floor(lvl * 0.25);
    const rivalCount = isBoss ? 1 : Math.min(6, 3 + Math.floor(lvl / 7));
    const trafficCount = Math.min(36, 10 + Math.floor(lvl * 0.85));
    const padCount = Math.min(34, 18 + Math.floor(lvl * 0.5));
    const railGapRatio = lvl <= 3 ? 0 : Math.min(0.45, (lvl - 3) * 0.018);

    let objLabel = '';
    if (objective === 'BOSS_DUEL') {
      const boss = BOSS_ROSTER[(lvl / 5 - 1) % BOSS_ROSTER.length];
      objLabel = `DEFEAT BOSS: ${boss.name}`;
    } else if (objective === 'SPRINT') {
      objLabel = 'FINISH TOP 3 IN MAG-TUBE';
    } else if (objective === 'CHAIN_TRIAL') {
      objLabel = `HIT ${targetChain} BOOST PADS`;
    } else if (objective === 'NEAR_MISS') {
      objLabel = `SCORE ${targetNearMiss} NEAR MISSES`;
    } else if (objective === 'TIME_ATTACK') {
      objLabel = 'FINISH WITH >= 12.0s LEFT';
    } else {
      objLabel = 'FINISH WITH >= 45% SHIELD';
    }

    return {
      lvl,
      isBoss,
      trackLength,
      parTime,
      objective,
      objLabel,
      targetChain,
      targetNearMiss,
      rivalCount,
      trafficCount,
      padCount,
      railGapRatio
    };
  }

  _createHoverPodMesh({ bodyColor = 0x38bdf8, accentColor = 0xf43f5e, isBoss = false, withShield = false } = {}) {
    const group = new THREE.Group();
    const scale = isBoss ? 1.18 : 1.0;

    const bodyMat = new THREE.MeshStandardMaterial({
      color: bodyColor,
      metalness: 0.78,
      roughness: 0.22
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.65,
      roughness: 0.4
    });
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0x082f49,
      emissive: accentColor,
      emissiveIntensity: 0.28,
      metalness: 0.9,
      roughness: 0.1
    });
    const glowMat = new THREE.MeshBasicMaterial({ color: accentColor });

    // Main sculpted fuselage
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.46, 3.8), bodyMat);
    hull.position.set(0, 0.36, 0);
    group.add(hull);

    // Tapered nose cone
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.32, 1.35), bodyMat);
    nose.position.set(0, 0.3, -2.25);
    nose.rotation.x = 0.08;
    group.add(nose);

    const noseTip = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 0.65), glowMat);
    noseTip.position.set(0, 0.25, -2.95);
    group.add(noseTip);

    // Tinted glass canopy
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.34, 1.55), canopyMat);
    canopy.position.set(0, 0.66, -0.3);
    group.add(canopy);

    // Side turbine pods
    for (const sx of [-1, 1]) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.38, 2.7), darkMat);
      pod.position.set(sx * 1.05, 0.32, 0.2);
      group.add(pod);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 2.5), glowMat);
      trim.position.set(sx * 1.35, 0.36, 0.2);
      group.add(trim);
    }

    // Articulated air-brake flaps (flare open on Space/Drift)
    const flaps = [];
    for (const sx of [-1, 1]) {
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.72), glowMat);
      flap.position.set(sx * 0.78, 0.64, 1.45);
      group.add(flap);
      flaps.push(flap);
    }

    // Dual exhaust thruster flames
    const flames = [];
    for (const sx of [-0.52, 0.52]) {
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 1.35, 8),
        new THREE.MeshBasicMaterial({ color: accentColor, transparent: true, opacity: 0.88 })
      );
      flame.rotation.x = Math.PI / 2;
      flame.position.set(sx, 0.34, 2.45);
      group.add(flame);
      flames.push(flame);
    }

    // Headlight beam emitters
    for (const sx of [-0.55, 0.55]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.12), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
      hl.position.set(sx, 0.32, -2.55);
      group.add(hl);
    }

    let shieldMesh = null;
    if (withShield) {
      shieldMesh = new THREE.Mesh(
        new THREE.IcosahedronGeometry(2.15, 1),
        new THREE.MeshBasicMaterial({
          color: 0x22d3ee,
          wireframe: true,
          transparent: true,
          opacity: 0.0
        })
      );
      shieldMesh.position.set(0, 0.48, 0);
      group.add(shieldMesh);
    }

    group.scale.setScalar(scale);
    group.userData = { flaps, flames, shieldMesh };
    return group;
  }

  _buildMagTubeTrack(scene, biome, cfg) {
    const N = this.spline.segments;
    const hw = this.spline.roadWidth * 0.5;
    const pos = [];
    const nrm = [];
    const uv = [];
    const idx = [];

    for (let i = 0; i <= N; i++) {
      const s = this.spline.samples[i];
      const bank = THREE.MathUtils.clamp(-s.curvature * 0.14, -0.16, 0.16);
      const rightTilted = s.right.clone();
      rightTilted.y += bank;
      rightTilted.normalize();

      const pL = s.pos.clone().addScaledVector(rightTilted, -hw);
      const pR = s.pos.clone().addScaledVector(rightTilted, hw);
      const upVec = new THREE.Vector3().crossVectors(rightTilted, s.tangent).normalize();

      pos.push(pL.x, pL.y, pL.z, pR.x, pR.y, pR.z);
      nrm.push(upVec.x, upVec.y, upVec.z, upVec.x, upVec.y, upVec.z);
      const vCoord = (i / N) * (this.spline.totalLength / 7.5);
      uv.push(0, vCoord, 1, vCoord);

      if (i < N) {
        const b = i * 2;
        idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }

    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    roadGeo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    roadGeo.setIndex(idx);

    const roadTex = createRoadTexture({
      asphalt: '#090d1f',
      edge: `#${biome.railHex.toString(16).padStart(6, '0')}`,
      dash: `#${biome.accent.toString(16).padStart(6, '0')}`,
      lanes: 3,
      repeatY: Math.round(this.spline.totalLength / 20)
    });
    const roadMesh = new THREE.Mesh(
      roadGeo,
      new THREE.MeshStandardMaterial({
        map: roadTex,
        roughness: 0.22,
        metalness: 0.65
      })
    );
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    // Side magnetic guardrails
    const buildSideRail = (latOffset, colorHex) => {
      const rPos = [];
      const rIdx = [];
      for (let i = 0; i <= N; i++) {
        const s = this.spline.samples[i];
        const base = s.pos.clone().addScaledVector(s.right, latOffset);
        rPos.push(base.x, base.y + 0.05, base.z, base.x, base.y + 0.65, base.z);
        if (i < N) {
          const b = i * 2;
          rIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
      g.setIndex(rIdx);
      g.computeVertexNormals();
      const m = new THREE.Mesh(
        g,
        new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
      );
      scene.add(m);
    };
    buildSideRail(-hw - 0.15, biome.railHex);
    buildSideRail(hw + 0.15, biome.accent);

    // 3 Segmented Cyan Energy Rails
    this.railSegments = [];
    const railMat = new THREE.MeshBasicMaterial({ color: biome.railHex });
    const segLen = 55;
    for (let laneIdx = 0; laneIdx < RAIL_LANES.length; laneIdx++) {
      const rx = RAIL_LANES[laneIdx];
      for (let sDist = 20; sDist < this.spline.totalLength - 40; sDist += segLen) {
        const hash = Math.abs(Math.sin((sDist * 0.017) + laneIdx * 2.1 + cfg.lvl * 0.7));
        if (hash < cfg.railGapRatio) continue;
        const sEnd = Math.min(this.spline.totalLength - 20, sDist + segLen - 4);
        const mid = (sDist + sEnd) * 0.5;
        const samp = this.spline.sampleAt(mid);
        const railGeo = new THREE.BoxGeometry(0.46, 0.09, sEnd - sDist);
        const railMesh = new THREE.Mesh(railGeo, railMat);
        railMesh.position.copy(samp.pos).addScaledVector(samp.right, rx);
        railMesh.position.y += 0.08;
        railMesh.lookAt(railMesh.position.clone().add(samp.tangent));
        scene.add(railMesh);
        this.railSegments.push({ laneX: rx, sStart: sDist, sEnd });
      }
    }

    // Overhead Mag-Tube Ring Arches & Skyway Pylons
    const archMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: biome.archHex,
      emissiveIntensity: 0.65,
      metalness: 0.7,
      roughness: 0.25
    });
    const archGeo = new THREE.TorusGeometry(hw + 1.6, 0.34, 8, 20, Math.PI);
    const pylonGeo = new THREE.BoxGeometry(1.1, 24, 1.1);
    const pylonMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6, roughness: 0.5 });

    for (let sDist = 45; sDist < this.spline.totalLength - 30; sDist += 95) {
      const samp = this.spline.sampleAt(sDist);
      const arch = new THREE.Mesh(archGeo, archMat);
      arch.position.copy(samp.pos);
      arch.lookAt(samp.pos.clone().add(samp.tangent));
      scene.add(arch);

      if (Math.floor(sDist / 95) % 2 === 0) {
        for (const sx of [-hw + 1, hw - 1]) {
          const py = new THREE.Mesh(pylonGeo, pylonMat);
          py.position.copy(samp.pos).addScaledVector(samp.right, sx);
          py.position.y -= 12.2;
          scene.add(py);
        }
      }
    }

    // Finish Gate
    const finSamp = this.spline.sampleAt(this.spline.totalLength - 10);
    const gateGroup = new THREE.Group();
    gateGroup.position.copy(finSamp.pos);
    gateGroup.lookAt(finSamp.pos.clone().add(finSamp.tangent));
    const gateArch = new THREE.Mesh(
      new THREE.TorusGeometry(hw + 1.2, 0.55, 10, 24, Math.PI),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    gateGroup.add(gateArch);
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(hw * 2, 1.4, 0.4),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee })
    );
    banner.position.y = hw * 0.75;
    gateGroup.add(banner);
    scene.add(gateGroup);
  }

  setupWorld() {
    if (this.hud) {
      this.hud.destroy();
      this.hud = null;
    }

    const { scene, camera } = this.ctx3d;
    const lvl = Math.max(1, Math.min(30, this.level || 1));
    const biome = this._getBiome();
    this.biome = biome;
    this.cfg = this._buildStageConfig(lvl);
    this.trackLength = this.cfg.trackLength;

    // Core race state
    this.s = 6;
    this.lat = 0;
    this.latVel = 0;
    this.speed = 36;
    this.energy = 68;
    this.chain = 0;
    this.maxChain = 0;
    this.padsHit = 0;
    this.nearMisses = 0;
    this.timeLeft = this.cfg.parTime;
    this.invulnTimer = 0;
    this.shakeTimer = 0;
    this.camModeIdx = 0;
    this.animTime = 0;
    this.audioStarted = false;
    this.wasDrifting = false;
    this.driftHoldTime = 0;
    this.driftScore = 0;
    this.bannerMsg = `STAGE ${lvl} • ${biome.name}`;
    this.bannerTimer = 2.6;

    // Build Spline Track
    const pts = createStageSplinePoints(lvl, this.trackLength);
    this.spline = new SplineTrack(pts, { roadWidth: 16.5, segments: 280 });
    this.trackLength = this.spline.totalLength;

    // Cyber Abyss Floor far below elevated skyway
    const cyberTex = createSurfaceTexture('cyber', 28, 120);
    const abyss = new THREE.Mesh(
      new THREE.PlaneGeometry(1800, this.trackLength + 1200),
      new THREE.MeshStandardMaterial({ map: cyberTex, color: biome.groundColor, roughness: 0.55 })
    );
    abyss.rotation.x = -Math.PI / 2;
    abyss.position.set(0, -18, -this.trackLength * 0.45);
    scene.add(abyss);

    // Cyberpunk Skyline
    buildCitySkyline(scene, {
      count: 46,
      minRadius: 110,
      maxRadius: 340,
      neon: true
    });

    // Mag-Tube Road, Rails, Arches, Finish Gate
    this._buildMagTubeTrack(scene, biome, this.cfg);

    // Animated Boost Pads
    this.pads = [];
    for (let i = 1; i <= this.cfg.padCount; i++) {
      const px = RAIL_LANES[(i + lvl) % 3];
      const ps = (i / (this.cfg.padCount + 1)) * (this.trackLength - 55) + 25;
      const samp = this.spline.sampleAt(ps);

      const padMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
      const padMesh = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 5.4), padMat);
      padMesh.position.copy(samp.pos).addScaledVector(samp.right, px);
      padMesh.position.y += 0.1;
      padMesh.lookAt(padMesh.position.clone().add(samp.tangent));
      scene.add(padMesh);

      this.pads.push({
        s: ps,
        lat: px,
        mesh: padMesh,
        mat: padMat,
        hit: false,
        missedChecked: false
      });
    }

    // Player Hover-Pod
    this.player = this._createHoverPodMesh({
      bodyColor: 0x38bdf8,
      accentColor: 0x22d3ee,
      withShield: true
    });
    scene.add(this.player);

    // AI Rivals / Boss
    this.rivals = [];
    const rivalColors = [0xf43f5e, 0xa855f7, 0xfacc15, 0x34d399, 0xf97316, 0xe879f9];
    for (let i = 0; i < this.cfg.rivalCount; i++) {
      const isBoss = this.cfg.isBoss;
      const bossSpec = isBoss ? BOSS_ROSTER[(lvl / 5 - 1) % BOSS_ROSTER.length] : null;
      const mesh = this._createHoverPodMesh({
        bodyColor: isBoss ? bossSpec.body : rivalColors[i % rivalColors.length],
        accentColor: isBoss ? bossSpec.accent : 0xf43f5e,
        isBoss
      });
      scene.add(mesh);

      const baseSpeed = isBoss
        ? 92 + lvl * 0.95
        : 74 + lvl * 0.72 + (i % 3) * 3.5;

      this.rivals.push({
        name: isBoss ? bossSpec.name : `RIVAL-${i + 1}`,
        isBoss,
        s: 12 + i * 7,
        lat: RAIL_LANES[i % 3] * 0.85,
        targetLat: RAIL_LANES[i % 3] * 0.85,
        speed: baseSpeed * 0.65,
        baseSpeed,
        mesh,
        laneTimer: 1 + Math.random() * 2,
        nearMissAwarded: false
      });
    }

    // Mag-Tube Traffic Classes (Cargo Shuttle, Courier Pod, EMP Drone)
    this.traffic = [];
    for (let i = 0; i < this.cfg.trafficCount; i++) {
      const kindIdx = i % 3;
      const kind = kindIdx === 0 ? 'cargo' : (kindIdx === 1 ? 'courier' : 'emp');
      const sPos = 90 + (i / this.cfg.trafficCount) * (this.trackLength - 180);
      const lat = RAIL_LANES[(i * 2 + lvl) % 3] * (kind === 'emp' ? 0.75 : 1.0);

      let mesh;
      if (kind === 'cargo') {
        mesh = new THREE.Mesh(
          new THREE.BoxGeometry(2.6, 1.5, 5.6),
          new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.45 })
        );
        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(2.68, 0.25, 4.8),
          new THREE.MeshBasicMaterial({ color: 0xf59e0b })
        );
        mesh.add(stripe);
      } else if (kind === 'courier') {
        mesh = this._createHoverPodMesh({ bodyColor: 0x64748b, accentColor: 0x38bdf8 });
        mesh.scale.setScalar(0.85);
      } else {
        mesh = new THREE.Group();
        const core = new THREE.Mesh(
          new THREE.OctahedronGeometry(1.05, 0),
          new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xef4444, emissiveIntensity: 0.9, metalness: 0.8 })
        );
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(1.45, 0.1, 6, 16),
          new THREE.MeshBasicMaterial({ color: 0xfacc15 })
        );
        ring.rotation.x = Math.PI / 2;
        mesh.add(core, ring);
      }
      scene.add(mesh);

      this.traffic.push({
        kind,
        s: sPos,
        lat,
        baseLat: lat,
        speed: kind === 'cargo' ? 22 : (kind === 'courier' ? 38 : 14),
        phase: i * 1.3,
        mesh,
        hitCooldown: 0,
        nearMissAwarded: false
      });
    }

    // Dynamic Rain / Embers Weather
    this.weather = createWeatherSystem(scene, {
      type: biome.rain ? 'rain' : 'embers',
      count: biome.rain ? 260 : 120,
      area: 48
    });

    // Audio & RacingHud
    this.racingAudio = new RacingAudioEngine(this.sound, { vehicleClass: 'hyperloop' });
    this.racingHud = new RacingHud(this.canvas, {
      onCameraSwitch: () => this._cycleCamera(),
      onToggleMute: () => this.racingAudio?.toggleMute?.()
    });
    this.racingHud.setMinimapSpline(this.spline.getMinimapPoints(54));

    this.camPos = new THREE.Vector3();
    this.camLook = new THREE.Vector3();
    this._v1 = new THREE.Vector3();
    this._v2 = new THREE.Vector3();
    this._sTmp = {
      pos: new THREE.Vector3(),
      tangent: new THREE.Vector3(),
      right: new THREE.Vector3(),
      curvature: 0,
      progress: 0
    };

    this._syncPositionsInitial();
    camera.fov = 66;
    camera.updateProjectionMatrix();
  }

  _syncPositionsInitial() {
    const cur = this.spline.sampleAt(this.s, this._sTmp);
    this.player.position.copy(cur.pos).addScaledVector(cur.right, this.lat);
    this.player.position.y += 0.25;
    this.player.lookAt(this._v1.copy(this.player.position).add(cur.tangent));

    this.camPos.copy(this.player.position).addScaledVector(cur.tangent, -8.5).add(new THREE.Vector3(0, 3.6, 0));
    this.camLook.copy(this.player.position).addScaledVector(cur.tangent, 20).add(new THREE.Vector3(0, 1.0, 0));
    this.ctx3d.camera.position.copy(this.camPos);
    this.ctx3d.camera.lookAt(this.camLook);
  }

  _cycleCamera() {
    this.camModeIdx = (this.camModeIdx + 1) % CAM_MODES.length;
    this.racingAudio?.playTone?.(680, 860, 0.05);
  }

  _isOnActiveRail(sDist, lat) {
    let bestDist = Infinity;
    for (const rx of RAIL_LANES) {
      const d = Math.abs(lat - rx);
      if (d < bestDist) bestDist = d;
    }
    if (bestDist > 0.95) return false;
    for (const seg of this.railSegments) {
      if (Math.abs(seg.laneX - lat) < 0.95 && sDist >= seg.sStart && sDist <= seg.sEnd) {
        return true;
      }
    }
    return false;
  }

  _applyShieldHit(damage, reason) {
    if (this.invulnTimer > 0) return;
    this.energy -= damage;
    this.invulnTimer = 1.1;
    this.shakeTimer = 0.35;
    this.speed = Math.max(26, this.speed * 0.62);
    this.chain = 0;
    this.bannerMsg = `${reason} • SHIELD -${damage}%`;
    this.bannerTimer = 1.35;
    this.fx3d?.spawn(this.player.position.x, this.player.position.y + 0.6, this.player.position.z, {
      count: 20,
      color: '#f43f5e',
      speed: 14
    });
    this.racingAudio?.playCrash?.();

    if (this.energy <= 0) {
      this.energy = 0;
      this.failGame();
    }
  }

  update(dt) {
    this.animTime += dt;
    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.bannerTimer <= 0) this.bannerMsg = '';
    }
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);

    if (this.input.consumePress('KeyC')) this._cycleCamera();

    const t = this.racingHud?.touch || {};
    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']) || t.up;
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']) || t.down;
    const airBrake = this.input.anyDown(['Space']) || t.drift;
    const overdrive = (this.input.anyDown(['ShiftLeft', 'ShiftRight']) || t.nitro) && this.energy > 3;
    const steer = (this.input.anyDown(['KeyD', 'ArrowRight']) || t.right ? 1 : 0)
      - (this.input.anyDown(['KeyA', 'ArrowLeft']) || t.left ? 1 : 0);

    if (!this.audioStarted && (throttle || brake || airBrake || overdrive || steer !== 0)) {
      this.audioStarted = true;
      this.racingAudio?.start();
    }

    // Rail charging
    const onRail = this._isOnActiveRail(this.s, this.lat);
    if (onRail) {
      this.energy = Math.min(100, this.energy + 26 * dt);
      if (Math.random() < 0.45) {
        this.fx3d?.spawn(this.player.position.x, this.player.position.y + 0.1, this.player.position.z, {
          count: 2,
          color: '#22d3ee',
          speed: 7,
          gravity: 2
        });
      }
    }

    // Overdrive energy drain
    if (overdrive) {
      this.energy = Math.max(0, this.energy - 26 * dt);
      if (Math.random() < 0.5) {
        this.fx3d?.spawn(this.player.position.x, this.player.position.y + 0.4, this.player.position.z, {
          count: 2,
          color: '#f43f5e',
          speed: 10
        });
      }
    }

    // Speed physics
    const baseMax = 92 + (this.energy > 40 ? 12 : 0) + Math.min(10, this.chain * 1.5);
    const maxSpd = overdrive ? 148 : baseMax;
    if (brake) {
      this.speed = Math.max(16, this.speed - 82 * dt);
    } else if (overdrive) {
      this.speed = Math.min(maxSpd, this.speed + 78 * dt);
    } else if (throttle) {
      const accel = airBrake ? 24 : 46;
      this.speed = Math.min(maxSpd, this.speed + accel * dt);
    } else {
      this.speed = Math.max(24, this.speed - 12 * dt);
    }

    // Air-brake cornering & exit micro-surge
    if (airBrake && Math.abs(steer) > 0.1 && this.speed > 35) {
      this.wasDrifting = true;
      this.driftHoldTime += dt;
      this.driftScore += this.speed * dt * 0.8;
      if (Math.random() < 0.45) {
        this.fx3d?.spawn(this.player.position.x, this.player.position.y + 0.15, this.player.position.z, {
          count: 2,
          color: '#a855f7',
          speed: 6
        });
      }
    } else {
      if (this.wasDrifting && this.driftHoldTime >= 0.35) {
        this.speed = Math.min(148, this.speed + 12);
        this.racingAudio?.playShift?.();
      }
      this.wasDrifting = false;
      this.driftHoldTime = 0;
      this.driftScore = Math.max(0, this.driftScore - 180 * dt);
    }

    // Sample current spline & apply curvature centrifugal drift
    const cur = this.spline.sampleAt(this.s, this._sTmp);
    const turnRate = airBrake ? 32 : 21;
    const centForce = cur.curvature * (this.speed * 0.022) * (airBrake ? 0.45 : 1.0);
    const targetLatVel = steer * turnRate - centForce;
    this.latVel += (targetLatVel - this.latVel) * Math.min(1, dt * 10);
    this.lat += this.latVel * dt;

    // Wall boundary collision
    const maxLat = this.spline.roadWidth * 0.5 - 1.25;
    if (Math.abs(this.lat) > maxLat) {
      this.lat = Math.sign(this.lat) * maxLat;
      this.latVel *= -0.35;
      this._applyShieldHit(16, 'BARRIER IMPACT');
    }

    this.s += this.speed * dt;

    // Boost pads update & chain logic
    for (const p of this.pads) {
      if (!p.hit) {
        p.mesh.rotation.z = Math.sin(this.animTime * 5 + p.s) * 0.06;
        if (Math.abs(p.s - this.s) < 4.5 && Math.abs(p.lat - this.lat) < 2.2) {
          p.hit = true;
          p.mat.color.setHex(0x334155);
          p.mesh.position.y -= 0.06;
          this.chain++;
          this.padsHit++;
          this.maxChain = Math.max(this.maxChain, this.chain);
          this.speed = Math.min(148, this.speed + 22);
          this.energy = Math.min(100, this.energy + 14);
          this.fx3d?.spawn(this.player.position.x, this.player.position.y + 0.6, this.player.position.z, {
            count: 16,
            color: '#22d3ee',
            speed: 14
          });
          this.racingAudio?.playPickup?.();
        } else if (!p.missedChecked && this.s - p.s > 10) {
          p.missedChecked = true;
          if (this.chain > 0) this.chain = 0;
        }
      }
    }

    // Update Player Mesh
    const pSamp = this.spline.sampleAt(this.s, this._sTmp);
    this.player.position.copy(pSamp.pos).addScaledVector(pSamp.right, this.lat);
    this.player.position.y += 0.25 + Math.sin(this.animTime * 8.5) * 0.09;
    this.player.lookAt(this._v1.copy(this.player.position).add(pSamp.tangent));
    this.player.rotateZ(-steer * (airBrake ? 0.24 : 0.14));

    const { flaps, flames, shieldMesh } = this.player.userData;
    for (let i = 0; i < flaps.length; i++) {
      const targetRot = airBrake ? 0.65 : 0.05;
      flaps[i].rotation.x += (targetRot - flaps[i].rotation.x) * Math.min(1, dt * 12);
    }
    const flameScale = 0.6 + (this.speed / 120) * 1.1 + (overdrive ? 0.9 : 0);
    for (const fl of flames) {
      fl.scale.set(1, flameScale + Math.sin(this.animTime * 40) * 0.12, 1);
    }
    if (shieldMesh) {
      if (this.invulnTimer > 0) {
        shieldMesh.material.color.setHex(0xf43f5e);
        shieldMesh.material.opacity = 0.45 * Math.abs(Math.sin(this.animTime * 22));
      } else if (onRail) {
        shieldMesh.material.color.setHex(0x22d3ee);
        shieldMesh.material.opacity = 0.24;
      } else {
        shieldMesh.material.opacity = 0;
      }
      shieldMesh.rotation.y += dt * 1.8;
    }

    // Update AI Rivals
    let bossFinishedFirst = false;
    for (const r of this.rivals) {
      const gap = this.s - r.s;
      const rubber = THREE.MathUtils.clamp(gap * 0.12, -12, 16);
      const rSamp = this.spline.sampleAt(r.s);
      const cornerPenalty = Math.min(16, Math.abs(rSamp.curvature) * 10);
      const desiredSpd = Math.max(42, r.baseSpeed + rubber - cornerPenalty);
      r.speed += (desiredSpd - r.speed) * Math.min(1, dt * 2.5);
      r.s += r.speed * dt;

      r.laneTimer -= dt;
      if (r.laneTimer <= 0) {
        r.laneTimer = 1.4 + Math.random() * 2.0;
        r.targetLat = RAIL_LANES[Math.floor(Math.random() * 3)] * 0.9;
      }
      r.lat += (r.targetLat - r.lat) * Math.min(1, dt * 2.2);

      const rs = this.spline.sampleAt(r.s);
      r.mesh.position.copy(rs.pos).addScaledVector(rs.right, r.lat);
      r.mesh.position.y += 0.28 + Math.sin(this.animTime * 7 + r.s * 0.1) * 0.08;
      r.mesh.lookAt(this._v1.copy(r.mesh.position).add(rs.tangent));

      if (r.isBoss && r.s >= this.trackLength) {
        bossFinishedFirst = true;
      }

      const ds = Math.abs(r.s - this.s);
      const dl = Math.abs(r.lat - this.lat);
      if (ds < 3.6 && dl < 1.85) {
        this._applyShieldHit(18, `COLLISION: ${r.name}`);
      } else if (!r.nearMissAwarded && ds < 5.2 && dl < 3.1 && this.speed >= 55) {
        r.nearMissAwarded = true;
        this.nearMisses++;
        this.racingAudio?.playCheckpoint?.();
      }
    }

    // Update Traffic & EMP Drones
    for (const tr of this.traffic) {
      if (tr.hitCooldown > 0) tr.hitCooldown -= dt;
      tr.s += tr.speed * dt;
      if (tr.s > this.trackLength - 20) tr.s = 60;
      if (tr.kind === 'courier') {
        tr.lat = tr.baseLat + Math.sin(this.animTime * 1.4 + tr.phase) * 2.6;
      } else if (tr.kind === 'emp') {
        tr.lat = tr.baseLat + Math.cos(this.animTime * 2.2 + tr.phase) * 1.9;
      }
      tr.lat = THREE.MathUtils.clamp(tr.lat, -maxLat + 0.5, maxLat - 0.5);

      const ts = this.spline.sampleAt(tr.s);
      tr.mesh.position.copy(ts.pos).addScaledVector(ts.right, tr.lat);
      tr.mesh.position.y += tr.kind === 'emp' ? 0.95 + Math.sin(this.animTime * 5 + tr.phase) * 0.25 : 0.72;
      if (tr.kind === 'emp') {
        tr.mesh.rotation.y += dt * 3.2;
      } else {
        tr.mesh.lookAt(this._v1.copy(tr.mesh.position).add(ts.tangent));
      }

      const ds = Math.abs(tr.s - this.s);
      const dl = Math.abs(tr.lat - this.lat);
      const hitW = tr.kind === 'cargo' ? 2.25 : 1.75;
      if (tr.hitCooldown <= 0 && ds < 4.0 && dl < hitW) {
        tr.hitCooldown = 1.4;
        const dmg = tr.kind === 'emp' ? 30 : 22;
        this._applyShieldHit(dmg, tr.kind === 'emp' ? 'EMP DRONE HIT' : 'TRAFFIC IMPACT');
      } else if (!tr.nearMissAwarded && ds < 5.5 && dl < hitW + 1.5 && this.speed >= 55) {
        tr.nearMissAwarded = true;
        this.nearMisses++;
        this.racingAudio?.playCheckpoint?.();
      }
    }

    // Weather follows player
    if (this.weather) {
      this.weather.points.position.set(this.player.position.x, this.player.position.y, this.player.position.z);
      this.weather.update(dt, this.animTime);
    }

    // Dynamic Camera & FOV
    const camMode = CAM_MODES[this.camModeIdx];
    const targetFov = camMode === 'COCKPIT' ? 76 : (overdrive ? 78 : 66 + (this.speed / 150) * 8);
    this.ctx3d.camera.fov += (targetFov - this.ctx3d.camera.fov) * Math.min(1, dt * 8);
    this.ctx3d.camera.updateProjectionMatrix();

    if (camMode === 'COCKPIT') {
      this.camPos.copy(this.player.position).addScaledVector(pSamp.tangent, 0.45).add(new THREE.Vector3(0, 0.92, 0));
      this.camLook.copy(this.player.position).addScaledVector(pSamp.tangent, 28).add(new THREE.Vector3(0, 0.7, 0));
    } else {
      const distBack = camMode === 'FAR' ? 12.2 : 8.2;
      const heightUp = camMode === 'FAR' ? 4.8 : 3.3;
      const desiredPos = this._v1.copy(this.player.position)
        .addScaledVector(pSamp.tangent, -distBack)
        .addScaledVector(pSamp.right, -this.lat * 0.18);
      desiredPos.y += heightUp;
      this.camPos.lerp(desiredPos, Math.min(1, dt * 9));

      const desiredLook = this._v2.copy(this.player.position).addScaledVector(pSamp.tangent, 22);
      desiredLook.y += 1.05;
      this.camLook.lerp(desiredLook, Math.min(1, dt * 11));
    }

    if (this.shakeTimer > 0) {
      this.camPos.x += (Math.random() - 0.5) * 0.45;
      this.camPos.y += (Math.random() - 0.5) * 0.35;
    }

    this.ctx3d.camera.position.copy(this.camPos);
    this.ctx3d.camera.lookAt(this.camLook);

    // Audio telemetry update
    this.racingAudio?.update({
      speedRatio: Math.min(1, this.speed / 145),
      rpmRatio: Math.min(1, 0.18 + (this.speed / 145) * 0.82),
      braking: brake,
      drifting: airBrake && Math.abs(steer) > 0.1,
      boosting: overdrive,
      rain: this.biome.rain
    });

    // Timer & Score
    this.timeLeft -= dt;
    this.reportScore(this.s * 0.45 + this.padsHit * 140 + this.nearMisses * 150 + this.energy * 5);

    // Win / Fail checks
    if (bossFinishedFirst) {
      this.failGame();
      return;
    }

    if (this.s >= this.trackLength) {
      const pos = this._getPlayerRank();
      let objMet = true;
      if (this.cfg.objective === 'SPRINT') objMet = pos <= 3;
      else if (this.cfg.objective === 'CHAIN_TRIAL') objMet = this.padsHit >= this.cfg.targetChain;
      else if (this.cfg.objective === 'NEAR_MISS') objMet = this.nearMisses >= this.cfg.targetNearMiss;
      else if (this.cfg.objective === 'TIME_ATTACK') objMet = this.timeLeft >= 12;
      else if (this.cfg.objective === 'SHIELD_SURVIVAL') objMet = this.energy >= 45;

      const stars = (pos === 1 && objMet) ? 3 : (objMet || pos <= 2 ? 2 : 1);
      this.racingAudio?.playVictory?.();
      this.finishStage(stars);
    } else if (this.timeLeft <= 0) {
      this.failGame();
    }
  }

  _getPlayerRank() {
    let rank = 1;
    for (const r of this.rivals) {
      if (r.s > this.s) rank++;
    }
    return rank;
  }

  renderHud() {
    if (!this.racingHud) return;
    const rank = this._getPlayerRank();
    const totalRacers = this.rivals.length + 1;
    const suffix = rank === 1 ? 'st' : (rank === 2 ? 'nd' : (rank === 3 ? 'rd' : 'th'));
    const progress = Math.min(1, Math.max(0, this.s / Math.max(1, this.trackLength)));
    const camName = CAM_MODES[this.camModeIdx];
    const gear = String(Math.min(8, Math.max(1, Math.ceil((this.speed / 148) * 8))));

    const rivalXZs = this.rivals.map((r) => ({ x: r.mesh.position.x, z: r.mesh.position.z }));
    const playerXZ = { x: this.player.position.x, z: this.player.position.z };

    let objProgress = '';
    if (this.cfg.objective === 'CHAIN_TRIAL') objProgress = `PADS: ${this.padsHit}/${this.cfg.targetChain}`;
    else if (this.cfg.objective === 'NEAR_MISS') objProgress = `NEAR MISS: ${this.nearMisses}/${this.cfg.targetNearMiss}`;
    else objProgress = `CHAIN x${this.chain} • ${Math.round(progress * 100)}%`;

    this.racingHud.update({
      zone: this.biome.name,
      stageLabel: `STAGE ${this.cfg.lvl} / 30 • ${this.cfg.objLabel}`,
      posText: `${rank}${suffix} / ${totalRacers}`,
      gapText: this.cfg.isBoss ? (rank === 1 ? 'AHEAD OF BOSS' : 'CHASING BOSS') : `CHAIN x${this.chain}`,
      timeLeft: this.timeLeft,
      metaText: `NEAR MISS: ${this.nearMisses} • ${this.biome.rain ? 'MONSOON' : 'CLEAR'}`,
      progress,
      objectiveText: objProgress,
      speedKmh: Math.round(this.speed * 3.6),
      rpmRatio: Math.min(1, this.speed / 148),
      gear,
      nitro: this.energy,
      tokens: this.padsHit,
      camName,
      hp: this.energy,
      driftScore: this.driftScore,
      driftMult: 1 + Math.min(2, this.chain * 0.2),
      banner: this.paused ? 'PAUSED — PRESS P TO RESUME' : this.bannerMsg,
      playerXZ,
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
    super.teardownScene();
  }
}

export default NeonVelocityHyperloop;
