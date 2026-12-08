import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';
import { SplineTrack } from '../shared/v2/racing-spline.js';
import { RacingHud } from '../shared/v2/racing-hud.js';
import { RacingAudioEngine } from '../shared/v2/racing-audio.js';

const BIOMES = [
  {
    name: 'CORAL LAGOON',
    weather: 'CLEAR TROPICS',
    bg: 0x0ea5e9,
    fogColor: 0x38bdf8,
    fogDensity: 0.0028,
    skyColor: 0xe0f2fe,
    groundColor: 0x0369a1,
    sunColor: 0xfef9c3,
    waterColor: 0x0ea5e9,
    waterEmissive: 0x022c44,
    shoreColor: 0xfde68a,
    accentColor: 0x16a34a,
    waveAmp: 0.34,
    waveFreq: 0.075,
    isCanyon: false,
    isRain: false,
    isNight: false
  },
  {
    name: 'EMERALD ATOLL',
    weather: 'TRADE WINDS',
    bg: 0x06b6d4,
    fogColor: 0x22d3ee,
    fogDensity: 0.0031,
    skyColor: 0xcffafe,
    groundColor: 0x0f766e,
    sunColor: 0xfef08a,
    waterColor: 0x0d9488,
    waterEmissive: 0x042f2e,
    shoreColor: 0xfef3c7,
    accentColor: 0x15803d,
    waveAmp: 0.44,
    waveFreq: 0.088,
    isCanyon: false,
    isRain: false,
    isNight: false
  },
  {
    name: 'SUNSET CANYON RAPIDS',
    weather: 'GOLDEN GORGE',
    bg: 0xf97316,
    fogColor: 0xfb923c,
    fogDensity: 0.0034,
    skyColor: 0xfed7aa,
    groundColor: 0x7c2d12,
    sunColor: 0xfdba74,
    waterColor: 0x0284c7,
    waterEmissive: 0x1e1b4b,
    shoreColor: 0xb45309,
    accentColor: 0x9a3412,
    waveAmp: 0.56,
    waveFreq: 0.105,
    isCanyon: true,
    isRain: false,
    isNight: false
  },
  {
    name: 'MONSOON SQUALL',
    weather: 'HEAVY SWELL',
    bg: 0x334155,
    fogColor: 0x475569,
    fogDensity: 0.0044,
    skyColor: 0x94a3b8,
    groundColor: 0x0f172a,
    sunColor: 0xcbd5e1,
    waterColor: 0x0369a1,
    waterEmissive: 0x082f49,
    shoreColor: 0x64748b,
    accentColor: 0x1e293b,
    waveAmp: 0.78,
    waveFreq: 0.118,
    isCanyon: false,
    isRain: true,
    isNight: false
  },
  {
    name: 'BIOLUMINESCENT REEF',
    weather: 'NIGHT TIDE',
    bg: 0x090d1f,
    fogColor: 0x0f172a,
    fogDensity: 0.0038,
    skyColor: 0x1e1b4b,
    groundColor: 0x020617,
    sunColor: 0x38bdf8,
    waterColor: 0x0369a1,
    waterEmissive: 0x0c4a6e,
    shoreColor: 0x1e293b,
    accentColor: 0x06b6d4,
    waveAmp: 0.62,
    waveFreq: 0.11,
    isCanyon: false,
    isRain: false,
    isNight: true
  },
  {
    name: 'VOLCANIC CALDERA GP',
    weather: 'MAGMA RAPIDS',
    bg: 0x450a0a,
    fogColor: 0x7f1d1d,
    fogDensity: 0.0036,
    skyColor: 0xfca5a5,
    groundColor: 0x1c1917,
    sunColor: 0xfb923c,
    waterColor: 0x0f172a,
    waterEmissive: 0x450a0a,
    shoreColor: 0x292524,
    accentColor: 0xea580c,
    waveAmp: 0.85,
    waveFreq: 0.125,
    isCanyon: true,
    isRain: false,
    isNight: true
  }
];

const STAGE_MODES = [
  { id: 'SPRINT', label: 'SPRINT RACE', hint: 'Finish Top 3' },
  { id: 'SLALOM', label: 'BUOY-SLALOM TRIAL', hint: 'Clear Slalom Gates' },
  { id: 'STUNT', label: 'WAKE-JUMP & NEAR-MISS', hint: 'Land Jumps & Near-Misses' },
  { id: 'TIME', label: 'TIME ATTACK', hint: 'Beat Par Time' },
  { id: 'SURVIVAL', label: 'CANYON RAPIDS SURVIVAL', hint: 'Survive Hazards & Finish' }
];

const CAMERA_MODES = ['CHASE', 'LOW-WAKE', 'COCKPIT'];

function seededRandom(seed) {
  let s = (seed * 9301 + 49297) % 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function buildHydroplaneMesh({
  primaryColor = 0xf8fafc,
  trimColor = 0xf43f5e,
  canopyColor = 0x0f172a,
  isPlayer = false
} = {}) {
  const group = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({
    color: primaryColor,
    roughness: 0.22,
    metalness: 0.55
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    roughness: 0.3,
    metalness: 0.45
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: canopyColor,
    roughness: 0.08,
    metalness: 0.92
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.5,
    metalness: 0.7
  });

  // Central fuselage
  const fuselage = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.52, 4.6), hullMat);
  fuselage.position.set(0, 0.42, 0);
  group.add(fuselage);

  // Tapered bow nose cone (points -Z)
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.85, 6), trimMat);
  nose.rotation.x = -Math.PI / 2;
  nose.scale.set(1.0, 1.0, 0.52);
  nose.position.set(0, 0.4, -3.15);
  group.add(nose);

  // Twin outrigger sponsons (port & starboard)
  for (const side of [-1, 1]) {
    const sponson = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.42, 3.2), hullMat);
    sponson.position.set(side * 1.15, 0.3, -0.35);
    group.add(sponson);

    const sponsonTip = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.95, 5), trimMat);
    sponsonTip.rotation.x = -Math.PI / 2;
    sponsonTip.scale.set(1, 1, 0.65);
    sponsonTip.position.set(side * 1.15, 0.28, -2.35);
    group.add(sponsonTip);

    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.14, 0.38), darkMat);
    strut.position.set(side * 0.75, 0.44, -0.4);
    group.add(strut);
  }

  // Tinted cockpit canopy
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.42, 1.85), canopyMat);
  canopy.position.set(0, 0.82, -0.35);
  group.add(canopy);

  // Rear cowling & engine intake
  const cowl = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.45, 1.4), trimMat);
  cowl.position.set(0, 0.76, 1.35);
  group.add(cowl);

  // Articulating rear hydrofoil wing & vertical stabilizers
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.1, 0.55), trimMat);
  wing.position.set(0, 1.18, 2.05);
  group.add(wing);

  for (const side of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.55), darkMat);
    fin.position.set(side * 1.24, 1.0, 2.05);
    group.add(fin);
  }

  // Spinning rear turbine / propeller
  const propGroup = new THREE.Group();
  propGroup.position.set(0, 0.45, 2.48);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.35, 8), darkMat);
  hub.rotation.x = Math.PI / 2;
  propGroup.add(hub);
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.04), hullMat);
    blade.rotation.z = (i * Math.PI * 2) / 3;
    propGroup.add(blade);
  }
  group.add(propGroup);

  // Bow navigation lights + Nitrous flame cone (player)
  let nitroFlame = null;
  let cockpitRig = null;
  if (isPlayer) {
    const portLight = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    portLight.position.set(-1.18, 0.55, -1.9);
    const stbdLight = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0x22c55e })
    );
    stbdLight.position.set(1.18, 0.55, -1.9);
    group.add(portLight, stbdLight);

    nitroFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 1.9, 8),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
    );
    nitroFlame.rotation.x = Math.PI / 2;
    nitroFlame.position.set(0, 0.52, 3.25);
    nitroFlame.visible = false;
    group.add(nitroFlame);

    // Steering yoke & windscreen frame visible in Cockpit camera
    cockpitRig = new THREE.Group();
    const yoke = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 6, 12, Math.PI * 1.4), darkMat);
    yoke.position.set(0, 0.92, -0.82);
    yoke.rotation.z = -Math.PI * 0.2;
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 0.25), darkMat);
    dash.position.set(0, 0.85, -1.05);
    cockpitRig.add(yoke, dash);
    cockpitRig.visible = false;
    group.add(cockpitRig);
  }

  return { group, propGroup, wing, nitroFlame, cockpitRig };
}

export class AquaRushArchipelagoGP extends BaseThreeGame {
  getControls() {
    return 'WASD / Arrows: Throttle, Brake & Carve • Space: Wave Jump • Shift: Hydro-Nitrous • C: Camera • P: Pause • R: Restart';
  }

  getBiome() {
    const idx = Math.min(BIOMES.length - 1, Math.floor((this.level - 1) / 5));
    return BIOMES[idx];
  }

  getSceneOptions() {
    const b = this.getBiome();
    return {
      bg: b.bg,
      fogColor: b.fogColor,
      fogDensity: b.fogDensity,
      skyColor: b.skyColor,
      groundColor: b.groundColor,
      sunColor: b.sunColor
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    const biome = this.getBiome();
    this.biome = biome;

    // Destroy BaseThreeGame's default text HUD so RacingHud owns the overlay cleanly
    if (this.hud) {
      this.hud.destroy();
      this.hud = null;
    }

    // Stage & Boss Duel configuration (1-30)
    this.isBossDuel = this.level % 5 === 0;
    const modeIdx = (this.level - 1) % STAGE_MODES.length;
    this.stageMode = this.isBossDuel
      ? { id: 'BOSS', label: `BOSS DUEL • ${biome.name}`, hint: 'Beat the Boss Hydroplane 1st' }
      : STAGE_MODES[modeIdx];

    this.channelHalf = biome.isCanyon ? 13.5 : 16.5;
    this.trackLength = 2200 + this.level * 220;

    // Generate curved archipelago / canyon spline
    const rand = seededRandom(this.level * 137 + 19);
    const numPts = 22 + Math.floor(this.level * 0.5);
    const pts = [];
    let cx = 0;
    let cz = 0;
    const stepZ = this.trackLength / numPts;
    const curveAmp = (18 + Math.min(34, this.level * 1.15)) * (biome.isCanyon ? 0.85 : 1.0);
    for (let i = 0; i <= numPts; i++) {
      if (i > 1 && i < numPts) {
        const wave = Math.sin(i * 0.65 + this.level * 0.4) * curveAmp + (rand() - 0.5) * curveAmp * 0.55;
        cx += wave * 0.48;
      }
      pts.push(new THREE.Vector3(cx, 0, cz));
      cz -= stepZ;
    }

    this.spline = new SplineTrack(pts, { roadWidth: this.channelHalf * 2, segments: 280 });
    this.totalDist = this.spline.totalLength;

    // Winnable, balanced countdown timer for all 30 stages
    this.timeLeft = Math.round(this.totalDist / 50 + 20);
    this.parTime = Math.round(this.totalDist / 68 + 8);
    this.elapsedTime = 0;

    // Player physics & race state
    this.dist = 12;
    this.lat = 0;
    this.y = 0;
    this.vy = 0;
    this.speed = 0;
    this.headingOffset = 0;
    this.trimPitch = 0;
    this.hull = 100;
    this.nitro = 55;
    this.boostTimer = 0;
    this.slalomChain = 0;
    this.maxSlalomChain = 0;
    this.buoysCleared = 0;
    this.jumpsLanded = 0;
    this.nearMisses = 0;
    this.stuntScore = 0;
    this.countdownTimer = 2.6;
    this.raceStarted = false;
    this.bannerText = '';
    this.bannerTimer = 0;
    this.camIdx = 0;
    this.camPos = new THREE.Vector3();
    this.camLook = new THREE.Vector3();
    this.shakeAmt = 0;
    this.animTime = 0;
    this.wasAirborne = false;
    this.airTime = 0;

    // Targets for objectives
    const buoyCount = Math.min(44, Math.max(18, Math.round(this.totalDist / 165)));
    this.targetSlalom = Math.min(buoyCount, 6 + Math.floor(this.level * 0.45));
    this.targetStunts = 4 + Math.floor(this.level * 0.35);

    // 1. Dynamic Spline Ocean Ribbon
    this.waterTex = createSurfaceTexture('water', 6, Math.round(this.totalDist / 45));
    this.oceanMat = new THREE.MeshStandardMaterial({
      map: this.waterTex,
      color: biome.waterColor,
      emissive: biome.waterEmissive,
      emissiveIntensity: biome.isNight ? 0.45 : 0.16,
      roughness: 0.15,
      metalness: 0.48
    });
    this._buildSplineOceanRibbon(scene, biome);

    // 2. Scenery: Coral Atolls / Palm Clusters / Canyon Cliff Walls
    this._buildBiomeScenery(scene, biome, rand);

    // 3. Finish-Line Arch Gate
    this._buildFinishGate(scene);

    // 4. Directional Port / Starboard Slalom Buoys
    this._buildSlalomBuoys(scene, buoyCount);

    // 5. Marine Traffic & Coral Reef Hazards
    this._buildMarineHazards(scene, biome, rand);

    // 6. AI Rivals (or 1v1 Boss Hydroplane)
    this._buildRivals(scene);

    // 7. Player Hydroplane Rig
    this.playerRig = buildHydroplaneMesh({
      primaryColor: 0xf8fafc,
      trimColor: 0xf43f5e,
      canopyColor: 0x0f172a,
      isPlayer: true
    });
    this.boat = this.playerRig.group;
    scene.add(this.boat);

    // Position player at start
    const s0 = this.spline.sampleAt(this.dist);
    this.boat.position.copy(s0.pos);
    const startYaw = Math.atan2(-s0.tangent.x, -s0.tangent.z);
    this.boat.rotation.y = startYaw;
    camera.position.copy(s0.pos).addScaledVector(s0.tangent, -12).add(new THREE.Vector3(0, 5, 0));
    camera.lookAt(s0.pos.clone().addScaledVector(s0.tangent, 22));
    this.camPos.copy(camera.position);

    // 8. Audio & RacingHud
    this.racingAudio = new RacingAudioEngine(this.sound, { vehicleClass: 'hypercar' });
    this.racingHud = new RacingHud(this.canvas, {
      onCameraSwitch: () => this._cycleCamera(),
      onToggleMute: () => this.racingAudio?.toggleMute(),
      showMinimap: true
    });
    this.racingHud.setMinimapSpline(this.spline.getMinimapPoints(54));
  }

  _buildSplineOceanRibbon(scene, biome) {
    const N = 160;
    const cols = 10;
    const halfW = this.channelHalf + 48;
    const positions = [];
    const uvs = [];
    const indices = [];
    const baseY = [];

    for (let i = 0; i <= N; i++) {
      const dist = (i / N) * (this.totalDist + 180) - 40;
      const s = this.spline.sampleAt(Math.max(0, Math.min(this.totalDist, dist)));
      for (let j = 0; j <= cols; j++) {
        const u = j / cols;
        const lat = (u - 0.5) * 2 * halfW;
        const px = s.pos.x + s.right.x * lat;
        const pz = s.pos.z + s.right.z * lat;
        positions.push(px, 0, pz);
        baseY.push({ dist, lat });
        uvs.push(u * 4, (i / N) * (this.totalDist / 55));
      }
      if (i < N) {
        const row = i * (cols + 1);
        const next = (i + 1) * (cols + 1);
        for (let j = 0; j < cols; j++) {
          indices.push(row + j, next + j, row + j + 1);
          indices.push(row + j + 1, next + j, next + j + 1);
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    this.oceanGeo = geo;
    this.oceanVertexMeta = baseY;
    this.oceanMesh = new THREE.Mesh(geo, this.oceanMat);
    scene.add(this.oceanMesh);

    // Shore / Reef boundary markers along channel edges
    const shoreMat = new THREE.MeshStandardMaterial({ color: biome.shoreColor, roughness: 0.85 });
    const shoreGeo = new THREE.BoxGeometry(2.5, 0.7, 14);
    for (let d = 40; d < this.totalDist; d += 34) {
      const s = this.spline.sampleAt(d);
      const yaw = Math.atan2(-s.tangent.x, -s.tangent.z);
      for (const side of [-1, 1]) {
        const edge = new THREE.Mesh(shoreGeo, shoreMat);
        edge.position.set(
          s.pos.x + s.right.x * side * (this.channelHalf + 3.2),
          0.15,
          s.pos.z + s.right.z * side * (this.channelHalf + 3.2)
        );
        edge.rotation.y = yaw;
        scene.add(edge);
      }
    }
  }

  _buildBiomeScenery(scene, biome, rand) {
    const sandMat = new THREE.MeshStandardMaterial({ color: biome.shoreColor, roughness: 0.88 });
    const leafMat = new THREE.MeshStandardMaterial({
      color: biome.accentColor,
      emissive: biome.isNight ? biome.accentColor : 0x000000,
      emissiveIntensity: biome.isNight ? 0.55 : 0,
      roughness: 0.72
    });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });

    const step = biome.isCanyon ? 58 : 105;
    for (let d = 60; d < this.totalDist - 40; d += step) {
      const s = this.spline.sampleAt(d);
      for (const side of [-1, 1]) {
        const offset = this.channelHalf + 11 + rand() * 14;
        const px = s.pos.x + s.right.x * side * offset;
        const pz = s.pos.z + s.right.z * side * offset;

        if (biome.isCanyon) {
          const h = 14 + rand() * 18;
          const w = 10 + rand() * 9;
          const cliff = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.65, w, h, 6), sandMat);
          cliff.position.set(px, h * 0.45, pz);
          scene.add(cliff);
          if (biome.isNight) {
            const vein = new THREE.Mesh(new THREE.BoxGeometry(1.2, h * 0.7, 1.2), leafMat);
            vein.position.set(px - s.right.x * side * (w * 0.52), h * 0.4, pz - s.right.z * side * (w * 0.52));
            scene.add(vein);
          }
        } else {
          const rad = 7 + rand() * 7;
          const isl = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.65, rad, 2.8, 7), sandMat);
          isl.position.set(px, 0.8, pz);
          scene.add(isl);

          // Palm cluster
          const palms = 1 + Math.floor(rand() * 2);
          for (let p = 0; p < palms; p++) {
            const ox = (rand() - 0.5) * 4;
            const oz = (rand() - 0.5) * 4;
            const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.42, 5.5, 5), trunkMat);
            trunk.position.set(px + ox, 3.8, pz + oz);
            trunk.rotation.z = (rand() - 0.5) * 0.25;
            const crown = new THREE.Mesh(new THREE.ConeGeometry(3.2, 2.4, 6), leafMat);
            crown.position.set(px + ox, 6.8, pz + oz);
            scene.add(trunk, crown);
          }
        }
      }
    }
  }

  _buildFinishGate(scene) {
    const s = this.spline.sampleAt(this.totalDist - 8);
    const yaw = Math.atan2(-s.tangent.x, -s.tangent.z);
    const gate = new THREE.Group();
    gate.position.copy(s.pos);
    gate.rotation.y = yaw;

    const pillarMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.6, roughness: 0.25 });
    const bannerMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xeab308,
      emissiveIntensity: 0.45
    });
    const span = this.channelHalf * 1.85;
    for (const side of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 12, 8), pillarMat);
      p.position.set(side * (span * 0.5), 6, 0);
      gate.add(p);
    }
    const arch = new THREE.Mesh(new THREE.BoxGeometry(span + 2, 2.1, 1.4), bannerMat);
    arch.position.set(0, 11.4, 0);
    gate.add(arch);
    scene.add(gate);
  }

  _buildSlalomBuoys(scene, count) {
    this.buoys = [];
    const ringGeo = new THREE.TorusGeometry(1.15, 0.14, 6, 14);
    for (let i = 1; i <= count; i++) {
      const dist = (i / (count + 1)) * (this.totalDist - 60) + 30;
      const side = i % 2 === 0 ? 1 : -1;
      const lat = side * (3.5 + ((i * 3) % 5) * 1.15);
      const s = this.spline.sampleAt(dist);
      const px = s.pos.x + s.right.x * lat;
      const pz = s.pos.z + s.right.z * lat;

      const baseColor = side < 0 ? 0xf97316 : 0x06b6d4;
      const buoyMat = new THREE.MeshStandardMaterial({
        color: baseColor,
        emissive: baseColor,
        emissiveIntensity: 0.45,
        roughness: 0.3
      });
      const grp = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 2.4, 8), buoyMat);
      body.position.y = 1.1;
      const beacon = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({ color: baseColor, transparent: true, opacity: 0.75 })
      );
      beacon.rotation.x = Math.PI / 2;
      beacon.position.y = 2.4;
      grp.add(body, beacon);
      grp.position.set(px, 0, pz);
      scene.add(grp);

      this.buoys.push({
        mesh: grp,
        bodyMat: buoyMat,
        beacon,
        dist,
        lat,
        side,
        x: px,
        z: pz,
        cleared: false,
        missed: false
      });
    }
  }

  _buildMarineHazards(scene, biome, rand) {
    this.hazards = [];
    const count = Math.min(38, 6 + Math.floor(this.level * 1.1) + (this.stageMode.id === 'SURVIVAL' ? 8 : 0));

    const trawlerMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.65 });
    const cabinMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const logMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const reefMat = new THREE.MeshStandardMaterial({
      color: biome.isNight ? 0x06b6d4 : 0x475569,
      emissive: biome.isNight ? 0x0891b2 : 0x000000,
      emissiveIntensity: biome.isNight ? 0.5 : 0,
      roughness: 0.85
    });

    for (let i = 0; i < count; i++) {
      const dist = 130 + ((i + 0.5) / count) * (this.totalDist - 220);
      const lat = (rand() - 0.5) * (this.channelHalf * 1.45);
      const s = this.spline.sampleAt(dist);
      const yaw = Math.atan2(-s.tangent.x, -s.tangent.z);
      const kindRoll = rand();
      const grp = new THREE.Group();
      let radius = 2.1;
      let speed = 0;
      let kind = 'reef';

      if (kindRoll < 0.32) {
        kind = 'trawler';
        radius = 2.8;
        speed = 11 + rand() * 8;
        const hull = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.4, 7.2), trawlerMat);
        hull.position.y = 0.6;
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.8, 2.4), cabinMat);
        cabin.position.set(0, 1.9, -0.6);
        grp.add(hull, cabin);
      } else if (kindRoll < 0.58) {
        kind = 'patrol';
        radius = 2.4;
        speed = 16 + rand() * 10;
        const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 5.4), cabinMat);
        hull.position.y = 0.45;
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.25, 2.2), trawlerMat);
        stripe.position.set(0, 0.95, 0);
        grp.add(hull, stripe);
      } else if (kindRoll < 0.8) {
        kind = 'driftwood';
        radius = 1.6;
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 4.2, 6), logMat);
        log.rotation.z = Math.PI / 2;
        log.position.y = 0.2;
        grp.add(log);
      } else {
        kind = 'reef';
        radius = 2.3;
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.9, 0), reefMat);
        rock.scale.set(1.2, 0.75, 1.2);
        rock.position.y = 0.35;
        grp.add(rock);
      }

      grp.position.set(s.pos.x + s.right.x * lat, 0, s.pos.z + s.right.z * lat);
      grp.rotation.y = yaw;
      scene.add(grp);

      this.hazards.push({
        mesh: grp,
        kind,
        dist,
        lat,
        radius,
        speed,
        hitCooldown: 0,
        nearMissed: false
      });
    }
  }

  _buildRivals(scene) {
    this.rivals = [];
    const rivalConfigs = this.isBossDuel
      ? [{ name: 'BOSS KRAKEN', primary: 0x0f172a, trim: 0xfacc15, paceOffset: 0.98 }]
      : [
          { name: 'VIPER-1', primary: 0x38bdf8, trim: 0x0284c7, paceOffset: 0.91 },
          { name: 'SOLARIS', primary: 0xfacc15, trim: 0xea580c, paceOffset: 0.87 },
          { name: 'PHANTOM', primary: 0xa855f7, trim: 0xec4899, paceOffset: 0.83 },
          { name: 'MANTA', primary: 0x22c55e, trim: 0x15803d, paceOffset: 0.79 }
        ];

    const count = this.stageMode.id === 'TIME' ? 1 : rivalConfigs.length;
    const baseTopSpeed = 72 + this.level * 0.62;

    for (let i = 0; i < count; i++) {
      const cfg = rivalConfigs[i];
      const rig = buildHydroplaneMesh({
        primaryColor: cfg.primary,
        trimColor: cfg.trim,
        canopyColor: 0x020617,
        isPlayer: false
      });
      scene.add(rig.group);

      const startDist = 18 + i * 7;
      const startLat = (i % 2 === 0 ? -1 : 1) * (3.5 + i * 1.5);
      const s = this.spline.sampleAt(startDist);
      rig.group.position.set(s.pos.x + s.right.x * startLat, 0, s.pos.z + s.right.z * startLat);

      this.rivals.push({
        name: cfg.name,
        rig,
        dist: startDist,
        lat: startLat,
        targetLat: startLat,
        speed: 0,
        basePace: baseTopSpeed * cfg.paceOffset,
        weavePhase: i * 1.7,
        finished: false,
        finishTime: Infinity
      });
    }
  }

  getWaveHeight(dist, lat, time) {
    const b = this.biome;
    const swell1 = Math.sin(dist * b.waveFreq - time * 3.1) * b.waveAmp;
    const swell2 = Math.cos(lat * 0.28 + dist * 0.04 - time * 2.2) * (b.waveAmp * 0.45);
    return swell1 + swell2;
  }

  _cycleCamera() {
    this.camIdx = (this.camIdx + 1) % CAMERA_MODES.length;
    this._showBanner(`CAM: ${CAMERA_MODES[this.camIdx]}`, 1.1);
  }

  _showBanner(text, dur = 1.4) {
    this.bannerText = text;
    this.bannerTimer = dur;
  }

  update(dt) {
    this.animTime += dt;
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerText = '';
    }
    if (this.shakeAmt > 0) this.shakeAmt = Math.max(0, this.shakeAmt - dt * 2.8);

    // Camera cycle hotkey
    if (this.input.consumePress('KeyC')) {
      this._cycleCamera();
    }

    // 3-2-1-GO Race Start Countdown
    if (!this.raceStarted) {
      this.countdownTimer -= dt;
      if (this.countdownTimer <= 0) {
        this.raceStarted = true;
        this._showBanner('GO! FULL THROTTLE!', 1.2);
        this.racingAudio?.start();
        this.racingAudio?.playCheckpoint();
      }
      this._updateOceanVertices();
      this._updateCamera(dt, 0);
      return;
    }

    this.elapsedTime += dt;
    this.timeLeft -= dt;

    // Read Keyboard + RacingHud Touch Controls
    const t = this.racingHud?.touch || {};
    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']) || !!t.up;
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']) || !!t.down;
    const steer =
      ((this.input.anyDown(['KeyD', 'ArrowRight']) || !!t.right) ? 1 : 0) -
      ((this.input.anyDown(['KeyA', 'ArrowLeft']) || !!t.left) ? 1 : 0);
    const jumpOrCarve = this.input.consumePress('Space') || !!t.drift;
    const nitroHeld = this.input.anyDown(['ShiftLeft', 'ShiftRight']) || !!t.nitro;

    // Hydro-Nitrous activation
    const isNitroActive = nitroHeld && this.nitro > 2 && throttle;
    if (isNitroActive) {
      this.nitro = Math.max(0, this.nitro - 28 * dt);
    } else {
      this.nitro = Math.min(100, this.nitro + 3.2 * dt);
    }
    if (this.boostTimer > 0) this.boostTimer -= dt;

    // Speed & Trim Physics (slalom/landing boosts are NOT clamped down by throttle!)
    const baseMax = 78 + this.level * 0.55;
    const activeMax = isNitroActive
      ? 108 + this.level * 0.65
      : (this.boostTimer > 0 ? baseMax + 16 : baseMax);

    if (throttle) {
      const accel = isNitroActive ? 68 : 38;
      if (this.speed < activeMax) {
        this.speed = Math.min(activeMax, this.speed + accel * dt);
      } else {
        // Gentle aerodynamic drag down from boost peak
        this.speed = Math.max(activeMax, this.speed - 10 * dt);
      }
    } else if (brake) {
      this.speed = Math.max(0, this.speed - 56 * dt);
    } else {
      this.speed = Math.max(0, this.speed - 14 * dt);
    }

    // Current spline sample
    const sample = this.spline.sampleAt(this.dist);
    const waveY = this.getWaveHeight(this.dist, this.lat, this.animTime);

    // Check if riding a rival's wake for bonus jump/draft
    let inRivalWake = false;
    for (const r of this.rivals) {
      const dd = r.dist - this.dist;
      if (dd > 3 && dd < 26 && Math.abs(r.lat - this.lat) < 3.6) {
        inRivalWake = true;
        this.nitro = Math.min(100, this.nitro + 8 * dt);
        break;
      }
    }

    // Wave-Wake Jump & Trim Pitch Control
    const onWater = this.y <= waveY + 0.22;
    if (jumpOrCarve && onWater && this.speed > 22) {
      const crestBonus = waveY > 0.12 ? 2.4 : 0;
      const wakeBonus = inRivalWake ? 2.6 : 0;
      this.vy = 8.4 + crestBonus + wakeBonus;
      this.fx3d?.spawn(this.boat.position.x, waveY + 0.4, this.boat.position.z, {
        count: 14,
        color: '#e0f2fe',
        speed: 9
      });
      if (this.sound?.jump) this.sound.jump();
    }

    this.vy -= 22 * dt;
    this.y += this.vy * dt;

    if (this.y <= waveY) {
      if (this.wasAirborne && this.airTime > 0.35) {
        // Clean Re-Entry Landing Burst!
        this.jumpsLanded++;
        this.stuntScore += 150;
        this.boostTimer = Math.max(this.boostTimer, 1.3);
        this.speed = Math.min(activeMax + 14, this.speed + 12);
        this.nitro = Math.min(100, this.nitro + 14);
        this.fx3d?.spawn(this.boat.position.x, waveY + 0.5, this.boat.position.z, {
          count: 18,
          color: '#bae6fd',
          speed: 11
        });
        this._showBanner('CLEAN RE-ENTRY! +BOOST', 1.0);
        this.racingAudio?.playPickup();
      }
      this.y = waveY;
      this.vy = 0;
      this.wasAirborne = false;
      this.airTime = 0;
    } else {
      this.wasAirborne = true;
      this.airTime += dt;
    }

    // Speed-scaled carving steering + spline curvature drift
    const steerAuthority = Math.min(1, this.speed / 26);
    const carveRate = 22 * steerAuthority * (brake ? 1.25 : 1.0);
    const centrifugal = -sample.curvature * (this.speed * 0.095);
    this.lat += (steer * carveRate + centrifugal) * dt;

    // Channel boundary / canyon wall impact
    if (Math.abs(this.lat) > this.channelHalf) {
      this.lat = Math.sign(this.lat) * this.channelHalf;
      if (this.speed > 35) {
        this.speed *= 0.88;
        this.hull = Math.max(0, this.hull - 4 * dt * 10);
      }
    }

    this.dist += this.speed * dt;
    const nextS = this.spline.sampleAt(Math.min(this.totalDist, this.dist));

    // Update Player Boat Transform & Visuals
    const boatX = nextS.pos.x + nextS.right.x * this.lat;
    const boatZ = nextS.pos.z + nextS.right.z * this.lat;
    const yaw = Math.atan2(-nextS.tangent.x, -nextS.tangent.z);

    this.boat.position.set(boatX, this.y, boatZ);
    this.boat.rotation.order = 'YXZ';
    this.boat.rotation.y = yaw - steer * 0.14 * steerAuthority;
    this.boat.rotation.z = -steer * 0.22 * steerAuthority;
    this.trimPitch = this.y > waveY + 0.25 ? THREE.MathUtils.clamp(this.vy * 0.038, -0.25, 0.32) : (throttle ? 0.06 : -0.02);
    this.boat.rotation.x = this.trimPitch;

    this.playerRig.propGroup.rotation.z += (12 + this.speed * 0.55) * dt;
    this.playerRig.wing.rotation.x = steer * 0.12;
    this.playerRig.nitroFlame.visible = isNitroActive || this.boostTimer > 0.2;
    if (this.playerRig.nitroFlame.visible) {
      const flick = 0.85 + Math.random() * 0.45;
      this.playerRig.nitroFlame.scale.set(1, flick, 1);
    }

    // Wake spray & rooster tail particles
    if (onWater && this.speed > 24 && Math.random() < 0.65) {
      const sprayColor = isNitroActive ? '#38bdf8' : '#bae6fd';
      this.fx3d?.spawn(
        boatX - nextS.tangent.x * 2.5,
        waveY + 0.35,
        boatZ - nextS.tangent.z * 2.5,
        { count: isNitroActive ? 4 : 2, color: sprayColor, speed: 6 }
      );
    }

    // Update Slalom Buoys (port/starboard clear + miss reset)
    for (const b of this.buoys) {
      b.mesh.position.y = this.getWaveHeight(b.dist, b.lat, this.animTime) * 0.85;
      b.beacon.rotation.z += dt * 1.8;

      if (!b.cleared && !b.missed) {
        if (Math.abs(this.dist - b.dist) < 5.5 && Math.abs(this.lat - b.lat) < 4.4) {
          b.cleared = true;
          b.bodyMat.color.setHex(0x22c55e);
          b.bodyMat.emissive.setHex(0x16a34a);
          this.buoysCleared++;
          this.slalomChain++;
          this.maxSlalomChain = Math.max(this.maxSlalomChain, this.slalomChain);
          this.boostTimer = 1.45;
          this.speed = Math.min(activeMax + 15, this.speed + 11);
          this.nitro = Math.min(100, this.nitro + 18);
          this.fx3d?.spawn(b.x, 1.4, b.z, { count: 14, color: '#facc15', speed: 10 });
          this.racingAudio?.playCheckpoint();
        } else if (this.dist > b.dist + 8) {
          b.missed = true;
          if (this.slalomChain > 0) {
            this.slalomChain = 0;
            this._showBanner('SLALOM CHAIN RESET', 0.9);
          }
          b.bodyMat.color.setHex(0x64748b);
          b.bodyMat.emissiveIntensity = 0.05;
        }
      }
    }

    // Update Marine Hazards & Near-Misses
    for (const h of this.hazards) {
      if (h.hitCooldown > 0) h.hitCooldown -= dt;
      if (h.speed > 0) {
        h.dist = (h.dist + h.speed * dt) % (this.totalDist - 80);
      }
      const hs = this.spline.sampleAt(h.dist);
      const hy = this.getWaveHeight(h.dist, h.lat, this.animTime) * 0.7;
      h.mesh.position.set(hs.pos.x + hs.right.x * h.lat, hy, hs.pos.z + hs.right.z * h.lat);
      h.mesh.rotation.y = Math.atan2(-hs.tangent.x, -hs.tangent.z);

      const dDist = Math.abs(this.dist - h.dist);
      const dLat = Math.abs(this.lat - h.lat);
      if (dDist < 3.6 + h.radius && dLat < h.radius + 1.15 && this.y < hy + 1.8) {
        if (h.hitCooldown <= 0) {
          h.hitCooldown = 1.1;
          this.hull = Math.max(0, this.hull - (h.kind === 'reef' ? 22 : 16));
          this.speed = Math.max(18, this.speed * 0.45);
          this.slalomChain = 0;
          this.shakeAmt = 0.85;
          this.lat += (this.lat >= h.lat ? 1 : -1) * 2.5;
          this.fx3d?.spawn(boatX, hy + 1.0, boatZ, { count: 16, color: '#f97316', speed: 12 });
          this.racingAudio?.playCrash();
          this._showBanner('HULL IMPACT!', 1.0);
        }
      } else if (!h.nearMissed && this.dist > h.dist + 2 && dDist < 8 && dLat < h.radius + 3.8) {
        h.nearMissed = true;
        this.nearMisses++;
        this.stuntScore += 120;
        this.nitro = Math.min(100, this.nitro + 12);
        this.racingAudio?.playPickup();
        this._showBanner('NEAR MISS! +NITRO', 0.85);
      }
    }

    // Update AI Rivals
    for (const r of this.rivals) {
      if (!r.finished) {
        const rs = this.spline.sampleAt(Math.min(this.totalDist, r.dist));
        const cornerSlow = Math.max(0.76, 1 - Math.abs(rs.curvature) * 0.25);
        // Mild rubber-banding
        const gap = this.dist - r.dist;
        const rubber = THREE.MathUtils.clamp(gap * 0.08, -7, 9);
        const targetSpd = r.basePace * cornerSlow + rubber;
        r.speed = THREE.MathUtils.lerp(r.speed, targetSpd, dt * 2.2);
        r.dist += r.speed * dt;
        r.targetLat = Math.sin(this.animTime * 0.65 + r.weavePhase) * (this.channelHalf * 0.55);
        r.lat = THREE.MathUtils.lerp(r.lat, r.targetLat, dt * 1.4);

        const ry = this.getWaveHeight(r.dist, r.lat, this.animTime);
        const rPos = this.spline.sampleAt(Math.min(this.totalDist, r.dist));
        r.rig.group.position.set(
          rPos.pos.x + rPos.right.x * r.lat,
          ry,
          rPos.pos.z + rPos.right.z * r.lat
        );
        r.rig.group.rotation.y = Math.atan2(-rPos.tangent.x, -rPos.tangent.z);
        r.rig.propGroup.rotation.z += (12 + r.speed * 0.5) * dt;

        if (r.dist >= this.totalDist) {
          r.finished = true;
          r.finishTime = this.elapsedTime;
        }
      }
    }

    // Animate Ocean Swell & Scrolling Water Texture
    this._updateOceanVertices();
    this.waterTex.offset.y -= this.speed * dt * 0.008;

    // Update Camera & Audio
    this._updateCamera(dt, isNitroActive ? 1 : 0);
    this.racingAudio?.update({
      speedRatio: Math.min(1, this.speed / 100),
      rpmRatio: Math.min(1, 0.15 + (this.speed / 100) * 0.85),
      braking: brake,
      drifting: Math.abs(steer) > 0.5 && this.speed > 40,
      boosting: isNitroActive || this.boostTimer > 0.1,
      rain: this.biome.isRain
    });

    // Report live score
    const liveScore = this.dist * 0.5 + this.slalomChain * 130 + this.buoysCleared * 60 + this.stuntScore;
    this.reportScore(liveScore);

    // Win & Fail State Checks
    if (this.hull <= 0) {
      this.racingAudio?.playCrash();
      this.failGame();
      return;
    }
    if (this.timeLeft <= 0) {
      this.failGame();
      return;
    }
    if (this.dist >= this.totalDist) {
      this._evaluateFinish();
    }
  }

  _evaluateFinish() {
    const rank = this._getPlayerRank();
    if (this.isBossDuel && rank > 1) {
      this.failGame();
      return;
    }
    if (this.stageMode.id === 'SPRINT' && rank > 3) {
      this.failGame();
      return;
    }

    let stars = 2;
    if (this.isBossDuel) {
      stars = this.hull >= 65 ? 3 : 2;
    } else if (this.stageMode.id === 'SPRINT') {
      stars = rank === 1 ? 3 : (rank === 2 ? 2 : 1);
    } else if (this.stageMode.id === 'SLALOM') {
      stars = this.buoysCleared >= this.targetSlalom && this.maxSlalomChain >= 5 ? 3 : (this.buoysCleared >= this.targetSlalom ? 2 : 1);
    } else if (this.stageMode.id === 'STUNT') {
      const stunts = this.jumpsLanded + this.nearMisses;
      stars = stunts >= this.targetStunts ? 3 : (stunts >= Math.ceil(this.targetStunts * 0.6) ? 2 : 1);
    } else if (this.stageMode.id === 'TIME') {
      stars = this.elapsedTime <= this.parTime ? 3 : (this.elapsedTime <= this.parTime + 12 ? 2 : 1);
    } else {
      stars = this.hull >= 70 && rank <= 2 ? 3 : (this.hull >= 35 ? 2 : 1);
    }

    this.racingAudio?.playVictory();
    this.finishStage(stars);
  }

  _getPlayerRank() {
    let ahead = 0;
    for (const r of this.rivals) {
      if (r.dist > this.dist) ahead++;
    }
    return ahead + 1;
  }

  _updateOceanVertices() {
    if (!this.oceanGeo || !this.oceanVertexMeta) return;
    const pos = this.oceanGeo.getAttribute('position');
    const meta = this.oceanVertexMeta;
    for (let i = 0; i < pos.count; i++) {
      const m = meta[i];
      // Only animate vertices reasonably near the player for 60 FPS performance
      if (Math.abs(m.dist - this.dist) < 340) {
        pos.setY(i, this.getWaveHeight(m.dist, m.lat, this.animTime));
      }
    }
    pos.needsUpdate = true;
  }

  _updateCamera(dt, boostRatio) {
    const cam = this.ctx3d.camera;
    const s = this.spline.sampleAt(Math.min(this.totalDist, this.dist));
    const mode = CAMERA_MODES[this.camIdx];
    this.playerRig.cockpitRig.visible = mode === 'COCKPIT';

    const targetFov = mode === 'COCKPIT' ? 76 : (62 + Math.min(15, (this.speed / 100) * 10 + boostRatio * 6));
    cam.fov = THREE.MathUtils.lerp(cam.fov, targetFov, Math.min(1, dt * 6));
    cam.updateProjectionMatrix();

    const bx = this.boat.position.x;
    const by = this.boat.position.y;
    const bz = this.boat.position.z;

    if (mode === 'COCKPIT') {
      const helmPos = new THREE.Vector3(bx, by + 1.25, bz)
        .addScaledVector(s.tangent, -0.35);
      const lookPos = new THREE.Vector3(bx, by + 1.05, bz)
        .addScaledVector(s.tangent, 28);
      cam.position.copy(helmPos);
      cam.lookAt(lookPos);
    } else {
      const backDist = mode === 'LOW-WAKE' ? 7.5 : 11.5;
      const heightOff = mode === 'LOW-WAKE' ? 2.4 : 4.6;
      const desiredPos = new THREE.Vector3(bx, by + heightOff, bz)
        .addScaledVector(s.tangent, -backDist);
      const desiredLook = new THREE.Vector3(bx, by + 1.2, bz)
        .addScaledVector(s.tangent, 24);

      this.camPos.lerp(desiredPos, Math.min(1, dt * 9));
      this.camLook.lerp(desiredLook, Math.min(1, dt * 11));
      cam.position.copy(this.camPos);
      if (this.shakeAmt > 0) {
        cam.position.x += (Math.random() - 0.5) * this.shakeAmt;
        cam.position.y += (Math.random() - 0.5) * this.shakeAmt * 0.6;
      }
      cam.lookAt(this.camLook);
    }
  }

  renderHud() {
    if (!this.racingHud) return;
    const rank = this._getPlayerRank();
    const totalRacers = this.rivals.length + 1;
    const suffix = rank === 1 ? 'st' : (rank === 2 ? 'nd' : (rank === 3 ? 'rd' : 'th'));

    let countdownText = '';
    let countdownColor = '#ffc94a';
    if (!this.raceStarted) {
      if (this.countdownTimer > 1.7) countdownText = '3';
      else if (this.countdownTimer > 0.85) countdownText = '2';
      else {
        countdownText = '1';
        countdownColor = '#38bdf8';
      }
    }

    let objText = `SLALOM ${this.buoysCleared}/${this.buoys.length} • CHAIN x${this.slalomChain}`;
    if (this.stageMode.id === 'STUNT') {
      objText = `JUMPS ${this.jumpsLanded} • NEAR-MISS ${this.nearMisses} (GOAL ${this.targetStunts})`;
    } else if (this.stageMode.id === 'TIME') {
      objText = `PAR ${this.parTime}s • ELAPSED ${this.elapsedTime.toFixed(1)}s`;
    }

    const playerXZ = { x: this.boat.position.x, z: this.boat.position.z };
    const rivalXZs = this.rivals.map((r) => ({ x: r.rig.group.position.x, z: r.rig.group.position.z }));

    this.racingHud.update({
      zone: this.biome.name,
      stageLabel: `STAGE ${this.level} / 30 • ${this.stageMode.label}`,
      posText: `${rank}${suffix} / ${totalRacers}`,
      gapText: rank === 1 ? 'P1 LEAD' : `SLALOM x${this.slalomChain}`,
      timeLeft: this.timeLeft,
      metaText: `${this.biome.weather} • ${this.stageMode.hint}`,
      progress: Math.min(1, this.dist / this.totalDist),
      objectiveText: objText,
      speedKmh: Math.round(this.speed * 1.9),
      rpmRatio: Math.min(1, 0.12 + (this.speed / 105) * 0.88),
      gear: this.y > this.getWaveHeight(this.dist, this.lat, this.animTime) + 0.35 ? 'AIR' : (this.speed > 78 ? 'OVR' : 'PLN'),
      nitro: this.nitro,
      tokens: this.buoysCleared,
      camName: CAMERA_MODES[this.camIdx],
      hp: this.hull,
      driftScore: this.slalomChain > 1 ? this.slalomChain * 130 : 0,
      driftMult: 1 + this.slalomChain * 0.2,
      countdownText,
      countdownColor,
      banner: this.paused ? 'PAUSED — PRESS P TO RESUME' : this.bannerText,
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

export default AquaRushArchipelagoGP;
