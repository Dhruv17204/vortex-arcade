import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture, createVehicleMesh } from '../shared/v2/three-kit.js';
import { createPBRTextureSet } from '../shared/v2/aaa-3d-assets.js';
import { createCockpitRig, animateVehicleRig } from '../shared/v2/racing-assets.js';
import { RacingHud } from '../shared/v2/racing-hud.js';
import { RacingAudioEngine } from '../shared/v2/racing-audio.js';

const ARENA_RADIUS = 74;
const WALL_RADIUS = 79;

const SECTORS = [
  {
    name: 'LIMESTONE PIT',
    weather: 'DUSTY SUN',
    bg: 0x3b2f26,
    fogColor: 0x7c5e42,
    fogDensity: 0.0052,
    skyColor: 0xfde68a,
    groundColor: 0x92400e,
    sunColor: 0xfef3c7,
    floorTint: 0xc28e4c,
    rockTint: 0x78716c,
    mudTint: 0x452a16,
    night: false
  },
  {
    name: 'RED CLAY MUDWORKS',
    weather: 'MUD SQUALL',
    bg: 0x3d2219,
    fogColor: 0x6d3624,
    fogDensity: 0.0062,
    skyColor: 0xfdba74,
    groundColor: 0x7c2d12,
    sunColor: 0xffedd5,
    floorTint: 0xa8432a,
    rockTint: 0x5c2e24,
    mudTint: 0x2b1710,
    night: false
  },
  {
    name: 'TIMBER GORGE BRIDGES',
    weather: 'ALPINE MIST',
    bg: 0x1e2e2a,
    fogColor: 0x334e48,
    fogDensity: 0.0058,
    skyColor: 0xbae6fd,
    groundColor: 0x365314,
    sunColor: 0xe0f2fe,
    floorTint: 0x6b705c,
    rockTint: 0x475569,
    mudTint: 0x292524,
    night: false
  },
  {
    name: 'BASALT CRUSHER YARD',
    weather: 'SMOG HAZE',
    bg: 0x1c212b,
    fogColor: 0x2d3748,
    fogDensity: 0.0064,
    skyColor: 0x94a3b8,
    groundColor: 0x1e293b,
    sunColor: 0xe2e8f0,
    floorTint: 0x475569,
    rockTint: 0x334155,
    mudTint: 0x1e1b18,
    night: false
  },
  {
    name: 'FLOODED NIGHT QUARRY',
    weather: 'NIGHT FLOODS',
    bg: 0x070d1c,
    fogColor: 0x0f172a,
    fogDensity: 0.0072,
    skyColor: 0x1e293b,
    groundColor: 0x0f172a,
    sunColor: 0x7dd3fc,
    floorTint: 0x334155,
    rockTint: 0x1e293b,
    mudTint: 0x0b1120,
    night: true
  },
  {
    name: 'MAGMA BLAST PIT',
    weather: 'EMBER STORM',
    bg: 0x1c0a09,
    fogColor: 0x45120c,
    fogDensity: 0.0066,
    skyColor: 0xfb923c,
    groundColor: 0x2a0f0a,
    sunColor: 0xfdba74,
    floorTint: 0x3f231e,
    rockTint: 0x271917,
    mudTint: 0x7c2d12,
    night: true
  }
];

const TORQUE_MODES = [
  { id: '50/50', label: '50/50 4x4 LOCK', mudResist: 0.35, turnRate: 1.0, driftSlip: 0.14, topBonus: 0, climbGrip: 1.25 },
  { id: '30/70', label: '30/70 REAR-BIAS', mudResist: 1.05, turnRate: 1.24, driftSlip: 0.32, topBonus: 3.5, climbGrip: 0.92 },
  { id: '70/30', label: '70/30 FRONT-PULL', mudResist: 0.65, turnRate: 1.12, driftSlip: 0.18, topBonus: 1.5, climbGrip: 1.32 }
];

const CAMERA_MODES = ['CHASE', 'HOOD', 'COCKPIT', 'WIDE STUNT'];

const WHEEL_OFFSETS = [
  { name: 'FL', x: -1.42, z: 1.55, front: true },
  { name: 'FR', x: 1.42, z: 1.55, front: true },
  { name: 'RL', x: -1.42, z: -1.55, front: false },
  { name: 'RR', x: 1.42, z: -1.55, front: false }
];

export class MonsterCrushQuarryArena extends BaseThreeGame {
  getControls() {
    return 'W/S or ↑/↓: Drive & Air Pitch • A/D or ←/→: Steer & Air Roll • Space: Drift • Shift: Torque Boost • Q/E/Tab/T: Axle Split • C: Camera • P: Pause • R: Restart • Touch: On-Screen Pads';
  }

  _getSectorIndex() {
    return Math.min(SECTORS.length - 1, Math.floor((Math.max(1, this.level) - 1) / 5));
  }

  _getStageConfig() {
    const lvl = Math.max(1, Math.min(30, this.level || 1));
    const sector = SECTORS[this._getSectorIndex()];
    const isBoss = lvl % 5 === 0;
    const modeIdx = isBoss ? 4 : ((lvl - 1) % 4);
    const modeNames = ['FREESTYLE CRUSH', 'ELIMINATION HEAT', 'MUD & BRIDGE SPRINT', 'STUNT AIR TRIAL', 'BOSS QUARRY DUEL'];
    const mode = modeNames[modeIdx];

    const targetCrush = isBoss ? 0 : (4 + Math.floor(lvl * 0.65));
    const targetStunt = mode === 'STUNT AIR TRIAL' ? (1600 + lvl * 280) : (mode === 'FREESTYLE CRUSH' ? (700 + lvl * 130) : 0);
    const targetGates = mode === 'MUD & BRIDGE SPRINT' ? (4 + Math.floor(lvl / 6)) : 0;
    const rivalCount = isBoss ? 0 : Math.min(5, 1 + Math.floor((lvl + 2) / 6));
    const timeLimit = isBoss ? (90 + Math.floor(lvl / 5) * 6) : Math.min(120, 74 + Math.floor(lvl * 1.15));
    const bossName = (lvl % 10 === 0) ? 'BEDROCK CRUSHER' : 'THE QUARRY TITAN';
    const bridgeWidth = lvl >= 20 ? 4.6 : (lvl >= 11 ? 5.5 : 6.4);

    return {
      lvl,
      sector,
      isBoss,
      mode,
      targetCrush,
      targetStunt,
      targetGates,
      rivalCount,
      timeLimit,
      bossName,
      bossMaxHp: 100 + Math.max(0, Math.floor(lvl / 5) - 1) * 40,
      bridgeWidth,
      rampScale: 1 + Math.min(0.28, (lvl - 1) * 0.01),
      mudCount: Math.min(6, 2 + Math.floor(lvl / 5)),
      drumCount: Math.min(10, 3 + Math.floor(lvl / 3)),
      dumpTruckCount: lvl >= 6 ? Math.min(3, Math.floor(lvl / 8) + 1) : 0,
      utilityCount: lvl >= 8 ? Math.min(3, Math.floor((lvl - 4) / 7) + 1) : 0,
      boulderCount: lvl >= 12 ? Math.min(4, Math.floor((lvl - 8) / 5) + 1) : 0,
      repairCount: 2,
      hasBridges: lvl >= 3
    };
  }

  getSceneOptions() {
    const s = SECTORS[this._getSectorIndex()];
    return {
      bg: s.bg,
      fogColor: s.fogColor,
      fogDensity: s.fogDensity,
      skyColor: s.skyColor,
      groundColor: s.groundColor,
      sunColor: s.sunColor
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;

    // Replace default BaseThreeGame overlay HUD with RacingHud
    if (this.hud) {
      this.hud.destroy();
      this.hud = null;
    }

    this.cfg = this._getStageConfig();
    this.timeLeft = this.cfg.timeLimit;
    this.totalTime = this.cfg.timeLimit;
    this.crushed = 0;
    this.stuntScore = 0;
    this.gatesCleared = 0;
    this.finishArchActive = false;
    this.finishArchCrossed = false;
    this.comboMult = 1;
    this.comboTimer = 0;

    // Apply optional profile/garage upgrades from BaseThreeGame
    const armorLvl = Number(this.profile?.armor || this.profile?.hull || 0);
    const nitroLvl = Number(this.profile?.nitro || this.profile?.boost || 0);
    const engineLvl = Number(this.profile?.engine || this.profile?.speed || 0);
    this.maxHull = 100 + Math.min(50, Math.max(0, armorLvl) * 10);
    this.hull = this.maxHull;
    this.maxBoost = 100 + Math.min(40, Math.max(0, nitroLvl) * 8);
    this.torqueBoost = this.maxBoost;
    this.engineBonus = Math.min(6, Math.max(0, engineLvl) * 1.2);

    this.torqueModeIdx = 0;
    this.camIdx = 0;
    this.audioStarted = false;
    this.countdownTimer = 2.4;
    this._lastCountdownBeat = 4;

    // Player physics state (true 2D velocity vector + yaw)
    this.x = 0;
    this.z = 36;
    this.y = 0;
    this.vy = 0;
    this.yaw = 0;
    this.speed = 0;
    this.vx = 0;
    this.vz = 0;
    this.steerAngle = 0;
    this.wheelSpin = 0;
    this.chassisPitch = 0;
    this.chassisRoll = 0;
    this.chassisHeave = 0;
    this.airTime = 0;
    this.airPitchAccum = 0;
    this.airRollAccum = 0;
    this.wasAirborne = false;
    this.shakeTimer = 0;
    this.shakeAmp = 0;
    this.bannerMsg = '';
    this.bannerTimer = 0;
    this.driftScore = 0;
    this.driftMult = 1;
    this.wheelCompressions = [0, 0, 0, 0];
    this.wheelSurface = 'dirt';
    this.inMud = false;
    this.mudVignette = 0;
    this.heatTimer = 22;
    this.nearMissCooldown = 0;
    this.camPos = new THREE.Vector3(0, 9, 52);
    this.camLook = new THREE.Vector3(0, 2, 36);
    this._tmpVec = new THREE.Vector3();
    this._tmpLook = new THREE.Vector3();
    this._tmpCamOff = new THREE.Vector3();
    this._tmpLookOff = new THREE.Vector3();
    this._tmpEuler = new THREE.Euler(0, 0, 0, 'YXZ');
    this._tmpQuat = new THREE.Quaternion();
    this._skidColor = new THREE.Color();
    this._hudCleanups = [];
    this.scorchDecals = [];

    this._buildQuarryEnvironment(scene);
    this._buildPlayerTruck(scene);
    this._buildRivalsAndBoss(scene);
    this._buildSkidmarkPool(scene);

    // Racing Audio & RacingHud
    this.racingAudio = new RacingAudioEngine(this.sound, { vehicleClass: 'truck' });
    this.racingHud = new RacingHud(this.canvas, {
      onCameraSwitch: () => this._cycleCamera(),
      onToggleMute: () => this.racingAudio?.toggleMute(),
      onTuneSpec: () => this._cycleTorqueMode(1),
      showMinimap: true
    });
    this._enhanceRacingHud();

    // Build minimap ring around the quarry arena
    const mapPts = [];
    for (let i = 0; i <= 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      mapPts.push({ x: Math.cos(a) * ARENA_RADIUS, z: Math.sin(a) * ARENA_RADIUS });
    }
    this.racingHud.setMinimapSpline(mapPts);

    camera.position.copy(this.camPos);
    camera.lookAt(this.camLook);

    this._showBanner(`${this.cfg.sector.name} • ${this.cfg.mode}`, 2.6);
  }

  _showBanner(msg, dur = 2.0) {
    this.bannerMsg = msg;
    this.bannerTimer = dur;
  }

  _cycleCamera() {
    this.camIdx = (this.camIdx + 1) % CAMERA_MODES.length;
  }

  _cycleTorqueMode(dir = 1) {
    this.torqueModeIdx = (this.torqueModeIdx + dir + TORQUE_MODES.length) % TORQUE_MODES.length;
    const mode = TORQUE_MODES[this.torqueModeIdx];
    this._showBanner(`AXLE SPLIT: ${mode.label}`, 1.3);
    this.racingAudio?.playShift();
  }

  _buildQuarryEnvironment(scene) {
    const sector = this.cfg.sector;

    // 1. Height-varied Quarry Floor with PBR texture
    const pbr = createPBRTextureSet('sand', 16, 16);
    const floorGeo = new THREE.PlaneGeometry(184, 184, 48, 48);
    floorGeo.rotateX(-Math.PI / 2);
    const pos = floorGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      pos.setY(i, this._baseTerrainHeight(vx, vz));
    }
    floorGeo.computeVertexNormals();
    const floorMat = new THREE.MeshStandardMaterial({
      map: pbr.map,
      roughnessMap: pbr.roughnessMap,
      bumpMap: pbr.bumpMap,
      bumpScale: 0.18,
      color: sector.floorTint,
      roughness: 0.9
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.receiveShadow = true;
    scene.add(floor);

    // 2. Terraced Quarry Rock Cliff Walls & Benches
    const stonePbr = createPBRTextureSet('stone', 3, 2);
    const cliffMat = new THREE.MeshStandardMaterial({
      map: stonePbr.map,
      roughnessMap: stonePbr.roughnessMap,
      color: sector.rockTint,
      roughness: 0.92
    });
    const benchMat = new THREE.MeshStandardMaterial({
      map: stonePbr.map,
      color: sector.floorTint,
      roughness: 0.94
    });

    const wallSegments = 20;
    for (let i = 0; i < wallSegments; i++) {
      const ang = (i / wallSegments) * Math.PI * 2;
      const h = 13 + (i % 3) * 4;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(26, h, 12), cliffMat);
      wall.position.set(Math.cos(ang) * WALL_RADIUS, h * 0.5 - 1, Math.sin(ang) * WALL_RADIUS);
      wall.rotation.y = -ang + Math.PI / 2;
      wall.castShadow = true;
      wall.receiveShadow = true;
      scene.add(wall);

      // Lower quarry terrace bench
      if (i % 2 === 0) {
        const bench = new THREE.Mesh(new THREE.BoxGeometry(22, 4.5, 6), benchMat);
        bench.position.set(Math.cos(ang) * (WALL_RADIUS - 5.5), 1.8, Math.sin(ang) * (WALL_RADIUS - 5.5));
        bench.rotation.y = -ang + Math.PI / 2;
        bench.receiveShadow = true;
        scene.add(bench);
      }
    }

    // 3. Industrial Quarry Landmarks (Crusher Tower, Conveyor Chute, Floodlight Gantries, Magma Pools)
    this._buildQuarryLandmarks(scene, sector);

    // 4. Ramps (True wedge geometry with hazard stripes, level-scaled height & placement)
    this.ramps = [];
    const rs = this.cfg.rampScale;
    const rampAngleOff = ((this.cfg.lvl % 5) - 2) * 0.14;
    const rampConfigs = [
      { x: -26, z: -18, yaw: 0.4 + rampAngleOff, w: 10, l: 13, h: 3.8 * rs },
      { x: 26, z: -18, yaw: -0.4 - rampAngleOff, w: 10, l: 13, h: 3.8 * rs },
      { x: 0, z: -36 + (this.cfg.lvl % 3) * 3, yaw: 0, w: 12, l: 14, h: 4.4 * rs },
      { x: -34, z: 20, yaw: 1.1 - rampAngleOff * 0.6, w: 9, l: 12, h: 3.4 * rs },
      { x: 34, z: 20, yaw: -1.1 + rampAngleOff * 0.6, w: 9, l: 12, h: 3.4 * rs }
    ];
    const metalTex = createSurfaceTexture('cyber', 2, 2);
    const rampMat = new THREE.MeshStandardMaterial({
      map: metalTex,
      color: 0xf59e0b,
      roughness: 0.48,
      metalness: 0.45
    });
    const sideMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.5 });

    for (const rc of rampConfigs) {
      const wedge = this._createWedgeGeometry(rc.w, rc.h, rc.l);
      const mesh = new THREE.Mesh(wedge, rampMat);
      const baseH = this._baseTerrainHeight(rc.x, rc.z);
      mesh.position.set(rc.x, baseH, rc.z);
      mesh.rotation.y = rc.yaw;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);

      // Side rails
      for (const sx of [-rc.w * 0.48, rc.w * 0.48]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, rc.l), sideMat);
        rail.position.set(sx, rc.h * 0.52, 0);
        rail.rotation.x = -Math.atan2(rc.h, rc.l);
        mesh.add(rail);
      }

      this.ramps.push({ ...rc, baseH });
    }

    // 5. Sunken Mud Pits
    this.mudPits = [];
    const mudMat = new THREE.MeshStandardMaterial({
      color: sector.mudTint,
      roughness: 0.12,
      metalness: 0.28
    });
    const bermMat = new THREE.MeshStandardMaterial({ color: sector.floorTint, roughness: 0.95 });
    for (let i = 0; i < this.cfg.mudCount; i++) {
      const ang = (i / this.cfg.mudCount) * Math.PI * 2 + 0.55 + (this.cfg.lvl % 4) * 0.18;
      const dist = 22 + (i % 2) * 20;
      const mx = Math.cos(ang) * dist;
      const mz = Math.sin(ang) * dist;
      const rad = 7.2 + (i % 3) * 1.7 + Math.min(1.5, this.cfg.lvl * 0.04);

      const pit = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 0.9, 0.35, 24), mudMat);
      pit.position.set(mx, this._baseTerrainHeight(mx, mz) - 0.12, mz);
      pit.receiveShadow = true;
      scene.add(pit);

      const berm = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.55, 8, 24), bermMat);
      berm.rotation.x = Math.PI / 2;
      berm.position.set(mx, pit.position.y + 0.12, mz);
      scene.add(berm);

      this.mudPits.push({ x: mx, z: mz, r: rad });
    }

    // 6. Elevated Log Bridges over Quarry Chasms (narrowing with level + timber trestle pilings)
    this.bridges = [];
    this.chasms = [];
    if (this.cfg.hasBridges) {
      const woodPbr = createPBRTextureSet('wood', 2, 4);
      const logMat = new THREE.MeshStandardMaterial({
        map: woodPbr.map,
        roughnessMap: woodPbr.roughnessMap,
        color: 0x92400e,
        roughness: 0.85
      });
      const chasmMat = new THREE.MeshStandardMaterial({
        color: sector.night ? 0x030712 : 0x1c1917,
        roughness: 0.95
      });

      const bw = this.cfg.bridgeWidth;
      const bridgeDefs = [
        { x: -46, z: 0, yaw: 0, w: bw, l: 22, h: 2.2 },
        { x: 46, z: 0, yaw: 0, w: bw, l: 22, h: 2.2 }
      ];
      for (const bd of bridgeDefs) {
        // Dark chasm trench underneath
        const chasm = new THREE.Mesh(new THREE.BoxGeometry(bd.w + 7, 1.2, bd.l - 4), chasmMat);
        chasm.position.set(bd.x, -0.58, bd.z);
        chasm.rotation.y = bd.yaw;
        scene.add(chasm);
        this.chasms.push({ x: bd.x, z: bd.z, w: bd.w + 6.5, l: bd.l - 5, yaw: bd.yaw });

        // Bridge deck (timbers)
        const bridgeGroup = new THREE.Group();
        bridgeGroup.position.set(bd.x, bd.h, bd.z);
        bridgeGroup.rotation.y = bd.yaw;

        const deck = new THREE.Mesh(new THREE.BoxGeometry(bd.w, 0.45, bd.l - 6), logMat);
        deck.castShadow = true;
        deck.receiveShadow = true;
        bridgeGroup.add(deck);

        // Timber trestle pilings under bridge
        for (const pz of [-5.5, 0, 5.5]) {
          for (const px of [-bd.w * 0.38, bd.w * 0.38]) {
            const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, bd.h + 1.8, 8), logMat);
            piling.position.set(px, -bd.h * 0.5 - 0.6, pz);
            piling.castShadow = true;
            bridgeGroup.add(piling);
          }
        }

        // Log rails
        for (const sx of [-bd.w * 0.46, bd.w * 0.46]) {
          const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, bd.l - 6, 8), logMat);
          rail.rotation.x = Math.PI / 2;
          rail.position.set(sx, 0.45, 0);
          rail.castShadow = true;
          bridgeGroup.add(rail);
        }

        // Approach & exit ramps
        for (const dir of [-1, 1]) {
          const app = new THREE.Mesh(this._createWedgeGeometry(bd.w, bd.h, 5), logMat);
          app.position.set(0, -bd.h, dir * (bd.l * 0.5 - 3 + 2.5));
          if (dir === 1) app.rotation.y = Math.PI;
          app.castShadow = true;
          app.receiveShadow = true;
          bridgeGroup.add(app);
        }

        scene.add(bridgeGroup);
        this.bridges.push(bd);
      }
    }

    // 6.5. Dedicated Crush Zone Pads (painted hazard chevrons)
    this.crushZones = [
      { x: -18, z: 6, r: 10 },
      { x: 18, z: 6, r: 10 },
      { x: 0, z: -12, r: 11 }
    ];
    const czPadMat = new THREE.MeshStandardMaterial({
      map: metalTex,
      color: 0x334155,
      roughness: 0.72,
      metalness: 0.25
    });
    const czRingMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.75 });
    for (const cz of this.crushZones) {
      const cy = this._baseTerrainHeight(cz.x, cz.z) + 0.05;
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(cz.r, cz.r, 0.12, 20), czPadMat);
      pad.position.set(cz.x, cy, cz.z);
      pad.receiveShadow = true;
      scene.add(pad);
      const ring = new THREE.Mesh(new THREE.RingGeometry(cz.r - 0.55, cz.r, 24), czRingMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(cz.x, cy + 0.08, cz.z);
      scene.add(ring);
    }

    // 7. Sprint Gates + Finish Arch (unique coordinates for all levels 1-30, directional yaw, Y check)
    this.gates = [];
    this.finishArch = null;
    if (this.cfg.targetGates > 0) {
      const gatePositions = [
        { x: -46, z: 0 }, { x: -28, z: -32 }, { x: 0, z: -50 }, { x: 28, z: -32 },
        { x: 46, z: 0 }, { x: 28, z: 32 }, { x: 0, z: 50 }, { x: -28, z: 32 },
        { x: -16, z: -14 }, { x: 16, z: -14 }
      ];
      const postMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.7 });
      const beamMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35, side: THREE.DoubleSide });
      const count = Math.min(gatePositions.length, this.cfg.targetGates);
      for (let i = 0; i < count; i++) {
        const gp = gatePositions[i];
        const nextGp = gatePositions[(i + 1) % count];
        const gy = this._sampleTerrainRaw(gp.x, gp.z).height;
        const gGroup = new THREE.Group();
        gGroup.position.set(gp.x, gy, gp.z);
        gGroup.rotation.y = Math.atan2(nextGp.x - gp.x, nextGp.z - gp.z);
        for (const sx of [-4.5, 4.5]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 6, 8), postMat);
          post.position.set(sx, 3, 0);
          gGroup.add(post);
        }
        const arch = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.7, 0.7), postMat);
        arch.position.set(0, 6, 0);
        gGroup.add(arch);
        const laser = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 5.5), beamMat.clone());
        laser.position.set(0, 3, 0);
        gGroup.add(laser);
        scene.add(gGroup);
        this.gates.push({ x: gp.x, y: gy, z: gp.z, group: gGroup, laser, active: i === 0, cleared: false });
      }
      this.cfg.targetGates = count;

      // Finish Arch at South Gate (0, z: 48)
      const fy = this._sampleTerrainRaw(0, 48).height;
      const fGroup = new THREE.Group();
      fGroup.position.set(0, fy, 48);
      const finPostMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.8 });
      for (const sx of [-5.5, 5.5]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 7.2, 10), finPostMat);
        p.position.set(sx, 3.6, 0);
        fGroup.add(p);
      }
      const banner = new THREE.Mesh(new THREE.BoxGeometry(11.6, 1.1, 0.9), finPostMat);
      banner.position.set(0, 7.2, 0);
      fGroup.add(banner);
      const fBeam = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 6.4), new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.14, side: THREE.DoubleSide }));
      fBeam.position.set(0, 3.3, 0);
      fGroup.add(fBeam);
      fGroup.visible = false;
      scene.add(fGroup);
      this.finishArch = { x: 0, y: fy, z: 48, group: fGroup, beam: fBeam };
    }

    // 8. Crushable Junk Cars (safe-spawned inside Crush Zones & clear arena lanes, avoiding mud/chasms/ramps)
    this.junkCars = [];
    const totalCars = Math.max(10, this.cfg.targetCrush + 6);
    for (let i = 0; i < totalCars; i++) {
      this._spawnJunkCar(scene, i);
    }

    // 9. Explosive Fuel Drums (safe-spawned away from mud/chasms/ramps/start)
    this.drums = [];
    const drumGeo = new THREE.CylinderGeometry(0.65, 0.65, 1.5, 12);
    const drumMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4, metalness: 0.3 });
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    for (let i = 0; i < this.cfg.drumCount; i++) {
      const pt = this._findSafePoint(20 + (i % 4) * 11, (i / this.cfg.drumCount) * Math.PI * 2 + 0.9);
      const dy = this._sampleTerrainRaw(pt.x, pt.z).height;
      const dg = new THREE.Group();
      const body = new THREE.Mesh(drumGeo, drumMat);
      body.position.y = 0.75;
      body.castShadow = true;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.67, 0.67, 0.25, 12), stripeMat);
      band.position.y = 0.75;
      dg.add(body, band);
      dg.position.set(pt.x, dy, pt.z);
      scene.add(dg);
      this.drums.push({ mesh: dg, x: pt.x, y: dy, z: pt.z, exploded: false, nearMissCooldown: 0 });
    }

    // 9.5. Hull Repair Pickups
    this.repairPickups = [];
    const repMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.85, roughness: 0.25 });
    for (let i = 0; i < this.cfg.repairCount; i++) {
      const pt = this._findSafePoint(26, i * Math.PI + 0.4);
      const ry = this._sampleTerrainRaw(pt.x, pt.z).height + 1.1;
      const rg = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), repMat);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.32, 0.32), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.3, 0.32), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      rg.add(box, crossH, crossV);
      rg.position.set(pt.x, ry, pt.z);
      scene.add(rg);
      this.repairPickups.push({ mesh: rg, x: pt.x, y: ry, z: pt.z, respawnTimer: 0 });
    }

    // 10. Moving Quarry Traffic Tiers (Armored Dump Trucks, Utility Pickups, Rolling Boulders)
    this.dumpTrucks = [];
    const spdScale = 1 + Math.min(0.45, this.cfg.lvl * 0.015);
    for (let i = 0; i < this.cfg.dumpTruckCount; i++) {
      const dtMesh = this._createDumpTruckMesh();
      const orbitR = 28 + i * 15;
      const ang = i * 2.1;
      dtMesh.position.set(Math.cos(ang) * orbitR, 0, Math.sin(ang) * orbitR);
      scene.add(dtMesh);
      this.dumpTrucks.push({
        kind: 'dump',
        mesh: dtMesh,
        orbitR,
        ang,
        speed: (0.28 + i * 0.05) * spdScale * (i % 2 === 0 ? 1 : -1),
        radius: 4.2,
        dmg: 14,
        nearMissCooldown: 0
      });
    }
    for (let i = 0; i < this.cfg.utilityCount; i++) {
      const uMesh = createVehicleMesh({ bodyColor: 0xf97316, accentColor: 0xfef08a, style: 'pickup' });
      const orbitR = 20 + i * 14;
      const ang = i * 2.7 + 1.0;
      uMesh.position.set(Math.cos(ang) * orbitR, 0, Math.sin(ang) * orbitR);
      scene.add(uMesh);
      this.dumpTrucks.push({
        kind: 'utility',
        mesh: uMesh,
        orbitR,
        ang,
        speed: (0.48 + i * 0.08) * spdScale * (i % 2 === 0 ? -1 : 1),
        radius: 3.1,
        dmg: 9,
        nearMissCooldown: 0
      });
    }
    const boulderGeo = new THREE.DodecahedronGeometry(1.55, 1);
    const boulderMat = new THREE.MeshStandardMaterial({ color: sector.rockTint, roughness: 0.92 });
    for (let i = 0; i < this.cfg.boulderCount; i++) {
      const bMesh = new THREE.Mesh(boulderGeo, boulderMat);
      bMesh.castShadow = true;
      const orbitR = 24 + i * 11;
      const ang = i * 1.6 + 0.5;
      bMesh.position.set(Math.cos(ang) * orbitR, 1.5, Math.sin(ang) * orbitR);
      scene.add(bMesh);
      this.dumpTrucks.push({
        kind: 'boulder',
        mesh: bMesh,
        orbitR,
        ang,
        speed: (0.42 + i * 0.07) * spdScale * (i % 2 === 0 ? 1 : -1),
        radius: 2.8,
        dmg: 12,
        nearMissCooldown: 0
      });
    }
  }

  _isSafeSpawn(x, z) {
    if (Math.hypot(x, z) > ARENA_RADIUS - 7) return false;
    if (Math.hypot(x - 0, z - 36) < 9) return false;
    for (const mp of (this.mudPits || [])) {
      if (Math.hypot(x - mp.x, z - mp.z) < mp.r + 2.5) return false;
    }
    for (const ch of (this.chasms || [])) {
      if (Math.abs(x - ch.x) <= ch.w * 0.62 && Math.abs(z - ch.z) <= ch.l * 0.62) return false;
    }
    for (const rc of (this.ramps || [])) {
      if (Math.hypot(x - rc.x, z - rc.z) < Math.max(rc.w, rc.l) * 0.65) return false;
    }
    return true;
  }

  _findSafePoint(baseRad, baseAng) {
    for (let k = 0; k < 16; k++) {
      const a = baseAng + k * 0.42;
      const r = Math.min(ARENA_RADIUS - 10, Math.max(12, baseRad + (k % 3) * 5 - 4));
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (this._isSafeSpawn(x, z)) return { x, z };
    }
    return { x: Math.cos(baseAng) * 14, z: Math.sin(baseAng) * 14 };
  }

  _spawnJunkCar(scene, idx, existingCar = null) {
    const cols = [0xef4444, 0x3b82f6, 0xeab308, 0xa855f7, 0xec4899, 0x14b8a6];
    let jx = 0;
    let jz = 0;
    if (this.crushZones && idx % 2 === 0) {
      const cz = this.crushZones[idx % this.crushZones.length];
      const a = idx * 1.9 + Math.random() * 0.5;
      const r = 2 + (idx % 3) * 2.4;
      jx = cz.x + Math.cos(a) * r;
      jz = cz.z + Math.sin(a) * r;
    } else {
      const pt = this._findSafePoint(16 + ((idx * 11) % 42), (idx * 0.78) + (idx % 3) * 0.25);
      jx = pt.x;
      jz = pt.z;
    }
    const jy = this._sampleTerrainRaw(jx, jz).height;
    if (existingCar) {
      existingCar.crushed = false;
      existingCar.x = jx;
      existingCar.y = jy;
      existingCar.z = jz;
      existingCar.mesh.scale.set(1, 1, 1);
      existingCar.mesh.rotation.set(0, idx * 0.8, 0);
      existingCar.mesh.position.set(jx, jy + 8, jz);
      existingCar.dropY = jy;
      return existingCar;
    }
    const car = createVehicleMesh({ bodyColor: cols[idx % cols.length], accentColor: 0x111827, style: 'hypercar' });
    car.position.set(jx, jy, jz);
    car.rotation.y = idx * 0.8 + Math.PI * 0.5;
    scene.add(car);
    const entry = { mesh: car, x: jx, y: jy, z: jz, dropY: jy, crushed: false };
    this.junkCars.push(entry);
    return entry;
  }

  _buildQuarryLandmarks(scene, sector) {
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 });
    const hazardMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.5 });

    // Rock Crusher Tower & Animated Conveyor Chute at North Rim
    const tower = new THREE.Group();
    tower.position.set(0, 0, -WALL_RADIUS + 4);
    const silo = new THREE.Mesh(new THREE.CylinderGeometry(5, 5.5, 22, 10), steelMat);
    silo.position.y = 11;
    const chute = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 18), hazardMat);
    chute.position.set(0, 14, 9);
    chute.rotation.x = 0.35;
    const crusherDrum = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 4.2, 10), steelMat);
    crusherDrum.rotation.z = Math.PI / 2;
    crusherDrum.position.set(0, 11.2, 16.5);
    tower.add(silo, chute, crusherDrum);
    scene.add(tower);
    this.crusherDrum = crusherDrum;

    // Floodlight Gantries around perimeter (with real PointLight illumination at night)
    const bulbColor = sector.night ? 0x7dd3fc : 0xfef08a;
    const bulbMat = new THREE.MeshBasicMaterial({ color: bulbColor });
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const gx = Math.cos(ang) * (WALL_RADIUS - 3);
      const gz = Math.sin(ang) * (WALL_RADIUS - 3);
      const gantry = new THREE.Group();
      gantry.position.set(gx, 0, gz);
      gantry.rotation.y = -ang + Math.PI * 0.5;
      const pole = new THREE.Mesh(new THREE.BoxGeometry(0.9, 18, 0.9), steelMat);
      pole.position.y = 9;
      const head = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.4, 1.2), steelMat);
      head.position.set(0, 18, 0);
      const lightFace = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.0), bulbMat);
      lightFace.position.set(0, 18, 0.65);
      gantry.add(pole, head, lightFace);
      if (sector.night) {
        const ptLight = new THREE.PointLight(0x7dd3fc, 55, 72, 1.4);
        ptLight.position.set(0, 17, 2.5);
        gantry.add(ptLight);
      }
      scene.add(gantry);
    }

    if (sector.night) {
      const ambBoost = new THREE.HemisphereLight(0x38bdf8, 0x0f172a, 0.65);
      scene.add(ambBoost);
    }

    // Magma Blast Pit glowing lava vents & ember glow (Sector 6)
    this.lavaPools = [];
    if (this._getSectorIndex() === 5) {
      const lavaMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.3;
        const lx = Math.cos(a) * 56;
        const lz = Math.sin(a) * 56;
        const pool = new THREE.Mesh(new THREE.CircleGeometry(4.6, 16), lavaMat);
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(lx, this._baseTerrainHeight(lx, lz) + 0.08, lz);
        scene.add(pool);
        const glow = new THREE.PointLight(0xf97316, 40, 32, 1.6);
        glow.position.set(lx, pool.position.y + 2.2, lz);
        scene.add(glow);
        this.lavaPools.push({ x: lx, y: pool.position.y, z: lz, glow });
      }
    }
  }

  _createWedgeGeometry(w, h, l) {
    const shape = new THREE.Shape();
    shape.moveTo(-l * 0.5, 0);
    shape.lineTo(l * 0.5, 0);
    shape.lineTo(l * 0.5, h);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
    geo.translate(0, 0, -w * 0.5);
    geo.rotateY(Math.PI * 0.5);
    return geo;
  }

  _createDumpTruckMesh() {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.45, metalness: 0.3 });
    const bedMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.5 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });

    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.2, 2.2), bodyMat);
    cab.position.set(0, 1.9, 2.2);
    cab.castShadow = true;
    const bed = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.0, 4.6), bedMat);
    bed.position.set(0, 2.1, -1.2);
    bed.castShadow = true;
    g.add(cab, bed);

    const wGeo = new THREE.CylinderGeometry(0.95, 0.95, 0.75, 14);
    wGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [[-1.6, 2.0], [1.6, 2.0], [-1.6, -1.8], [1.6, -1.8]]) {
      const w = new THREE.Mesh(wGeo, tireMat);
      w.position.set(wx, 0.95, wz);
      w.castShadow = true;
      g.add(w);
    }
    return g;
  }

  _createMonsterTruckRig({ bodyColor = 0x22c55e, accentColor = 0xfacc15, scale = 1.0, withCockpit = false } = {}) {
    const root = new THREE.Group();
    const chassisPivot = new THREE.Group();
    root.add(chassisPivot);

    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: bodyColor,
      metalness: 0.68,
      roughness: 0.22,
      clearcoat: 0.9
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.5, roughness: 0.5 });
    const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, emissive: accentColor, emissiveIntensity: 0.45, roughness: 0.3 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, metalness: 0.9, roughness: 0.1, transparent: true, opacity: 0.82 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x0b0f17, roughness: 0.85 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.88, roughness: 0.2 });

    const exteriorHide = [];

    // Main lower frame + lifted monster body
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.45, 4.1), darkMat);
    frame.position.y = 1.25;
    frame.castShadow = true;
    chassisPivot.add(frame);

    const body = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.85, 4.35), bodyMat);
    body.position.y = 1.65;
    body.castShadow = true;
    chassisPivot.add(body);
    exteriorHide.push(body);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.78, 1.95), glassMat);
    cab.position.set(0, 2.38, -0.05);
    cab.castShadow = true;
    chassisPivot.add(cab);
    exteriorHide.push(cab);

    // Flared Fenders over 4 wheel arches
    for (const wo of WHEEL_OFFSETS) {
      const fender = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 1.35), darkMat);
      fender.position.set(wo.x * 0.88, 1.88, wo.z);
      chassisPivot.add(fender);
      exteriorHide.push(fender);
    }

    // Exposed V8 Supercharger Scoop on Hood
    const blower = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.38, 0.92), rimMat);
    blower.position.set(0, 2.22, 1.25);
    chassisPivot.add(blower);
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.22, 0.35), accentMat);
    intake.position.set(0, 2.45, 1.48);
    chassisPivot.add(intake);

    // Roll cage roof & tubular A-pillars (A-pillars stay visible in cockpit for immersion)
    const cage = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.14, 1.75), accentMat);
    cage.position.set(0, 2.8, -0.15);
    chassisPivot.add(cage);
    exteriorHide.push(cage);

    for (const sx of [-0.9, 0.9]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.95, 6), accentMat);
      pillar.position.set(sx, 2.38, 0.85);
      pillar.rotation.x = -0.35;
      chassisPivot.add(pillar);
    }

    // Bullbar bumper & Front steering tie-rod
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.42, 0.42), accentMat);
    bumper.position.set(0, 1.38, 2.28);
    chassisPivot.add(bumper);
    const tieRod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6), rimMat);
    tieRod.rotation.z = Math.PI / 2;
    tieRod.position.set(0, 0.92, 1.55);
    root.add(tieRod);

    // Headlights, Night Light Cones & Taillights
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
    const brakeMat = new THREE.MeshStandardMaterial({ color: 0xff1e4d, emissive: 0xff1e4d, emissiveIntensity: 1.6 });
    const brakeMeshes = [brakeMat];
    const isNight = !!this.cfg?.sector?.night;
    const beamConeGeo = isNight ? new THREE.ConeGeometry(2.4, 14, 12, 1, true) : null;
    if (beamConeGeo) beamConeGeo.rotateX(Math.PI / 2);
    const beamConeMat = isNight ? new THREE.MeshBasicMaterial({
      color: 0xfef9c3,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      side: THREE.DoubleSide
    }) : null;
    for (const sx of [-0.78, 0.78]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.14), headMat);
      hl.position.set(sx, 1.68, 2.2);
      chassisPivot.add(hl);
      if (isNight && beamConeGeo && beamConeMat) {
        const beam = new THREE.Mesh(beamConeGeo, beamConeMat);
        beam.position.set(sx, 1.55, 9.2);
        chassisPivot.add(beam);
      }
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.14), brakeMat);
      tl.position.set(sx, 1.68, -2.2);
      chassisPivot.add(tl);
    }

    // Dual Exhaust Stacks + Dual-Stage Cyan/Amber Boost Flames
    const nitroFlames = [];
    const flameGeo = new THREE.ConeGeometry(0.24, 1.35, 8);
    flameGeo.rotateX(-Math.PI / 2);
    const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 });
    const innerFlameGeo = new THREE.ConeGeometry(0.13, 0.85, 8);
    innerFlameGeo.rotateX(-Math.PI / 2);
    const innerFlameMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.95 });
    for (const ex of [-0.62, 0.62]) {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.1, 8), darkMat);
      stack.position.set(ex, 2.45, -1.55);
      chassisPivot.add(stack);

      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.set(ex, 1.48, -2.8);
      const inner = new THREE.Mesh(innerFlameGeo, innerFlameMat);
      inner.position.set(0, 0, 0.15);
      flame.add(inner);
      flame.visible = false;
      chassisPivot.add(flame);
      nitroFlames.push(flame);
    }

    // 4 Independent Articulated Wheels + Coil-over Shocks + Wishbone Links
    const wheelGeo = new THREE.CylinderGeometry(0.88, 0.88, 0.72, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.75, 10);
    rimGeo.rotateZ(Math.PI / 2);
    const shockGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.95, 8);
    const shockMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.35, metalness: 0.6 });
    const wishboneGeo = new THREE.BoxGeometry(0.85, 0.08, 0.16);

    const wheels = [];
    const wheelHubs = [];
    const frontSteerPivots = [];
    const shocks = [];

    for (const wo of WHEEL_OFFSETS) {
      const hub = new THREE.Group();
      hub.position.set(wo.x, 0.88, wo.z);
      root.add(hub);
      wheelHubs.push(hub);

      const steerPivot = new THREE.Group();
      hub.add(steerPivot);
      if (wo.front) frontSteerPivots.push(steerPivot);

      const wheelSpinGroup = new THREE.Group();
      steerPivot.add(wheelSpinGroup);

      const tire = new THREE.Mesh(wheelGeo, tireMat);
      tire.castShadow = true;
      const rim = new THREE.Mesh(rimGeo, rimMat);
      wheelSpinGroup.add(tire, rim);

      // Visible knobby tread lugs so wheel spin is unmistakable
      const lugGeo = new THREE.BoxGeometry(0.74, 0.14, 0.18);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const lug = new THREE.Mesh(lugGeo, tireMat);
        lug.position.set(0, Math.cos(a) * 0.88, Math.sin(a) * 0.88);
        lug.rotation.x = a;
        wheelSpinGroup.add(lug);
      }
      wheels.push(wheelSpinGroup);

      const shock = new THREE.Mesh(shockGeo, shockMat);
      shock.position.set(wo.x * 0.78, 1.32, wo.z);
      root.add(shock);
      shocks.push(shock);

      const wishbone = new THREE.Mesh(wishboneGeo, darkMat);
      wishbone.position.set(wo.x * 0.56, 1.05, wo.z);
      wishbone.rotation.z = wo.x > 0 ? -0.25 : 0.25;
      root.add(wishbone);
    }

    let cockpitRig = null;
    if (withCockpit) {
      cockpitRig = createCockpitRig(bodyColor);
      cockpitRig.position.set(0, 1.32, 0.15);
      cockpitRig.visible = false;
      chassisPivot.add(cockpitRig);
    }

    root.scale.setScalar(scale);
    root.userData.rig = {
      chassisPivot,
      wheels,
      wheelHubs,
      frontSteerPivots,
      shocks,
      brakeMeshes,
      nitroFlames,
      cockpitRig,
      exteriorHideInCockpit: exteriorHide
    };
    return root;
  }

  _buildPlayerTruck(scene) {
    this.player = this._createMonsterTruckRig({
      bodyColor: 0x22c55e,
      accentColor: 0xfacc15,
      scale: 1.0,
      withCockpit: true
    });
    scene.add(this.player);
  }

  _buildRivalsAndBoss(scene) {
    this.rivals = [];
    this.boss = null;
    const rivalColors = [0xef4444, 0x3b82f6, 0xf97316, 0xa855f7, 0x06b6d4];

    for (let i = 0; i < this.cfg.rivalCount; i++) {
      const ang = (i / Math.max(1, this.cfg.rivalCount)) * Math.PI * 2 + 0.6;
      const rad = 32 + (i % 2) * 14;
      const mesh = this._createMonsterTruckRig({
        bodyColor: rivalColors[i % rivalColors.length],
        accentColor: 0xf8fafc,
        scale: 0.96,
        withCockpit: false
      });
      const rx = Math.cos(ang) * rad;
      const rz = Math.sin(ang) * rad;
      mesh.position.set(rx, 0, rz);
      scene.add(mesh);

      this.rivals.push({
        mesh,
        x: rx,
        z: rz,
        y: 0,
        vy: 0,
        yaw: ang + Math.PI * 0.5,
        speed: 18 + this.level * 0.35,
        baseSpeed: 22 + this.level * 0.45,
        crushed: 0,
        stuntScore: 0,
        gates: 0,
        wheelSpin: 0,
        targetIdx: i,
        nearMissCooldown: 0,
        eliminated: false
      });
    }

    if (this.cfg.isBoss) {
      const bossMesh = this._createMonsterTruckRig({
        bodyColor: 0x991b1b,
        accentColor: 0xf97316,
        scale: 1.48,
        withCockpit: false
      });
      bossMesh.position.set(0, 0, -40);
      scene.add(bossMesh);

      this.boss = {
        mesh: bossMesh,
        name: this.cfg.bossName,
        x: 0,
        z: -40,
        y: 0,
        vy: 0,
        yaw: Math.PI,
        speed: 0,
        maxSpeed: 28 + this.level * 0.28,
        hp: this.cfg.bossMaxHp,
        maxHp: this.cfg.bossMaxHp,
        wheelSpin: 0,
        hitCooldown: 0,
        phase: 1,
        fractured66: false,
        fractured33: false,
        shockwaveTimer: 7.5
      };
    }
  }

  _buildSkidmarkPool(scene) {
    this.skidMax = 160;
    this.skidHead = 0;
    const geo = new THREE.PlaneGeometry(0.75, 1.35);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.48,
      depthWrite: false
    });
    this.skidMesh = new THREE.InstancedMesh(geo, mat, this.skidMax);
    this.skidMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const dummy = new THREE.Object3D();
    dummy.scale.setScalar(0);
    dummy.updateMatrix();
    this._skidColor.setHex(0x141414);
    for (let i = 0; i < this.skidMax; i++) {
      this.skidMesh.setMatrixAt(i, dummy.matrix);
      this.skidMesh.setColorAt(i, this._skidColor);
    }
    this.skidDummy = dummy;
    this.skidTimer = 0;
    scene.add(this.skidMesh);
  }

  _spawnSkidmark(x, y, z, yaw, isMud = false) {
    if (!this.skidMesh) return;
    const d = this.skidDummy;
    d.position.set(x, y + 0.04, z);
    d.rotation.set(0, yaw, 0);
    d.scale.set(isMud ? 1.35 : 1.0, 1, 1);
    d.updateMatrix();
    this.skidMesh.setMatrixAt(this.skidHead, d.matrix);
    this._skidColor.setHex(isMud ? this.cfg.sector.mudTint : 0x141414);
    this.skidMesh.setColorAt(this.skidHead, this._skidColor);
    this.skidHead = (this.skidHead + 1) % this.skidMax;
    this.skidMesh.instanceMatrix.needsUpdate = true;
    if (this.skidMesh.instanceColor) this.skidMesh.instanceColor.needsUpdate = true;
  }

  _baseTerrainHeight(x, z) {
    const r = Math.hypot(x, z);
    const bowl = Math.max(0, (r - 58) * 0.08);
    const phase = (this.cfg?.lvl || 1) * 0.45;
    const undul = Math.sin(x * 0.065 + phase) * Math.cos(z * 0.065 - phase * 0.5) * 0.65 + Math.sin((x + z) * 0.04 + phase) * 0.35;
    return bowl + undul;
  }

  _sampleTerrainRaw(x, z) {
    let height = this._baseTerrainHeight(x, z);
    let surface = 'dirt';

    // Check Mud Pits
    if (this.mudPits) {
      for (const mp of this.mudPits) {
        const d = Math.hypot(x - mp.x, z - mp.z);
        if (d < mp.r) {
          const factor = 1 - d / mp.r;
          height -= 0.45 * factor;
          surface = 'mud';
        }
      }
    }

    // Check Ramps (follow ramp slope!)
    if (this.ramps) {
      for (const rc of this.ramps) {
        const dx = x - rc.x;
        const dz = z - rc.z;
        const cosY = Math.cos(-rc.yaw);
        const sinY = Math.sin(-rc.yaw);
        const lx = dx * cosY - dz * sinY;
        const lz = dx * sinY + dz * cosY;
        if (Math.abs(lx) <= rc.w * 0.52 && Math.abs(lz) <= rc.l * 0.52) {
          const t = (lz + rc.l * 0.5) / rc.l; // 0 at low end, 1 at high lip
          const rampY = rc.baseH + Math.max(0, Math.min(1, t)) * rc.h;
          if (rampY > height) {
            height = rampY;
            surface = 'ramp';
          }
        }
      }
    }

    // Check Bridges & Chasms
    if (this.bridges) {
      for (const bd of this.bridges) {
        const dx = x - bd.x;
        const dz = z - bd.z;
        if (Math.abs(dx) <= bd.w * 0.55 && Math.abs(dz) <= bd.l * 0.55) {
          const halfDeck = (bd.l - 6) * 0.5;
          let bridgeY = bd.h;
          if (Math.abs(dz) > halfDeck) {
            const rampDist = bd.l * 0.5 - Math.abs(dz);
            bridgeY = Math.max(0, (rampDist / 5) * bd.h);
          }
          if (bridgeY > height) {
            height = bridgeY;
            surface = 'bridge';
          }
        }
      }
    }

    if (surface !== 'bridge' && this.chasms) {
      for (const ch of this.chasms) {
        if (Math.abs(x - ch.x) <= ch.w * 0.5 && Math.abs(z - ch.z) <= ch.l * 0.5) {
          height = -2.2;
          surface = 'chasm';
        }
      }
    }

    return { height, surface };
  }

  _readInputs() {
    const t = this.racingHud?.touch || {};
    const throttle = ((this.input.anyDown(['KeyW', 'ArrowUp']) || t.up) ? 1 : 0) -
                     ((this.input.anyDown(['KeyS', 'ArrowDown']) || t.down) ? 1 : 0);
    const steer = ((this.input.anyDown(['KeyD', 'ArrowRight']) || t.right) ? 1 : 0) -
                  ((this.input.anyDown(['KeyA', 'ArrowLeft']) || t.left) ? 1 : 0);
    const drift = this.input.anyDown(['Space']) || !!t.drift;
    const boost = this.input.anyDown(['ShiftLeft', 'ShiftRight']) || !!t.nitro;

    if (this.input.consumePress('KeyQ') || this.input.consumePress('Tab')) {
      this._cycleTorqueMode(-1);
    } else if (this.input.consumePress('KeyE') || this.input.consumePress('KeyT')) {
      this._cycleTorqueMode(1);
    }
    if (this.input.consumePress('KeyC')) {
      this._cycleCamera();
    }

    if (!this.audioStarted && (throttle !== 0 || steer !== 0 || boost || drift)) {
      this.audioStarted = true;
      this.racingAudio?.start();
    }

    return { throttle, steer, drift, boost };
  }

  update(dt) {
    const { throttle, steer, drift, boost } = this._readInputs();
    const tMode = TORQUE_MODES[this.torqueModeIdx];

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerMsg = '';
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboMult = 1;
    }
    if (this.shakeTimer > 0) this.shakeTimer -= dt;
    if (this.nearMissCooldown > 0) this.nearMissCooldown -= dt;

    // Animate quarry landmarks (crusher drum & magma pulse)
    if (this.crusherDrum) this.crusherDrum.rotation.x += dt * 2.4;
    if (this.lavaPools?.length) {
      const pulse = 36 + Math.sin(performance.now() * 0.005) * 10;
      for (const lp of this.lavaPools) lp.glow.intensity = pulse;
    }

    // 3-2-1 Stage Countdown
    if (this.countdownTimer > 0) {
      this.countdownTimer -= dt;
      const beat = Math.ceil(this.countdownTimer / 0.75);
      if (beat !== this._lastCountdownBeat && beat >= 1 && beat <= 3) {
        this._lastCountdownBeat = beat;
        this.racingAudio?.playCheckpoint?.();
      }
      if (this.countdownTimer <= 0) {
        this._showBanner('CRUSH!', 1.0);
        this.racingAudio?.playShift?.();
      }
      this._updateCamera(dt, false);
      return;
    }

    // 4-Wheel Independent Terrain Sampling
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    const fx = -sinY;
    const fz = -cosY;
    const rx = cosY;
    const rz = -sinY;
    let wheelGroundSum = 0;
    let frontGround = 0;
    let rearGround = 0;
    let leftGround = 0;
    let rightGround = 0;
    let mudWheels = 0;
    let chasmWheels = 0;
    let bridgeWheels = 0;
    let rampWheels = 0;

    for (let i = 0; i < 4; i++) {
      const wo = WHEEL_OFFSETS[i];
      const wx = this.x + wo.x * cosY + wo.z * sinY;
      const wz = this.z - wo.x * sinY + wo.z * cosY;
      const sample = this._sampleTerrainRaw(wx, wz);
      wheelGroundSum += sample.height;
      if (wo.front) frontGround += sample.height;
      else rearGround += sample.height;
      if (wo.x < 0) leftGround += sample.height;
      else rightGround += sample.height;
      if (sample.surface === 'mud') mudWheels++;
      if (sample.surface === 'chasm') chasmWheels++;
      if (sample.surface === 'bridge') bridgeWheels++;
      if (sample.surface === 'ramp') rampWheels++;

      const wheelAirGap = Math.max(0, this.y - sample.height);
      const targetComp = wheelAirGap < 0.35 ? Math.min(0.32, (0.35 - wheelAirGap) * 0.7) : -0.18;
      this.wheelCompressions[i] += (targetComp - this.wheelCompressions[i]) * Math.min(1, dt * 14);
    }

    const avgGround = wheelGroundSum * 0.25;
    this.inMud = mudWheels >= 2;
    this.wheelSurface = mudWheels >= 2 ? 'mud' : (bridgeWheels >= 2 ? 'bridge' : (rampWheels >= 2 ? 'ramp' : 'dirt'));
    const grounded = this.y <= avgGround + 0.32 && this.vy <= 1.2;

    if (this.inMud && Math.abs(this.speed) > 6) {
      this.mudVignette = Math.min(1, this.mudVignette + dt * 2.2);
    } else {
      this.mudVignette = Math.max(0, this.mudVignette - dt * 0.9);
    }

    // Chasm fall recovery
    if (chasmWheels >= 3 && this.y < -1.4) {
      this.hull = Math.max(0, this.hull - 22);
      this.fx3d?.spawn(this.x, this.y + 1, this.z, { count: 18, color: '#ef4444', speed: 12 });
      this.racingAudio?.playCrash();
      this._showBanner('CHASM DROP! -22% HULL', 1.8);
      this.x = 0;
      this.z = 26;
      this.y = 2.0;
      this.vy = 0;
      this.vx *= 0.35;
      this.vz *= 0.35;
      this.speed *= 0.35;
    }

    // Torque Boost & True Slip-Angle Longitudinal/Lateral Drive
    const boosting = boost && this.torqueBoost > 4;
    const maxSpd = (34 + this.engineBonus + tMode.topBonus + (boosting ? 13 : 0)) * (this.inMud && !boosting ? (1 - 0.38 * tMode.mudResist) : 1);

    let fwdSpeed = this.vx * fx + this.vz * fz;
    let latSpeed = this.vx * rx + this.vz * rz;

    if (grounded) {
      if (boosting) {
        fwdSpeed = Math.min(maxSpd, fwdSpeed + 46 * dt);
        this.torqueBoost = Math.max(0, this.torqueBoost - 26 * dt);
        if (Math.random() < 0.45) {
          this.fx3d?.spawn(this.x - sinY * 2, this.y + 0.6, this.z - cosY * 2, { count: 2, color: '#38bdf8', speed: 6, gravity: 5 });
        }
      } else {
        this.torqueBoost = Math.min(this.maxBoost, this.torqueBoost + 8 * dt);
        if (throttle !== 0) {
          const accel = (throttle > 0 ? 32 : 24) * tMode.climbGrip;
          fwdSpeed = THREE.MathUtils.clamp(fwdSpeed + throttle * accel * dt, -18, maxSpd);
        } else {
          fwdSpeed *= Math.pow(this.inMud ? 0.08 : 0.32, dt);
        }
      }

      const slipAngle = Math.abs(latSpeed);
      if ((drift || slipAngle > 4.5) && Math.abs(fwdSpeed) > 8) {
        if (drift) fwdSpeed *= Math.pow(0.82, dt);
        this.driftScore += (Math.abs(fwdSpeed) + slipAngle * 0.6) * dt * 4.2;
        this.driftMult = Math.min(4.0, 1 + this.driftScore / 180);
        this.torqueBoost = Math.min(this.maxBoost, this.torqueBoost + 14 * dt);
      } else if (this.driftScore > 20) {
        const pts = Math.round(this.driftScore * this.driftMult);
        this._awardStunt(pts, `DRIFT +${pts}`);
        this.driftScore = 0;
        this.driftMult = 1;
      } else {
        this.driftScore = Math.max(0, this.driftScore - 40 * dt);
      }

      // Steering + lateral slip-angle decay tuned by TORQUE_MODES.driftSlip
      this.steerAngle += (steer - this.steerAngle) * Math.min(1, dt * 10);
      const steerFactor = (drift ? 2.65 : 2.05) * tMode.turnRate;
      const spdScale = Math.min(1, Math.abs(fwdSpeed) / 7);
      this.yaw -= this.steerAngle * steerFactor * spdScale * dt * (fwdSpeed >= -0.1 ? 1 : -1);

      const slipDecay = drift ? tMode.driftSlip : (this.inMud ? 0.24 : 0.035);
      latSpeed *= Math.pow(slipDecay, dt * 5.5);

      const nSin = Math.sin(this.yaw);
      const nCos = Math.cos(this.yaw);
      this.vx = -nSin * fwdSpeed + nCos * latSpeed;
      this.vz = -nCos * fwdSpeed - nSin * latSpeed;
      this.speed = fwdSpeed;

      // Mud splash particles
      if (this.inMud && Math.abs(this.speed) > 5 && Math.random() < 0.4) {
        this.fx3d?.spawn(this.x, this.y + 0.3, this.z, { count: 2, color: '#78350f', speed: 6, gravity: 10 });
      }

      // Skidmarks / Mud tracks aligned to rear wheels
      this.skidTimer += dt;
      if ((drift || slipAngle > 3.8 || this.inMud || (throttle < 0 && this.speed > 10)) && Math.abs(this.speed) > 6 && this.skidTimer > 0.05) {
        this.skidTimer = 0;
        for (const side of [-1.42, 1.42]) {
          this._spawnSkidmark(
            this.x + side * nCos + 1.55 * nSin,
            avgGround,
            this.z - side * nSin + 1.55 * nCos,
            this.yaw,
            this.inMud
          );
        }
      }
    }

    // Horizontal motion + Ramp launch momentum
    const prevGround = this._sampleTerrainRaw(this.x, this.z).height;
    const nextX = this.x + this.vx * dt;
    const nextZ = this.z + this.vz * dt;
    const nextSample = this._sampleTerrainRaw(nextX, nextZ);

    // Circular quarry cliff boundary collision (radius 74)
    const distFromCenter = Math.hypot(nextX, nextZ);
    if (distFromCenter > ARENA_RADIUS) {
      const nx = nextX / distFromCenter;
      const nz = nextZ / distFromCenter;
      this.x = nx * ARENA_RADIUS;
      this.z = nz * ARENA_RADIUS;
      const vDot = this.vx * nx + this.vz * nz;
      if (vDot > 0) {
        this.vx -= 1.35 * vDot * nx;
        this.vz -= 1.35 * vDot * nz;
      }
      this.speed *= -0.35;
      this.hull = Math.max(0, this.hull - 3);
      this.racingAudio?.playCrash();
    } else {
      this.x = nextX;
      this.z = nextZ;
    }

    // Vertical & Ramp-follow Physics
    const slopeVy = grounded ? (nextSample.height - prevGround) / Math.max(0.005, dt) : 0;
    if (grounded && nextSample.surface === 'ramp' && Math.abs(this.speed) > 12) {
      this.vy = Math.max(this.vy, Math.min(15, slopeVy * 1.15));
    }

    this.vy -= 26 * dt;
    this.y += this.vy * dt;

    // Ground contact & Landing Detection
    if (this.y <= avgGround) {
      if (this.wasAirborne && this.airTime > 0.42) {
        this._handleLanding();
      }
      this.y = avgGround;
      this.vy = Math.max(0, slopeVy * 0.4);
      this.wasAirborne = false;
      this.airTime = 0;
      this.airPitchAccum = 0;
      this.airRollAccum = 0;
    } else {
      this.wasAirborne = true;
      this.airTime += dt;
      // Mid-air pitch & roll stunt controls + gentle auto-level damping near landing
      const pitchInput = throttle;
      const rollInput = steer;
      this.chassisPitch += pitchInput * 3.4 * dt;
      this.chassisRoll -= rollInput * 3.2 * dt;
      this.airPitchAccum += pitchInput * 3.4 * dt;
      this.airRollAccum += rollInput * 3.2 * dt;
      if (pitchInput === 0 && rollInput === 0 && this.vy < 0 && (this.y - avgGround) < 2.4) {
        this.chassisPitch *= Math.pow(0.18, dt);
        this.chassisRoll *= Math.pow(0.18, dt);
      }
    }

    // Grounded chassis pitch/roll from 4-wheel suspension heights + cornering G
    if (!this.wasAirborne) {
      const targetPitch = (frontGround - rearGround) * 0.14 - throttle * 0.055;
      const targetRoll = (leftGround - rightGround) * 0.14 + this.steerAngle * (this.speed / 35) * 0.12;
      this.chassisPitch += (targetPitch - this.chassisPitch) * Math.min(1, dt * 10);
      this.chassisRoll += (targetRoll - this.chassisRoll) * Math.min(1, dt * 10);
    }
    this.chassisHeave *= Math.pow(0.08, dt);
    this.wheelSpin += (this.speed / 0.88) * dt;

    // Update Player Articulated Rig
    this.player.position.set(this.x, this.y, this.z);
    this.player.rotation.y = this.yaw;
    const rig = this.player.userData.rig;
    if (rig) {
      for (let i = 0; i < 4; i++) {
        rig.wheelHubs[i].position.y = 0.88 + this.wheelCompressions[i];
        rig.shocks[i].scale.y = Math.max(0.5, 1 - this.wheelCompressions[i] * 1.4);
      }
      const gearNum = Math.abs(this.speed) < 1 ? 'N' : (this.speed < 0 ? 'R' : String(Math.min(6, 1 + Math.floor(Math.abs(this.speed) / 7))));
      animateVehicleRig(this.player, {
        wheelSpin: -this.wheelSpin,
        steer: -this.steerAngle,
        braking: throttle < 0 && this.speed > 2,
        boosting,
        roll: this.chassisRoll,
        pitch: this.chassisPitch,
        bounceY: this.chassisHeave,
        showCockpit: CAMERA_MODES[this.camIdx] === 'COCKPIT',
        speedKmh: Math.abs(this.speed) * 3.4,
        gear: gearNum,
        rpmRatio: Math.min(1, 0.18 + (Math.abs(this.speed) % 10) / 10 * 0.82),
        nitro: this.torqueBoost
      });
    }

    // Check Junk Car Crushes & Anti-softlock Airdrop
    this._updateJunkCars(dt);

    // Check Fuel Drums & Near-Misses
    this._updateFuelDrums(dt);

    // Check Hull Repair Pickups
    this._updateRepairPickups(dt);

    // Update Moving Quarry Traffic (Dump Trucks, Pickups, Boulders)
    this._updateDumpTrucks(dt);

    // Update Sprint Gates & Finish Arch
    this._updateGates();

    // Update Rivals & Boss
    this._updateRivals(dt);
    this._updateBoss(dt);

    // Update Camera
    this._updateCamera(dt, boosting);

    // Update Audio
    const spdRatio = Math.min(1, Math.abs(this.speed) / 42);
    this.racingAudio?.update({
      speedRatio: spdRatio,
      rpmRatio: Math.min(1, 0.2 + spdRatio * 0.8),
      braking: throttle < 0 && this.speed > 2,
      drifting: drift && Math.abs(this.speed) > 8,
      boosting,
      rain: this.inMud
    });

    // Update Timer & Elimination Heat
    this.timeLeft -= dt;
    if (this.cfg.mode === 'ELIMINATION HEAT') {
      const activeRivals = this.rivals.filter((r) => !r.eliminated);
      if (activeRivals.length > 0) {
        this.heatTimer -= dt;
        const rank = this._computePlayerRank();
        if (this.heatTimer <= 5 && this.heatTimer > 0 && rank > activeRivals.length) {
          this._showBanner(`LAST PLACE! CRUSH NOW (${Math.ceil(this.heatTimer)}s)`, 0.4);
        }
        if (this.heatTimer <= 0) {
          this.heatTimer = 22;
          if (rank > activeRivals.length) {
            this._showBanner('ELIMINATED IN HEAT!', 2.0);
            this.failGame();
            return;
          }
          // Eliminate lowest-scoring rival
          activeRivals.sort((a, b) => (a.crushed * 1000 + a.stuntScore) - (b.crushed * 1000 + b.stuntScore));
          const elim = activeRivals[0];
          if (elim) {
            elim.eliminated = true;
            elim.mesh.visible = false;
            this.fx3d?.spawn(elim.x, elim.y + 1.5, elim.z, { count: 22, color: '#ef4444', speed: 12 });
          }
          this._showBanner(`RIVAL ELIMINATED! P${rank} • ${activeRivals.length - 1} LEFT`, 1.8);
        }
      }
    }

    this._checkStageEnd();
  }

  _handleLanding() {
    const absPitch = Math.abs(((this.chassisPitch % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
    const absRoll = Math.abs(((this.chassisRoll % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI);

    // Check roof slam (upside down)
    if (absPitch > 1.35 || absRoll > 1.35) {
      this.hull = Math.max(0, this.hull - 18);
      this.speed *= 0.35;
      this.vx *= 0.35;
      this.vz *= 0.35;
      this.chassisPitch = 0;
      this.chassisRoll = 0;
      this.shakeTimer = 0.35;
      this.shakeAmp = 0.65;
      this.fx3d?.spawn(this.x, this.y + 1.2, this.z, { count: 20, color: '#ef4444', speed: 12 });
      this.racingAudio?.playCrash();
      this._showBanner('ROOF SLAM! -18% HULL', 1.7);
      return;
    }

    // Clean 4-wheel landing!
    this.chassisHeave = -0.28;
    this.chassisPitch *= 0.25;
    this.chassisRoll *= 0.25;
    const flips = Math.floor(Math.abs(this.airPitchAccum) / 5.1);
    const rolls = Math.floor(Math.abs(this.airRollAccum) / 5.1);
    let bonus = 150;
    const labels = [];
    if (flips > 0) {
      bonus += flips * 500;
      labels.push(this.airPitchAccum < 0 ? `BACKFLIP x${flips}` : `FRONTFLIP x${flips}`);
    }
    if (rolls > 0) {
      bonus += rolls * 450;
      labels.push(`BARREL ROLL x${rolls}`);
    }
    if (this.airTime >= 1.5) {
      bonus += 300;
      labels.push('BIG AIR');
      this.shakeTimer = 0.14;
      this.shakeAmp = 0.22;
    }
    if (labels.length === 0) labels.push('CLEAN LANDING');

    this.torqueBoost = Math.min(this.maxBoost, this.torqueBoost + 18 + flips * 15 + rolls * 15);
    this._awardStunt(bonus, `${labels.join(' + ')} (+${Math.round(bonus * this.comboMult)})`);
    this.fx3d?.spawn(this.x, this.y + 0.4, this.z, { count: 16, color: '#facc15', speed: 9 });
    this.racingAudio?.playCheckpoint();
  }

  _awardStunt(basePts, label) {
    const gained = Math.round(basePts * this.comboMult);
    this.stuntScore += gained;
    this.comboMult = Math.min(5, +(this.comboMult + 0.5).toFixed(1));
    this.comboTimer = 4.2;
    this.reportScore(this.crushed * 250 + this.stuntScore);
    this._showBanner(`${label} • x${this.comboMult.toFixed(1)}`, 1.7);
  }

  _awardNearMiss(label = 'NEAR MISS') {
    if (this.nearMissCooldown > 0 || Math.abs(this.speed) < 16) return;
    this.nearMissCooldown = 0.9;
    this.torqueBoost = Math.min(this.maxBoost, this.torqueBoost + 12);
    this._awardStunt(120, `${label} +12% BOOST`);
  }

  _crushCar(jc) {
    jc.crushed = true;
    jc.mesh.scale.set(1.18, 0.24, 1.12);
    jc.mesh.rotation.z = (Math.random() - 0.5) * 0.35;
    jc.mesh.rotation.x = (Math.random() - 0.5) * 0.18;
    // Spawn scorch/oil decal under wreck (capped at 24)
    if (this.ctx3d?.scene && this.scorchDecals.length < 24) {
      const dec = new THREE.Mesh(
        new THREE.CircleGeometry(2.1, 10),
        new THREE.MeshBasicMaterial({ color: 0x111827, transparent: true, opacity: 0.5, depthWrite: false })
      );
      dec.rotation.x = -Math.PI / 2;
      dec.position.set(jc.x, jc.y + 0.05, jc.z);
      this.ctx3d.scene.add(dec);
      this.scorchDecals.push(dec);
    }
  }

  _updateJunkCars(dt) {
    let activeCount = 0;
    for (const jc of this.junkCars) {
      if (!jc.crushed) {
        activeCount++;
        if (jc.mesh.position.y > jc.dropY) {
          jc.mesh.position.y = Math.max(jc.dropY, jc.mesh.position.y - 16 * dt);
        }
        if (Math.hypot(jc.x - this.x, jc.z - this.z) < 3.8 && this.y < jc.y + 2.6) {
          this._crushCar(jc);
          this.crushed++;
          this.torqueBoost = Math.min(this.maxBoost, this.torqueBoost + 14);
          this.shakeTimer = 0.16;
          this.shakeAmp = 0.28;
          this.fx3d?.spawn(jc.x, jc.y + 1.0, jc.z, { count: 24, color: '#f97316', speed: 15 });
          this.fx3d?.spawn(jc.x, jc.y + 1.4, jc.z, { count: 10, color: '#94a3b8', speed: 9 });
          this.reportScore(this.crushed * 250 + this.stuntScore);
          this.racingAudio?.playCrash();
          if (this.sound?.score) this.sound.score();
          activeCount--;
        }
      }
    }
    // Anti-softlock: dynamically airdrop fresh junk cars if rivals/player deplete targets
    const needed = Math.max(4, (this.cfg.targetCrush - this.crushed) + 2);
    if (activeCount < needed && this.ctx3d?.scene) {
      for (let i = 0; i < this.junkCars.length && activeCount < needed; i++) {
        if (this.junkCars[i].crushed) {
          this._spawnJunkCar(this.ctx3d.scene, i + Math.floor(this.timeLeft), this.junkCars[i]);
          activeCount++;
        }
      }
    }
  }

  _updateFuelDrums(dt) {
    for (const dr of this.drums) {
      if (dr.exploded) continue;
      if (dr.nearMissCooldown > 0) dr.nearMissCooldown -= dt;
      const d = Math.hypot(dr.x - this.x, dr.z - this.z);
      if (d < 2.7 && this.y < dr.y + 2.2) {
        dr.exploded = true;
        dr.mesh.visible = false;
        this.hull = Math.max(0, this.hull - 10);
        this.speed *= 0.6;
        this.vx *= 0.6;
        this.vz *= 0.6;
        this.vy = Math.max(this.vy, 6.5);
        this.shakeTimer = 0.3;
        this.shakeAmp = 0.55;
        this.fx3d?.spawn(dr.x, dr.y + 1.2, dr.z, { count: 28, color: '#ef4444', speed: 18 });
        this.racingAudio?.playCrash();
        this._showBanner('FUEL DRUM BLAST! -10% HULL', 1.4);
      } else if (d < 4.8 && dr.nearMissCooldown <= 0 && Math.abs(this.speed) > 16) {
        dr.nearMissCooldown = 3.0;
        this._awardNearMiss('DRUM GRAZE');
      }
    }
  }

  _updateRepairPickups(dt) {
    for (const rp of (this.repairPickups || [])) {
      if (rp.respawnTimer > 0) {
        rp.respawnTimer -= dt;
        if (rp.respawnTimer <= 0) rp.mesh.visible = true;
        continue;
      }
      rp.mesh.rotation.y += dt * 2.2;
      if (Math.hypot(rp.x - this.x, rp.z - this.z) < 3.4 && Math.abs(this.y - rp.y) < 3.0) {
        rp.respawnTimer = 18;
        rp.mesh.visible = false;
        this.hull = Math.min(this.maxHull, this.hull + 25);
        this.fx3d?.spawn(rp.x, rp.y, rp.z, { count: 16, color: '#22c55e', speed: 10 });
        this.racingAudio?.playCheckpoint();
        this._showBanner('HULL REPAIRED +25%!', 1.4);
      }
    }
  }

  _updateDumpTrucks(dt) {
    for (const tr of this.dumpTrucks) {
      if (tr.nearMissCooldown > 0) tr.nearMissCooldown -= dt;
      tr.ang += tr.speed * dt;
      const tx = Math.cos(tr.ang) * tr.orbitR;
      const tz = Math.sin(tr.ang) * tr.orbitR;
      const ty = this._baseTerrainHeight(tx, tz);
      tr.x = tx;
      tr.z = tz;
      tr.y = ty;
      if (tr.kind === 'boulder') {
        tr.mesh.position.set(tx, ty + 1.5, tz);
        tr.mesh.rotation.x += tr.speed * dt * 2.4;
        tr.mesh.rotation.z += dt * 1.4;
      } else {
        tr.mesh.position.set(tx, ty, tz);
        tr.mesh.rotation.y = -tr.ang + (tr.speed > 0 ? 0 : Math.PI);
      }

      const d = Math.hypot(tx - this.x, tz - this.z);
      if (d < tr.radius && this.y < ty + 3.0) {
        this.hull = Math.max(0, this.hull - tr.dmg);
        this.speed = -12;
        this.vx *= -0.4;
        this.vz *= -0.4;
        this.shakeTimer = 0.25;
        this.shakeAmp = 0.45;
        this.fx3d?.spawn(this.x, this.y + 1.5, this.z, { count: 16, color: '#facc15', speed: 12 });
        this.racingAudio?.playCrash();
        this._showBanner(`${tr.kind === 'boulder' ? 'BOULDER' : 'TRAFFIC'} IMPACT! -${tr.dmg}%`, 1.4);
        const pushAng = Math.atan2(this.x - tx, this.z - tz);
        this.x = tx + Math.sin(pushAng) * (tr.radius + 1.0);
        this.z = tz + Math.cos(pushAng) * (tr.radius + 1.0);
      } else if (d < tr.radius + 2.5 && tr.nearMissCooldown <= 0 && Math.abs(this.speed) > 16) {
        tr.nearMissCooldown = 2.5;
        this._awardNearMiss('TRAFFIC NEAR MISS');
      }
    }
  }

  _updateGates() {
    for (let i = 0; i < this.gates.length; i++) {
      const g = this.gates[i];
      if (!g.active || g.cleared) continue;
      if (Math.hypot(g.x - this.x, g.z - this.z) < 5.5 && Math.abs(this.y - g.y) < 4.5) {
        g.cleared = true;
        g.active = false;
        g.laser.material.color.setHex(0x22c55e);
        g.laser.material.opacity = 0.14;
        this.gatesCleared++;
        this.torqueBoost = Math.min(this.maxBoost, this.torqueBoost + 25);
        this.racingAudio?.playCheckpoint();
        if (i + 1 < this.gates.length) {
          this.gates[i + 1].active = true;
          this.gates[i + 1].laser.material.color.setHex(0xfacc15);
          this._showBanner(`GATE ${this.gatesCleared}/${this.cfg.targetGates} CLEARED!`, 1.4);
        } else if (this.finishArch) {
          this.finishArchActive = true;
          this.finishArch.group.visible = true;
          this.finishArch.beam.material.opacity = 0.42;
          this._showBanner('ALL GATES CLEARED! CROSS FINISH ARCH!', 2.2);
        }
      }
    }
    if (this.finishArchActive && !this.finishArchCrossed && this.finishArch) {
      const fa = this.finishArch;
      if (Math.hypot(fa.x - this.x, fa.z - this.z) < 6.2 && Math.abs(this.y - fa.y) < 4.8) {
        this.finishArchCrossed = true;
        this.racingAudio?.playCheckpoint();
      }
    }
  }

  _updateRivals(dt) {
    for (const r of this.rivals) {
      if (r.eliminated) continue;
      if (r.nearMissCooldown > 0) r.nearMissCooldown -= dt;

      let tx = Math.cos(this.timeLeft * 0.4 + r.targetIdx) * 34;
      let tz = Math.sin(this.timeLeft * 0.4 + r.targetIdx) * 34;
      let target = null;
      let bestD = Infinity;

      // In Sprint mode, prioritize next gate
      if (this.cfg.mode === 'MUD & BRIDGE SPRINT' && this.gates.length > 0) {
        const gTarget = this.gates[r.gates % this.gates.length];
        if (gTarget) {
          tx = gTarget.x;
          tz = gTarget.z;
          if (Math.hypot(tx - r.x, tz - r.z) < 6.0) {
            r.gates++;
          }
        }
      } else {
        for (const jc of this.junkCars) {
          if (jc.crushed) continue;
          const d = Math.hypot(jc.x - r.x, jc.z - r.z);
          if (d < bestD) {
            bestD = d;
            target = jc;
          }
        }
        if (target) {
          tx = target.x;
          tz = target.z;
        }
      }

      // Hazard avoidance (chasms, drums, deep mud)
      let avoidX = 0;
      let avoidZ = 0;
      for (const ch of (this.chasms || [])) {
        const dx = r.x - ch.x;
        const dz = r.z - ch.z;
        if (Math.abs(dx) < ch.w * 0.7 && Math.abs(dz) < ch.l * 0.7) {
          avoidX += (dx >= 0 ? 1 : -1) * 18;
          avoidZ += (dz >= 0 ? 1 : -1) * 18;
        }
      }
      for (const dr of (this.drums || [])) {
        if (dr.exploded) continue;
        const d = Math.hypot(r.x - dr.x, r.z - dr.z);
        if (d < 6) {
          avoidX += (r.x - dr.x) * 3;
          avoidZ += (r.z - dr.z) * 3;
        }
      }

      const desiredYaw = Math.atan2(r.x - (tx + avoidX), r.z - (tz + avoidZ));
      const diff = ((desiredYaw - r.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      r.yaw += THREE.MathUtils.clamp(diff, -2.4 * dt, 2.4 * dt);

      // Corner braking & rubber-banding
      const turnBrake = Math.abs(diff) > 0.7 ? 0.72 : 1.0;
      const sample = this._sampleTerrainRaw(r.x, r.z);
      const mudSlow = sample.surface === 'mud' ? 0.65 : 1.0;
      const rubber = this.crushed > r.crushed ? 1.15 : 0.92;
      r.speed = r.baseSpeed * rubber * turnBrake * mudSlow;
      r.x -= Math.sin(r.yaw) * r.speed * dt;
      r.z -= Math.cos(r.yaw) * r.speed * dt;
      const dC = Math.hypot(r.x, r.z);
      if (dC > ARENA_RADIUS - 2) {
        r.x *= (ARENA_RADIUS - 2) / dC;
        r.z *= (ARENA_RADIUS - 2) / dC;
      }

      if (sample.surface === 'ramp') {
        r.vy = Math.max(r.vy, 6.5);
        r.stuntScore += Math.round(dt * 120);
      }
      r.vy -= 22 * dt;
      r.y += r.vy * dt;
      if (r.y <= sample.height) {
        r.y = sample.height;
        r.vy = 0;
      }

      r.wheelSpin += (r.speed / 0.88) * dt;
      r.mesh.position.set(r.x, r.y, r.z);
      r.mesh.rotation.y = r.yaw;
      animateVehicleRig(r.mesh, { wheelSpin: -r.wheelSpin, steer: THREE.MathUtils.clamp(diff, -0.5, 0.5) });

      if (target && bestD < 3.4) {
        this._crushCar(target);
        r.crushed++;
        r.stuntScore += 180;
      }

      // Player vs Rival collision, near-miss, & drafting
      const pDist = Math.hypot(r.x - this.x, r.z - this.z);
      if (pDist < 3.8 && Math.abs(r.y - this.y) < 2.5) {
        const pushAng = Math.atan2(this.x - r.x, this.z - r.z);
        this.x = r.x + Math.sin(pushAng) * 4.0;
        this.z = r.z + Math.cos(pushAng) * 4.0;
        this.speed *= 0.72;
        this.hull = Math.max(0, this.hull - 3);
        this.racingAudio?.playCrash();
      } else if (pDist < 5.5 && r.nearMissCooldown <= 0 && Math.abs(this.speed) > 16) {
        r.nearMissCooldown = 2.8;
        this._awardNearMiss('RIVAL GRAZE');
      } else if (pDist < 15 && pDist > 4.2 && Math.abs(this.speed) > 14) {
        // Slipstream drafting recharge
        this.torqueBoost = Math.min(this.maxBoost, this.torqueBoost + 7 * dt);
      }
    }
  }

  _updateBoss(dt) {
    const b = this.boss;
    if (!b || b.hp <= 0) return;
    if (b.hitCooldown > 0) b.hitCooldown -= dt;

    const hpPct = b.hp / b.maxHp;
    if (hpPct <= 0.66 && !b.fractured66) {
      b.fractured66 = true;
      b.phase = 2;
      this.fx3d?.spawn(b.x, b.y + 2.2, b.z, { count: 32, color: '#f97316', speed: 18 });
      this._showBanner(`${b.name} ARMOR FRACTURED! PHASE 2`, 1.8);
    } else if (hpPct <= 0.33 && !b.fractured33) {
      b.fractured33 = true;
      b.phase = 3;
      this.fx3d?.spawn(b.x, b.y + 2.2, b.z, { count: 36, color: '#ef4444', speed: 20 });
      this._showBanner(`${b.name} ENRAGED! PHASE 3`, 1.8);
    }

    // Multi-phase shockwave attack on stages 15-30
    if (this.cfg.lvl >= 15 && b.phase >= 2) {
      b.shockwaveTimer -= dt;
      if (b.shockwaveTimer <= 0) {
        b.shockwaveTimer = b.phase === 3 ? 5.5 : 7.5;
        this.fx3d?.spawn(b.x, b.y + 0.6, b.z, { count: 28, color: '#facc15', speed: 22 });
        if (Math.hypot(b.x - this.x, b.z - this.z) < 12 && this.y < b.y + 2.0) {
          this.hull = Math.max(0, this.hull - 8);
          this.vy = Math.max(this.vy, 5.5);
          this._showBanner('TITAN SHOCKWAVE! -8% HULL', 1.3);
        }
      }
    }

    const desiredYaw = Math.atan2(b.x - this.x, b.z - this.z);
    const diff = ((desiredYaw - b.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    b.yaw += THREE.MathUtils.clamp(diff, -(1.7 + b.phase * 0.25) * dt, (1.7 + b.phase * 0.25) * dt);
    b.speed = b.maxSpeed * (1 + (b.phase - 1) * 0.1);
    b.x -= Math.sin(b.yaw) * b.speed * dt;
    b.z -= Math.cos(b.yaw) * b.speed * dt;

    const dC = Math.hypot(b.x, b.z);
    if (dC > ARENA_RADIUS - 4) {
      b.x *= (ARENA_RADIUS - 4) / dC;
      b.z *= (ARENA_RADIUS - 4) / dC;
    }

    const ground = this._sampleTerrainRaw(b.x, b.z).height;
    b.y += (ground - b.y) * Math.min(1, dt * 10);
    b.wheelSpin += (b.speed / 1.2) * dt;
    b.mesh.position.set(b.x, b.y, b.z);
    b.mesh.rotation.y = b.yaw;
    animateVehicleRig(b.mesh, { wheelSpin: -b.wheelSpin, steer: THREE.MathUtils.clamp(diff, -0.4, 0.4) });

    // Boss vs Player Ram Battle
    const dist = Math.hypot(b.x - this.x, b.z - this.z);
    if (dist < 5.2 && b.hitCooldown <= 0) {
      b.hitCooldown = 0.65;
      const playerPower = Math.abs(this.speed) + (this.y > b.y + 1.2 ? 22 : 0) + (this.torqueBoost > 10 ? 10 : 0);
      const dmgToBoss = Math.max(12, Math.round(playerPower * 0.75));
      b.hp = Math.max(0, b.hp - dmgToBoss);
      this.hull = Math.max(0, this.hull - (this.y > b.y + 1.2 ? 4 : 9));
      this.speed = -14;
      this.vx *= -0.45;
      this.vz *= -0.45;
      this.vy = 5;
      this.shakeTimer = 0.28;
      this.shakeAmp = 0.5;
      this.fx3d?.spawn((b.x + this.x) * 0.5, this.y + 2, (b.z + this.z) * 0.5, { count: 26, color: '#f97316', speed: 16 });
      this.racingAudio?.playCrash();
      this.reportScore(this.score + dmgToBoss * 35);
      this._showBanner(`BOSS SLAM! -${dmgToBoss} TITAN HP`, 1.4);

      if (b.hp <= 0) {
        this.fx3d?.spawn(b.x, b.y + 2.5, b.z, { count: 48, color: '#facc15', speed: 22 });
        b.mesh.scale.set(1.55, 0.42, 1.55);
      }
    }
  }

  _updateCamera(dt, boosting) {
    const cam = this.ctx3d.camera;
    const mode = CAMERA_MODES[this.camIdx];
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);

    let targetFov = 64 + Math.min(14, Math.abs(this.speed) * 0.28) + (boosting ? 5 : 0);

    if (mode === 'COCKPIT' || mode === 'HOOD') {
      const isCockpit = mode === 'COCKPIT';
      targetFov = isCockpit ? 74 : 70;
      this._tmpEuler.set(this.chassisPitch, this.yaw, this.chassisRoll, 'YXZ');
      this._tmpQuat.setFromEuler(this._tmpEuler);
      this._tmpCamOff.set(0, isCockpit ? 2.42 + this.chassisHeave : 2.15, isCockpit ? -0.15 : -1.9).applyQuaternion(this._tmpQuat);
      this._tmpLookOff.set(0, isCockpit ? 2.15 : 1.55, isCockpit ? -18 : -22).applyQuaternion(this._tmpQuat);
      cam.position.set(this.x + this._tmpCamOff.x, this.y + this._tmpCamOff.y, this.z + this._tmpCamOff.z);
      cam.up.set(0, 1, 0).applyQuaternion(this._tmpQuat);
      this._tmpLook.set(this.x + this._tmpLookOff.x, this.y + this._tmpLookOff.y, this.z + this._tmpLookOff.z);
      cam.lookAt(this._tmpLook);
    } else {
      cam.up.set(0, 1, 0);
      const isWide = mode === 'WIDE STUNT';
      const backDist = (isWide ? 18 : 13.5) + Math.min(4, this.airTime * 2.5);
      const heightOff = (isWide ? 9.5 : 6.8) + this.y * 0.45;
      const desiredPos = this._tmpVec.set(this.x + sinY * backDist, Math.max(3, this.y + heightOff), this.z + cosY * backDist);
      this.camPos.lerp(desiredPos, Math.min(1, dt * 8.5));

      const lookTargetY = this.y + 1.8;
      this._tmpLook.set(this.x - sinY * 6, lookTargetY, this.z - cosY * 6);
      this.camLook.lerp(this._tmpLook, Math.min(1, dt * 10));
      cam.position.copy(this.camPos);
      if (this.shakeTimer > 0) {
        cam.position.x += (Math.random() - 0.5) * this.shakeAmp;
        cam.position.y += (Math.random() - 0.5) * this.shakeAmp;
      }
      cam.lookAt(this.camLook);
    }

    if (Math.abs(cam.fov - targetFov) > 0.2) {
      cam.fov += (targetFov - cam.fov) * Math.min(1, dt * 8);
      cam.updateProjectionMatrix();
    }
  }

  _computePlayerRank() {
    const active = this.rivals.filter((r) => !r.eliminated);
    let rank = 1;
    if (this.cfg.mode === 'MUD & BRIDGE SPRINT') {
      const pScore = this.gatesCleared * 100 + this.crushed;
      for (const r of active) {
        if (r.gates * 100 + r.crushed > pScore) rank++;
      }
    } else if (this.cfg.mode === 'STUNT AIR TRIAL') {
      const pScore = this.stuntScore + this.crushed * 250;
      for (const r of active) {
        if (r.stuntScore + r.crushed * 250 > pScore) rank++;
      }
    } else {
      const pScore = this.crushed * 1000 + this.stuntScore;
      for (const r of active) {
        if (r.crushed * 1000 + r.stuntScore > pScore) rank++;
      }
    }
    return rank;
  }

  _checkStageEnd() {
    if (this.hull <= 0) {
      this.failGame();
      return;
    }

    let won = false;
    if (this.cfg.isBoss) {
      won = this.boss && this.boss.hp <= 0;
    } else if (this.cfg.mode === 'STUNT AIR TRIAL') {
      won = this.stuntScore >= this.cfg.targetStunt && this.crushed >= Math.max(2, Math.floor(this.cfg.targetCrush * 0.5));
    } else if (this.cfg.mode === 'MUD & BRIDGE SPRINT') {
      const minCrush = Math.max(2, Math.floor(this.cfg.targetCrush * 0.5));
      won = this.gatesCleared >= this.cfg.targetGates && this.finishArchCrossed && this.crushed >= minCrush;
    } else if (this.cfg.mode === 'ELIMINATION HEAT') {
      const activeRivals = this.rivals.filter((r) => !r.eliminated).length;
      won = (this.crushed >= this.cfg.targetCrush && this.stuntScore >= this.cfg.targetStunt) || activeRivals === 0;
    } else {
      won = this.crushed >= this.cfg.targetCrush && this.stuntScore >= this.cfg.targetStunt;
    }

    if (won) {
      const timeRatio = this.timeLeft / Math.max(1, this.totalTime);
      const stars = (timeRatio > 0.35 && this.hull >= 70) ? 3 : (timeRatio > 0.15 || this.hull >= 45 ? 2 : 1);
      this.racingAudio?.playVictory();
      this.finishStage(stars);
    } else if (this.timeLeft <= 0) {
      this.failGame();
    }
  }

  _enhanceRacingHud() {
    const el = this.racingHud?.el;
    if (!el) return;

    // 1. Add setPointerCapture to touch buttons so sliding off does not drop input
    el.querySelectorAll('[data-tk]').forEach((btn) => {
      const onDown = (e) => {
        try { btn.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      };
      btn.addEventListener('pointerdown', onDown);
      this._hudCleanups.push(() => btn.removeEventListener('pointerdown', onDown));
    });

    // 2. Add Pause & Restart buttons (>= 40px tap targets)
    const camBtn = el.querySelector('.rh-cam-btn');
    if (camBtn?.parentElement) {
      const stack = camBtn.parentElement;
      const mkBtn = (label, onClick) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.style.cssText = 'min-height:40px;min-width:48px;background:rgba(24,14,16,0.9);color:#fff0dc;border:1px solid rgba(255,179,109,0.38);border-radius:8px;padding:6px 9px;font-size:10px;font-weight:800;cursor:pointer;';
        b.addEventListener('click', onClick);
        stack.appendChild(b);
        this._hudCleanups.push(() => b.removeEventListener('click', onClick));
        return b;
      };
      mkBtn('PAUSE', () => this.togglePause());
      mkBtn('RETRY', () => this.restart());
    }

    // 3. Compact mode off-screen target arrow (when minimap radar is hidden < 560px)
    const arrow = document.createElement('div');
    arrow.style.cssText = 'display:none;align-self:center;background:rgba(14,10,14,0.86);border:1px solid #facc15;border-radius:99px;padding:3px 10px;font-size:10px;font-weight:800;color:#facc15;pointer-events:none;';
    el.insertBefore(arrow, el.children[1] || null);
    this._compactTargetEl = arrow;

    // 4. Cockpit mud-splatter vignette overlay
    const mud = document.createElement('div');
    mud.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity 0.2s;background:radial-gradient(circle,transparent 54%,rgba(92,46,20,0.68) 100%);';
    el.appendChild(mud);
    this._mudOverlay = mud;
  }

  renderHud() {
    if (!this.racingHud) return;
    if (this.paused) {
      this.racingAudio?.update({ speedRatio: 0, rpmRatio: 0.15 });
    }

    const tMode = TORQUE_MODES[this.torqueModeIdx];
    const camName = CAMERA_MODES[this.camIdx];
    let progress = 0;
    let objText = '';
    let posText = '';
    let gapText = '';
    const activeRivals = this.rivals.filter((r) => !r.eliminated);

    if (this.cfg.isBoss) {
      const bHp = this.boss ? this.boss.hp : 0;
      const bMax = this.boss ? this.boss.maxHp : 100;
      progress = (bMax - bHp) / Math.max(1, bMax);
      objText = `${this.cfg.bossName}: ${bHp}/${bMax} HP • RAM/SLAM TO CRUSH`;
      posText = '1v1 DUEL';
      gapText = `BOSS ${Math.round((bHp / Math.max(1, bMax)) * 100)}%`;
    } else if (this.cfg.mode === 'STUNT AIR TRIAL') {
      progress = Math.min(1, (this.stuntScore / Math.max(1, this.cfg.targetStunt)) * 0.7 + (this.crushed / Math.max(1, Math.floor(this.cfg.targetCrush * 0.5))) * 0.3);
      objText = `STUNTS: ${this.stuntScore}/${this.cfg.targetStunt} • CRUSH: ${this.crushed}`;
      const rank = this._computePlayerRank();
      posText = `${rank} / ${activeRivals.length + 1}`;
      gapText = `COMBO x${this.comboMult.toFixed(1)}`;
    } else if (this.cfg.mode === 'MUD & BRIDGE SPRINT') {
      progress = Math.min(1, (this.gatesCleared / Math.max(1, this.cfg.targetGates)) * 0.65 + (this.finishArchCrossed ? 0.15 : 0) + (this.crushed / Math.max(1, Math.floor(this.cfg.targetCrush * 0.5))) * 0.2);
      objText = this.finishArchActive ? `CROSS FINISH ARCH! • CRUSH: ${this.crushed}` : `GATES: ${this.gatesCleared}/${this.cfg.targetGates} • CRUSH: ${this.crushed}`;
      const rank = this._computePlayerRank();
      posText = `${rank} / ${activeRivals.length + 1}`;
      gapText = this.inMud ? 'MUD DRAG!' : 'SPRINT';
    } else {
      progress = Math.min(1, this.crushed / Math.max(1, this.cfg.targetCrush));
      objText = `CRUSHED: ${this.crushed}/${this.cfg.targetCrush} • STUNT: ${this.stuntScore}`;
      const rank = this._computePlayerRank();
      posText = `${rank} / ${activeRivals.length + 1}`;
      gapText = this.cfg.mode === 'ELIMINATION HEAT' ? `HEAT ${Math.ceil(this.heatTimer)}s` : `SCORE ${this.score}`;
    }

    const rivalXZs = activeRivals.map((r) => ({ x: r.x, z: r.z }));
    if (this.boss && this.boss.hp > 0) rivalXZs.push({ x: this.boss.x, z: this.boss.z });

    const spdKmh = Math.abs(this.speed) * 3.4;
    const gear = Math.abs(this.speed) < 1 ? 'N' : (this.speed < 0 ? 'R' : String(Math.min(6, 1 + Math.floor(Math.abs(this.speed) / 7))));

    let countdownText = '';
    if (this.countdownTimer > 0) {
      const beat = Math.ceil(this.countdownTimer / 0.75);
      countdownText = beat >= 1 ? String(beat) : 'GO!';
    }

    if (this._mudOverlay) {
      this._mudOverlay.style.opacity = camName === 'COCKPIT' ? String(this.mudVignette * 0.85) : '0';
    }

    if (this._compactTargetEl) {
      const isCompact = this.racingHud.el?.classList.contains('rh-compact');
      let tx = null;
      let tz = null;
      let tLabel = 'TARGET';
      if (this.finishArchActive && this.finishArch) {
        tx = this.finishArch.x; tz = this.finishArch.z; tLabel = 'FINISH';
      } else if (this.cfg.isBoss && this.boss && this.boss.hp > 0) {
        tx = this.boss.x; tz = this.boss.z; tLabel = 'BOSS';
      } else if (this.gates.length > 0 && !this.finishArchActive) {
        const ag = this.gates.find((g) => g.active);
        if (ag) { tx = ag.x; tz = ag.z; tLabel = 'GATE'; }
      }
      if (tx === null) {
        const jc = this.junkCars.find((c) => !c.crushed);
        if (jc) { tx = jc.x; tz = jc.z; tLabel = 'WRECK'; }
      }
      if (isCompact && tx !== null) {
        const ang = Math.atan2(tx - this.x, tz - this.z) + this.yaw;
        const dir = Math.sin(ang) > 0.35 ? '▶' : (Math.sin(ang) < -0.35 ? '◀' : (Math.cos(ang) < 0 ? '▲' : '▼'));
        this._compactTargetEl.style.display = 'block';
        this._compactTargetEl.textContent = `${dir} ${tLabel} ${Math.round(Math.hypot(tx - this.x, tz - this.z))}m`;
      } else {
        this._compactTargetEl.style.display = 'none';
      }
    }

    this.racingHud.update({
      zone: this.cfg.sector.name,
      stageLabel: `STAGE ${this.level} / 30 • ${this.cfg.mode}`,
      posText,
      gapText,
      timeLeft: this.timeLeft,
      metaText: `${tMode.label} • ${this.cfg.sector.weather}`,
      progress,
      objectiveText: objText,
      speedKmh: spdKmh,
      rpmRatio: Math.min(1, 0.2 + (Math.abs(this.speed) / 44) * 0.8),
      gear,
      nitro: (this.torqueBoost / Math.max(1, this.maxBoost)) * 100,
      tokens: this.crushed,
      camName,
      hp: (this.hull / Math.max(1, this.maxHull)) * 100,
      driftScore: this.driftScore,
      driftMult: this.driftMult,
      countdownText,
      banner: this.paused ? 'PAUSED — PRESS P TO RESUME' : this.bannerMsg,
      playerXZ: { x: this.x, z: this.z },
      rivalXZs
    });
  }

  teardownScene() {
    for (const fn of (this._hudCleanups || [])) fn();
    this._hudCleanups = [];
    this._compactTargetEl = null;
    this._mudOverlay = null;
    this.racingAudio?.stop();
    this.racingAudio = null;
    this.racingHud?.destroy();
    this.racingHud = null;
    super.teardownScene();
  }
}

export default MonsterCrushQuarryArena;
