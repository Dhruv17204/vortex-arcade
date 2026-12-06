import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createWeatherSystem } from '../shared/v2/three-kit.js';
import { createGltfVehicle, animateVehicleRig, preloadGlbBatch } from '../shared/v2/racing-assets.js';
import { SplineTrack, createStageSplinePoints, buildSplineRoadMeshes } from '../shared/v2/racing-spline.js';
import { RacingHud } from '../shared/v2/racing-hud.js';
import { RacingAudioEngine } from '../shared/v2/racing-audio.js';

const STAGE_BIOMES = [
  { name: 'Marine Promenade', weather: 'CLEAR BAY', bg: 0x0e4d92, skyColor: 0xbae6fd, fogColor: 0x7dd3fc, groundColor: 0x1e293b, sunColor: 0xfffbeb, fogDensity: 0.0014, rain: false, bridge: [0.42, 0.56], tunnel: [0.76, 0.84], rivals: 3, traffic: 14 },
  { name: 'Bandra Cable Bridge', weather: 'GOLDEN SUNSET', bg: 0x5c1d0c, skyColor: 0xfb923c, fogColor: 0xd97706, groundColor: 0x29150e, sunColor: 0xfde047, fogDensity: 0.0018, rain: false, bridge: [0.24, 0.62], tunnel: [0.74, 0.82], rivals: 4, traffic: 16 },
  { name: 'BKC Neon Loop', weather: 'MIDNIGHT NEON', bg: 0x050816, skyColor: 0x1e293b, fogColor: 0x0f172a, groundColor: 0x090d16, sunColor: 0xa5f3fc, fogDensity: 0.0022, rain: false, bridge: [0.35, 0.48], tunnel: [0.58, 0.84], rivals: 5, traffic: 18 },
  { name: 'Monsoon Harbor Tempest', weather: 'MONSOON STORM', bg: 0x0b1628, skyColor: 0x334155, fogColor: 0x1e293b, groundColor: 0x090d16, sunColor: 0x93c5fd, fogDensity: 0.0038, rain: true, bridge: [0.32, 0.55], tunnel: [0.68, 0.80], rivals: 5, traffic: 20 },
  { name: 'Expressway Outrun', weather: 'DAWN RUSH', bg: 0x2e084d, skyColor: 0xf472b6, fogColor: 0x7e22ce, groundColor: 0x1e1b4b, sunColor: 0xfef08a, fogDensity: 0.0019, rain: false, bridge: [0.30, 0.46], tunnel: [0.62, 0.74], rivals: 5, traffic: 24 },
  { name: 'Grand Syndicate Finale', weather: 'STORM FINALE', bg: 0x060918, skyColor: 0x38bdf8, fogColor: 0x1e1b4b, groundColor: 0x090d16, sunColor: 0xffd29d, fogDensity: 0.0028, rain: true, bridge: [0.28, 0.54], tunnel: [0.64, 0.82], rivals: 6, traffic: 22 }
];

const RIVAL_MODELS = [
  { model: 'cars/race.glb', tint: 0xf97316, accent: 0xfacc15, name: 'Viper-X' },
  { model: 'cars/sedan-sports.glb', tint: 0xec4899, accent: 0xf43f5e, name: 'Kuro-GT' },
  { model: 'cars/hatchback-sports.glb', tint: 0x22c55e, accent: 0x4ade80, name: 'Apex-R' },
  { model: 'cars/race.glb', tint: 0xa855f7, accent: 0x38bdf8, name: 'Nova-7' },
  { model: 'cars/sedan-sports.glb', tint: 0xeab308, accent: 0xffffff, name: 'Solaris' },
  { model: 'cars/race-future.glb', tint: 0xef4444, accent: 0xfacc15, name: 'Syndicate King' }
];

const TRAFFIC_MODELS = ['cars/taxi.glb', 'cars/suv-luxury.glb', 'cars/truck.glb', 'cars/sedan-sports.glb'];
const CAM_MODES = ['CHASE', 'FAR', 'HOOD'];

export class VelocityCityOfDreams extends BaseThreeGame {
  getControls() {
    return 'W/S: Gas/Brake • A/D: Steer • Space: Drift • Shift: Nitro • T: Tune Spec • C: Camera • P: Pause';
  }

  _getBiome() {
    const idx = Math.min(STAGE_BIOMES.length - 1, Math.floor((Math.max(1, this.level) - 1) / 5));
    return STAGE_BIOMES[idx];
  }

  getSceneOptions() {
    const b = this._getBiome();
    return {
      bg: b.bg,
      fogColor: b.fogColor,
      fogDensity: Math.max(b.fogDensity, b.rain ? 0.0046 : 0.0024),
      skyColor: b.skyColor,
      groundColor: b.groundColor,
      sunColor: b.sunColor,
      sunIntensity: b.rain ? 1.35 : 2.1,
      envIntensity: 0.5,
      far: 320,
      bloom: false
    };
  }

  setupWorld() {
    const { scene, camera } = this.ctx3d;
    const biome = this._getBiome();
    this.biome = biome;

    // Remove generic base overlay so dedicated RacingHud owns telemetry & minimap
    if (this.hud) {
      this.hud.destroy();
      this.hud = null;
    }

    // Track geometry along true undulating CatmullRomCurve3 spline
    this.trackLength = 2100 + this.level * 140;
    const pts = createStageSplinePoints(this.level, this.trackLength);
    this.spline = new SplineTrack(pts, { roadWidth: 18, segments: 200 });
    this.trackLength = this.spline.totalLength;
    this.roadEnv = buildSplineRoadMeshes(scene, this.spline, {
      isRain: biome.rain,
      bridgeStart: biome.bridge[0],
      bridgeEnd: biome.bridge[1],
      tunnelStart: biome.tunnel[0],
      tunnelEnd: biome.tunnel[1]
    });

    // Vehicle Physics & Telemetry State
    this.s = 8;
    this.lat = 0;
    this.vLat = 0;
    this.speed = 0;
    this.driftAngle = 0;
    this.driftScore = 0;
    this.gear = 1;
    this.rpm = 1600;
    this.nitro = 100;
    this.integrity = 100;
    this.tuneMode = 'BALANCED';
    this.camModeIdx = 0;
    this.camPos = new THREE.Vector3(0, 6, 12);
    this.camLook = new THREE.Vector3(0, 1.5, -20);
    this.shake = 0;
    this.wheelSpin = 0;
    this.tokensCollected = 0;
    this.nearMisses = 0;
    this.timeLeft = 88 + Math.min(24, this.level * 1.2);
    this.animTime = 0;
    this.perfFrames = 0;
    this.perfDtSum = 0;
    this.adaptiveScaled = false;
    this.audioStarted = false;

    // Preload CC0 models smoothly & instantiate Player Hypercar
    preloadGlbBatch([
      'cars/race-future.glb', 'cars/race.glb', 'cars/sedan-sports.glb',
      'cars/hatchback-sports.glb', 'cars/suv-luxury.glb', 'cars/taxi.glb', 'cars/truck.glb'
    ]);

    this.playerContainer = new THREE.Group();
    scene.add(this.playerContainer);
    this.playerRig = null;
    createGltfVehicle('cars/race-future.glb', { scale: 1.82, bodyAccent: 0x38bdf8, tintHex: 0x06b6d4 }).then((mesh) => {
      if (!this.ctx3d || this.ended) return;
      this.playerContainer.add(mesh);
      this.playerRig = mesh;
    });

    // Syndicate AI Pack (3 to 6 intelligent overtaking & corner-braking opponents)
    this.rivals = [];
    const rivalCount = biome.rivals;
    for (let i = 0; i < rivalCount; i++) {
      const def = RIVAL_MODELS[i % RIVAL_MODELS.length];
      const container = new THREE.Group();
      scene.add(container);
      const laneTarget = -5.5 + (i % 4) * 3.6;
      const startS = 18 + i * 24;
      const entry = {
        container,
        rig: null,
        s: startS,
        lat: laneTarget,
        targetLat: laneTarget,
        speed: 48 + i * 2.5,
        baseMax: 56 + this.level * 1.15 + i * 1.6,
        braking: false,
        mistakeTimer: 0,
        spin: 0,
        name: def.name
      };
      this.rivals.push(entry);
      createGltfVehicle(def.model, { scale: 1.76, tintHex: def.tint, bodyAccent: def.accent }).then((mesh) => {
        if (!this.ctx3d || this.ended) return;
        container.add(mesh);
        entry.rig = mesh;
      });
    }

    // Dynamic Multi-Class City Traffic
    this.traffic = [];
    for (let i = 0; i < biome.traffic; i++) {
      const container = new THREE.Group();
      scene.add(container);
      const laneX = [-6.4, -2.2, 2.2, 6.4][i % 4];
      const ts = 95 + i * (this.trackLength / (biome.traffic + 2));
      const tr = {
        container,
        rig: null,
        s: ts,
        lat: laneX,
        targetLat: laneX,
        speed: 19 + (i % 4) * 4.5,
        passed: false,
        spin: 0
      };
      this.traffic.push(tr);
      const mPath = TRAFFIC_MODELS[i % TRAFFIC_MODELS.length];
      createGltfVehicle(mPath, { scale: mPath.includes('truck') ? 1.85 : 1.72, addLights: false }).then((mesh) => {
        if (!this.ctx3d || this.ended) return;
        container.add(mesh);
        tr.rig = mesh;
      });
    }

    // Nitro & Repair Checkpoints along the curved spline
    this.tokens = [];
    const tokGeo = new THREE.OctahedronGeometry(0.9, 0);
    const tokMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 1.6, metalness: 0.5, roughness: 0.1, clearcoat: 1 });
    for (let i = 1; i <= 18; i++) {
      const sDist = (i / 19) * this.trackLength;
      const sample = this.spline.sampleAt(sDist);
      const lat = [-5.2, 0, 5.2][i % 3];
      const mesh = new THREE.Mesh(tokGeo, tokMat);
      mesh.position.copy(sample.pos).addScaledVector(sample.right, lat);
      mesh.position.y += 1.25;
      scene.add(mesh);
      this.tokens.push({ s: sDist, lat, mesh, active: true });
    }

    // Rain storm weather system
    this.weather = biome.rain ? createWeatherSystem(scene, { type: 'rain', count: 380, area: 48 }) : null;

    // Motorsport Audio & HUD
    this.racingAudio = new RacingAudioEngine(this.sound, { vehicleClass: 'hypercar' });
    this.racingHud = new RacingHud(this.canvas, {
      onCameraSwitch: () => this._cycleCamera(),
      onToggleMute: () => this.racingAudio?.toggleMute?.(),
      onTuneSpec: () => this._cycleTune()
    });
    this.racingHud.setMinimapSpline(this.spline.getMinimapPoints(48));

    camera.fov = 64;
    camera.updateProjectionMatrix();
    camera.position.set(0, 5, 10);
  }

  _cycleCamera() {
    this.camModeIdx = (this.camModeIdx + 1) % CAM_MODES.length;
    this.racingAudio?.playTone?.(680, 840, 0.05);
  }

  _cycleTune() {
    const modes = ['BALANCED', 'GRIP', 'TOP SPEED'];
    this.tuneMode = modes[(modes.indexOf(this.tuneMode) + 1) % modes.length];
    this.racingAudio?.playTone?.(520, 740, 0.06);
  }

  _pollGamepad() {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return null;
    const pads = navigator.getGamepads();
    const gp = pads && pads[0];
    if (!gp) return null;
    const axisX = Math.abs(gp.axes[0] || 0) > 0.15 ? gp.axes[0] : 0;
    return {
      steer: axisX,
      gas: gp.buttons[7]?.pressed || gp.buttons[0]?.pressed,
      brake: gp.buttons[6]?.pressed || gp.buttons[1]?.pressed,
      drift: gp.buttons[2]?.pressed,
      nitro: gp.buttons[3]?.pressed
    };
  }

  update(dt) {
    this.animTime += dt;

    // Adaptive Graphics Manager: skip 2s shader/GLB warmup, then step down ULTRA -> HIGH if sustained FPS < 44
    if (this.animTime > 2.0 && !this.adaptiveScaled) {
      this.perfFrames++;
      this.perfDtSum += dt;
      if (this.perfFrames >= 45) {
        const avgDt = this.perfDtSum / this.perfFrames;
        if (avgDt > 0.023 && this.quality === 'ULTRA') {
          this.adaptiveScaled = true;
          this.ctx3d?.setQuality('HIGH');
        }
        this.perfFrames = 0;
        this.perfDtSum = 0;
      }
    }

    if (this.input.consumePress('KeyT')) this._cycleTune();
    if (this.input.consumePress('KeyC')) this._cycleCamera();

    const t = this.racingHud?.touch || {};
    const gp = this._pollGamepad();

    const throttle = this.input.anyDown(['KeyW', 'ArrowUp']) || t.up || gp?.gas;
    const brake = this.input.anyDown(['KeyS', 'ArrowDown']) || t.down || gp?.brake;
    const boosting = (this.input.anyDown(['ShiftLeft', 'ShiftRight']) || t.nitro || gp?.nitro) && this.nitro > 4;
    const drifting = this.input.anyDown(['Space']) || t.drift || gp?.drift;
    const rawSteer = (this.input.anyDown(['KeyD', 'ArrowRight']) || t.right ? 1 : 0)
      - (this.input.anyDown(['KeyA', 'ArrowLeft']) || t.left ? 1 : 0)
      + (gp?.steer || 0);
    const steer = THREE.MathUtils.clamp(rawSteer, -1, 1);

    if (!this.audioStarted && (throttle || brake || steer !== 0 || boosting)) {
      this.audioStarted = true;
      this.racingAudio?.start();
    }

    // Spec & Surface Physics
    const dmgFactor = 0.72 + 0.28 * (this.integrity / 100);
    const maxSpd = (this.tuneMode === 'TOP SPEED' ? 92 : (this.tuneMode === 'GRIP' ? 80 : 86)) * dmgFactor;
    const grip = (this.tuneMode === 'GRIP' ? 23 : 17.5) * (this.biome.rain ? 0.8 : 1);

    let pitch = 0;
    if (boosting) {
      this.speed = Math.min(maxSpd * 1.24, this.speed + 54 * dt);
      this.nitro = Math.max(0, this.nitro - 26 * dt);
      pitch = -0.045;
    } else if (throttle) {
      this.speed = Math.min(maxSpd, this.speed + 35 * dt);
      this.nitro = Math.min(100, this.nitro + 3.5 * dt);
      pitch = -0.022;
    } else if (brake) {
      this.speed = Math.max(0, this.speed - 68 * dt);
      pitch = 0.055;
    } else {
      this.speed = Math.max(0, this.speed - 14 * dt);
      this.nitro = Math.min(100, this.nitro + 5.5 * dt);
    }

    // Drift & Centrifugal Curvature Push
    const playerSample = this.spline.sampleAt(this.s);
    const steerFactor = 0.25 + 0.75 * Math.min(1, this.speed / maxSpd);
    const latAccel = steer * (drifting ? 1.22 : 1.0) * grip * steerFactor - playerSample.curvature * (this.speed / maxSpd) * 5.2;
    this.vLat += (latAccel - this.vLat) * Math.min(1, dt * 7.5);
    this.lat += this.vLat * dt;

    // Guardrail contact sparks
    if (Math.abs(this.lat) > 7.9) {
      this.lat = Math.sign(this.lat) * 7.9;
      this.speed *= 0.94;
      this.integrity = Math.max(15, this.integrity - 8 * dt);
      this.shake = Math.max(this.shake, 0.25);
      const wp = this.playerContainer.position;
      this.fx3d?.spawn(wp.x, wp.y + 0.6, wp.z, { count: 4, color: '#f97316', speed: 8 });
    }

    this.s += this.speed * dt;
    this.wheelSpin += this.speed * dt * 0.9;

    const targetDrift = drifting && Math.abs(steer) > 0.1 && this.speed > 26 ? steer * 0.34 : 0;
    this.driftAngle += (targetDrift - this.driftAngle) * Math.min(1, dt * 8);

    if (Math.abs(this.driftAngle) > 0.14 && this.speed > 28) {
      this.driftScore += Math.abs(this.driftAngle) * 180 * dt;
      const wp = this.playerContainer.position;
      this.fx3d?.spawn(wp.x, wp.y + 0.2, wp.z, { count: 2, color: '#e2e8f0', speed: 3, gravity: 1 });
    } else {
      this.driftScore = Math.max(0, this.driftScore - 160 * dt);
    }

    // Automatic 6-Speed Gearbox & RPM Calculation
    const prevGear = this.gear;
    const kmh = this.speed * 3.1;
    this.gear = kmh < 5 ? 'N' : (kmh < 52 ? 1 : (kmh < 98 ? 2 : (kmh < 146 ? 3 : (kmh < 194 ? 4 : (kmh < 245 ? 5 : 6)))));
    if (prevGear !== this.gear && typeof this.gear === 'number' && typeof prevGear === 'number' && this.gear > prevGear) {
      this.racingAudio?.playShift();
    }
    const bandLo = typeof this.gear === 'number' ? (this.gear - 1) * 44 : 0;
    const rpmNorm = typeof this.gear === 'number' ? THREE.MathUtils.clamp((kmh - bandLo) / 56 + 0.25, 0.2, 0.98) : 0.16;
    this.rpm = 1200 + rpmNorm * 6800;

    // Update Player 3D World Transform along curved spline
    const curSample = this.spline.sampleAt(this.s);
    const pWorld = curSample.pos.clone().addScaledVector(curSample.right, this.lat);
    this.playerContainer.position.copy(pWorld);
    this.playerContainer.lookAt(pWorld.clone().add(curSample.tangent));
    if (this.playerRig) {
      animateVehicleRig(this.playerRig, {
        wheelSpin: this.wheelSpin,
        steer: -steer,
        braking: brake,
        boosting,
        roll: -steer * 0.065,
        pitch,
        bounceY: Math.sin(this.animTime * 22) * 0.012 * (this.speed / maxSpd)
      });
      this.playerRig.rotation.y = -this.driftAngle;
    }

    // Track sun directional shadow frustum cleanly around player car across full 2.5km track
    if (this.ctx3d?.sun) {
      this.ctx3d.sun.position.set(pWorld.x + 28, pWorld.y + 42, pWorld.z + 18);
      this.ctx3d.sun.target.position.copy(pWorld);
      this.ctx3d.sun.target.updateMatrixWorld();
    }

    if (this.integrity < 55 && Math.random() < 0.35) {
      this.fx3d?.spawn(pWorld.x, pWorld.y + 1.0, pWorld.z, { count: 1, color: '#64748b', speed: 3, gravity: -2 });
    }

    // Update Syndicate AI Pack (Corner braking, lane overtaking, realistic mistakes)
    let aheadCount = 0;
    for (let i = 0; i < this.rivals.length; i++) {
      const r = this.rivals[i];
      const rs = this.spline.sampleAt(r.s);
      const sharpCorner = Math.abs(rs.curvature) > 0.45;
      r.braking = sharpCorner && r.speed > r.baseMax * 0.72;

      // Rubber-band softly without unrealistic warping + occasional monsoon wide slide
      const gap = this.s - r.s;
      let targetSpd = r.baseMax + THREE.MathUtils.clamp(gap * 0.08, -7, 9);
      if (r.braking) targetSpd *= 0.78;
      if (this.biome.rain && sharpCorner && Math.sin(this.animTime + i * 3) > 0.85) {
        r.targetLat = THREE.MathUtils.clamp(r.targetLat + (i % 2 === 0 ? 3.2 : -3.2), -6.8, 6.8);
      }

      // Overtake slower traffic ahead
      for (const tr of this.traffic) {
        const ds = tr.s - r.s;
        if (ds > 4 && ds < 36 && Math.abs(tr.lat - r.lat) < 2.8) {
          r.targetLat = tr.lat > 0 ? Math.max(-6.4, tr.lat - 4.2) : Math.min(6.4, tr.lat + 4.2);
          targetSpd *= 0.88;
        }
      }

      r.speed += (targetSpd - r.speed) * Math.min(1, dt * 3.5);
      r.lat += (r.targetLat - r.lat) * Math.min(1, dt * 2.5);
      r.s += r.speed * dt;
      r.spin += r.speed * dt * 0.9;

      const rsPos = this.spline.sampleAt(r.s);
      const rw = rsPos.pos.clone().addScaledVector(rsPos.right, r.lat);
      r.container.position.copy(rw);
      r.container.lookAt(rw.clone().add(rsPos.tangent));
      if (r.rig) {
        animateVehicleRig(r.rig, { wheelSpin: r.spin, braking: r.braking, steer: THREE.MathUtils.clamp((r.targetLat - r.lat) * 0.2, -0.5, 0.5) });
      }

      // Car-to-car bump
      if (Math.abs(r.s - this.s) < 4.2 && Math.abs(r.lat - this.lat) < 2.1) {
        const push = Math.sign(this.lat - r.lat) || 1;
        this.lat = THREE.MathUtils.clamp(this.lat + push * 0.6, -7.8, 7.8);
        r.lat = THREE.MathUtils.clamp(r.lat - push * 0.5, -7.8, 7.8);
        this.speed *= 0.92;
        this.fx3d?.spawn(pWorld.x, pWorld.y + 0.7, pWorld.z, { count: 8, color: '#facc15', speed: 8 });
      }

      if (r.s > this.s) aheadCount++;
    }

    // Update Traffic & Near-Miss Bonuses
    for (const tr of this.traffic) {
      tr.s += tr.speed * dt;
      tr.spin += tr.speed * dt * 0.9;
      if (tr.s < this.s - 35) {
        tr.s += Math.min(this.trackLength - tr.s, 750 + Math.random() * 500);
        tr.passed = false;
      }
      if (tr.s > this.trackLength) continue;

      const ts = this.spline.sampleAt(tr.s);
      const tw = ts.pos.clone().addScaledVector(ts.right, tr.lat);
      tr.container.position.copy(tw);
      tr.container.lookAt(tw.clone().add(ts.tangent));
      if (tr.rig) animateVehicleRig(tr.rig, { wheelSpin: tr.spin });

      const ds = Math.abs(tr.s - this.s);
      const dl = Math.abs(tr.lat - this.lat);
      if (ds < 4.1 && dl < 2.0) {
        this.speed *= 0.45;
        this.integrity = Math.max(15, this.integrity - 16);
        this.shake = 0.6;
        tr.s += 65;
        this.fx3d?.spawn(pWorld.x, pWorld.y + 0.9, pWorld.z, { count: 22, color: '#f97316', speed: 12 });
        this.racingAudio?.playCrash();
      } else if (!tr.passed && tr.s < this.s - 4 && dl < 3.6 && this.speed > 45) {
        tr.passed = true;
        this.nearMisses++;
        this.nitro = Math.min(100, this.nitro + 12);
      }
    }

    // Checkpoints / Nitro Tokens
    for (const tok of this.tokens) {
      if (!tok.active) continue;
      tok.mesh.rotation.y += 2.6 * dt;
      if (Math.abs(tok.s - this.s) < 4.2 && Math.abs(tok.lat - this.lat) < 2.6) {
        tok.active = false;
        tok.mesh.visible = false;
        this.tokensCollected++;
        this.nitro = Math.min(100, this.nitro + 32);
        this.integrity = Math.min(100, this.integrity + 12);
        this.fx3d?.spawn(pWorld.x, pWorld.y + 1.2, pWorld.z, { count: 16, color: '#facc15', speed: 10 });
        this.racingAudio?.playPickup();
      }
    }

    // Weather update following camera corridor
    if (this.weather) {
      if (this.weather.points) this.weather.points.position.set(pWorld.x, pWorld.y, pWorld.z - 12);
      this.weather.update(dt, this.animTime);
    }

    // Camera Rig (Chase / Far Cinema / Hood) + Dynamic Speed FOV & Shake
    const camMode = CAM_MODES[this.camModeIdx];
    const cam = this.ctx3d.camera;
    const speedRatio = Math.min(1.2, this.speed / maxSpd);
    const targetFov = camMode === 'HOOD' ? 76 : (62 + speedRatio * 18 + (boosting ? 6 : 0));
    cam.fov += (targetFov - cam.fov) * Math.min(1, dt * 6);
    cam.updateProjectionMatrix();

    let desiredCam, desiredLook;
    if (camMode === 'HOOD') {
      desiredCam = pWorld.clone().addScaledVector(curSample.tangent, 1.85).add(new THREE.Vector3(0, 1.32, 0));
      desiredLook = pWorld.clone().addScaledVector(curSample.tangent, 42).add(new THREE.Vector3(0, 1.05, 0));
    } else if (camMode === 'FAR') {
      desiredCam = pWorld.clone().addScaledVector(curSample.tangent, -13.5).add(new THREE.Vector3(0, 6.4, 0));
      desiredLook = pWorld.clone().addScaledVector(curSample.tangent, 24).add(new THREE.Vector3(0, 1.4, 0));
    } else {
      desiredCam = pWorld.clone().addScaledVector(curSample.tangent, -9.2).add(new THREE.Vector3(0, 4.1, 0));
      desiredLook = pWorld.clone().addScaledVector(curSample.tangent, 26).add(new THREE.Vector3(0, 1.4, 0));
    }

    this.camPos.lerp(desiredCam, camMode === 'HOOD' ? 1 : Math.min(1, dt * 10));
    this.camLook.lerp(desiredLook, Math.min(1, dt * 12));
    cam.position.copy(this.camPos);
    if (this.shake > 0) {
      cam.position.x += (Math.random() - 0.5) * this.shake;
      cam.position.y += (Math.random() - 0.5) * this.shake * 0.6;
      this.shake = Math.max(0, this.shake - dt * 1.8);
    }
    cam.lookAt(this.camLook);

    // Update continuous WebAudio engine & surface noise
    this.racingAudio?.update({
      speedRatio,
      rpmRatio: rpmNorm,
      braking: brake,
      drifting: Math.abs(this.driftAngle) > 0.14,
      boosting,
      rain: this.biome.rain
    });

    // Update HUD & Minimap
    this.timeLeft -= dt;
    const position = aheadCount + 1;
    const totalRacers = this.rivals.length + 1;
    const progress = this.s / this.trackLength;
    const totalScore = Math.round(this.s * 0.55 + this.tokensCollected * 150 + this.nearMisses * 100 + (position === 1 ? 450 : 0));
    this.reportScore(totalScore);

    this._lastHudState = {
      zone: this.biome.name,
      stageLabel: `STAGE ${this.level} / 30 • VELOCITY`,
      posText: `${position}${position === 1 ? 'st' : (position === 2 ? 'nd' : (position === 3 ? 'rd' : 'th'))} / ${totalRacers}`,
      timeLeft: this.timeLeft,
      metaText: `${this.tuneMode} • ${this.biome.weather}`,
      progress,
      objectiveText: `NEAR MISSES: ${this.nearMisses} • ${Math.round(progress * 100)}%`,
      speedKmh: kmh,
      rpmRatio: rpmNorm,
      gear: String(this.gear),
      nitro: this.nitro,
      tokens: this.tokensCollected,
      camName: camMode,
      hp: this.integrity,
      driftScore: this.driftScore,
      playerXZ: { x: pWorld.x, z: pWorld.z },
      rivalXZs: this.rivals.map((r) => ({ x: r.container.position.x, z: r.container.position.z }))
    };

    if (this.s >= this.trackLength) {
      this.racingAudio?.playVictory();
      const stars = position === 1 ? 3 : (position <= 3 ? 2 : 1);
      this.finishStage(stars);
    } else if (this.timeLeft <= 0) {
      this.failGame();
    }
  }

  renderHud() {
    if (!this.racingHud) return;
    if (this.paused) this.racingAudio?.update({ speedRatio: 0, rpmRatio: 0.15 });
    this.racingHud.update({
      ...(this._lastHudState || { zone: this.biome?.name || 'VELOCITY', stageLabel: `STAGE ${this.level} / 30` }),
      banner: this.paused ? 'PAUSED — PRESS P TO RESUME' : ''
    });
  }

  teardownScene() {
    this.racingAudio?.stop();
    this.racingAudio = null;
    this.racingHud?.destroy();
    this.racingHud = null;
    super.teardownScene();
  }
}

export default VelocityCityOfDreams;
