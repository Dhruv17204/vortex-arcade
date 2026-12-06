// Neon Drift: Apex Circuit — Cinematic AAA Arcade Racing & Drift Engine (V3)
// 30 Curated Campaign Stages, 6 Distinct Racing Worlds, Hand-Crafted Track Layouts,
// Real Vehicle Physics, High-Precision Steering & Intentional Drift Mechanics

import { CharacterRenderer } from '../character-renderer.js';
import { NeonDrift3DRenderer } from '../renderers/neon-drift-3d.js';
import {
  RACING_WORLDS,
  STAGE_CONFIGS,
  getStageConfig,
  getWorldConfig
} from './neon-drift-stages.js';

export class NeonDrift {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;
    this.onStageComplete = null;
    this.renderer3D = null;
    this.quality = typeof localStorage !== 'undefined' ? (localStorage.getItem('vortex_quality') || 'ULTRA') : 'ULTRA';

    // Loop & Timing
    this.running = false;
    this.paused = false;
    this.loopRunning = false;
    this.animId = null;
    this.lastTime = 0;
    this.listenersAttached = false;

    // Stage & Progression Configuration
    this.currentLevel = 1;
    this.stageConfig = getStageConfig(1);
    this.worldConfig = getWorldConfig('tokyo');

    this.stageDistance = 1200; // meters to finish line
    this.worldDistance = 0; // current distance traveled
    this.targetScore = 1200;
    this.score = 0;
    this.totalBankedScore = 0;

    // Stage Objectives & Telemetry
    this.stageTimer = 0;
    this.topSpeedReached = 0;
    this.perfectApexHits = 0;
    this.cleanDrivingTime = 0;
    this.maxComboAchieved = 1.0;
    this.nearMissCount = 0;
    this.trafficCollisions = 0;
    this.wallHits = 0;
    this.cleanRun = true;
    this.objectiveCompleted = false;
    this.objectiveStatusText = '';

    // Stage Biome Themes (Rotates with 6 Racing Worlds)
    this.biomes = [
      { name: 'Tokyo Midnight Apex', skyTop: '#040711', skyBot: '#0d1527', road: '#131926', curb1: '#dc2626', curb2: '#f8fafc', neon: '#d6a85f' },
      { name: 'Coastal Sunset Highway', skyTop: '#1e1b4b', skyBot: '#7c2d12', road: '#1f132b', curb1: '#f97316', curb2: '#fed7aa', neon: '#fb923c' },
      { name: 'Mountain Alpine Pass', skyTop: '#061a2e', skyBot: '#0f385e', road: '#152438', curb1: '#38bdf8', curb2: '#ffffff', neon: '#a5f3fc' },
      { name: 'Red Rock Canyon Circuit', skyTop: '#2c0b0e', skyBot: '#581c1c', road: '#221516', curb1: '#ef4444', curb2: '#fed7aa', neon: '#f97316' },
      { name: 'Neo Cyber Loop', skyTop: '#180728', skyBot: '#3b0764', road: '#1f132b', curb1: '#ec4899', curb2: '#06b6d4', neon: '#38bdf8' },
      { name: 'Apex Grand Prix Arena', skyTop: '#1a0505', skyBot: '#3f0c0c', road: '#1a0f0f', curb1: '#ea580c', curb2: '#fef08a', neon: '#e11d48' }
    ];

    // Car Dynamics & Physics
    this.carX = 480; // horizontal position on canvas (480 is center)
    this.carY = 410; // fixed player visual height
    this.speed = 0; // forward speed in km/h (0 to maxSpeed)
    this.maxSpeed = 195; // km/h
    this.acceleration = 138; // km/h per sec
    this.braking = 245; // km/h per sec
    this.coastFriction = 36; // km/h per sec
    this.reverseMax = -40; // max reverse speed

    this.steerAngle = 0; // visual steering wheel angle (-0.45 to +0.45 rad)
    this.carAngle = 0; // orientation of car body
    this.lateralVelocity = 0; // sideways sliding velocity

    // Drift Mechanics (Explicit Handbrake Activation Only)
    this.isDrifting = false;
    this.driftDirection = 0; // -1 left, 1 right
    this.driftAngle = 0; // body yaw offset during drift (up to 0.7 rad)
    this.driftMultiplier = 1.0;
    this.driftDuration = 0;
    this.currentDriftPoints = 0;
    this.lastTireScreech = 0;

    // Track Geometry & Curvature Profile
    this.trackWidth = 440; // Playable road width in pixels (centered at 480)
    this.trackOffset = 0;
    this.currentCurvature = 0;
    this.targetCurvature = 0;
    this.trackSegments = [];
    this.apexZones = []; // clipping points on inner corners
    this.checkpoints = [];
    this.obstacles = [];
    this.apexBannerText = '';
    this.apexBannerTimer = 0;
    this.hasStartedRace = false;

    // Traffic System
    this.trafficCars = [];

    // Visual Effects
    this.skidMarks = [];
    this.smokeParticles = [];
    this.sparkParticles = [];
    this.screenShake = 0;

    // Input Management
    this.activeKeys = new Set();
    this.touchControls = {
      steerLeft: false,
      steerRight: false,
      gas: false,
      brake: false,
      drift: false
    };

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleBlur = this.handleBlur.bind(this);
  }

  getControls() {
    return 'W / UP: Gas | S / DOWN: Brake / Reverse | A / LEFT: Steer Left | D / RIGHT: Steer Right | SPACE: Handbrake Drift | R: Restart | ESC: Pause';
  }

  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;
    this.onStageComplete = onStageComplete;

    this.attachListeners();
    this.buildStageTrack(this.currentLevel);

    // Initialize 3D Three.js Renderer if container is available
    try {
      if (this.canvas && this.canvas.parentElement) {
        this.renderer3D = new NeonDrift3DRenderer();
        this.renderer3D.setQuality(this.quality);
        const success = this.renderer3D.init(this.canvas.parentElement, this.canvas);
        if (success && this.stageConfig) {
          this.renderer3D.setStage(this.stageConfig, this.worldConfig);
        } else if (!success) {
          this.renderer3D = null;
        }
      }
    } catch (e) {
      console.warn('3D renderer initialization caught error, using 2D fallback:', e);
      this.renderer3D = null;
    }
  }

  setQuality(qualityKey) {
    this.quality = qualityKey;
    if (this.renderer3D) {
      this.renderer3D.setQuality(qualityKey);
    }
  }

  setLevel(levelNum, profile) {
    this.currentLevel = Math.max(1, Math.min(30, levelNum));
    this.stageConfig = getStageConfig(this.currentLevel);
    this.worldConfig = getWorldConfig(this.stageConfig ? this.stageConfig.worldId : 'tokyo');

    // Backward-compatible target score overrides from profile or stage config
    if (profile && profile.targetScore) {
      this.targetScore = profile.targetScore;
    } else {
      this.targetScore = this.stageConfig ? this.stageConfig.targetScore : (1000 + (this.currentLevel - 1) * 350);
    }

    this.maxSpeed = this.stageConfig ? this.stageConfig.maxSpeedCap : (190 + this.currentLevel * 3.5);
    // Road width scaled to 2D canvas coordinates (~440px default)
    const baseWidthUnits = this.stageConfig ? this.stageConfig.roadWidth : 14.5;
    this.trackWidth = Math.round(baseWidthUnits * 30.34);

    this.buildStageTrack(this.currentLevel);

    if (this.renderer3D && this.renderer3D.active) {
      this.renderer3D.setStage(this.stageConfig, this.worldConfig);
    }

    this.reset();
  }

  // Generate Stage Curvature Profile, Apex Zones, Obstacles, Checkpoints & Traffic from Curated Stage Config
  buildStageTrack(levelNum) {
    this.trackSegments = [];
    this.apexZones = [];
    this.trafficCars = [];
    this.obstacles = [];
    this.checkpoints = [];

    const cfg = this.stageConfig || getStageConfig(levelNum);
    const halfWidth = this.trackWidth / 2;
    let distAcc = 0;

    if (cfg && Array.isArray(cfg.turnSequence) && cfg.turnSequence.length > 0) {
      for (let i = 0; i < cfg.turnSequence.length; i++) {
        const turn = cfg.turnSequence[i];
        this.trackSegments.push({
          start: distAcc,
          end: distAcc + turn.length,
          curvature: turn.curve
        });

        // Add Apex Clipping Zones anchored to the actual turn segment bounds
        if (turn.hasApex || Math.abs(turn.curve) >= 0.25) {
          this.apexZones.push({
            distance: distAcc + turn.length * 0.5,
            start: distAcc + turn.length * 0.15,
            end: distAcc + turn.length * 0.85,
            side: turn.curve > 0 ? 1 : -1, // 1 = right apex, -1 = left apex
            hit: false,
            label: turn.label || `APEX ${this.apexZones.length + 1}`
          });
        }

        distAcc += turn.length;
      }
      this.stageDistance = distAcc;
    } else {
      // Procedural fallback
      const segmentCount = Math.ceil((1200 + (levelNum - 1) * 140) / 140);
      for (let i = 0; i < segmentCount; i++) {
        const segLength = 120 + ((i * 37 + levelNum * 13) % 80);
        let curve = 0;
        if (i > 0 && i < segmentCount - 1) {
          const pattern = (i + levelNum * 2) % 6;
          if (pattern === 1) curve = -0.55 - levelNum * 0.015;
          else if (pattern === 2) curve = 0.55 + levelNum * 0.015;
          else if (pattern === 3) curve = 0.85 + levelNum * 0.02;
          else if (pattern === 4) curve = -0.85 - levelNum * 0.02;
          else curve = 0;
        }

        this.trackSegments.push({
          start: distAcc,
          end: distAcc + segLength,
          curvature: curve
        });

        if (Math.abs(curve) >= 0.5) {
          this.apexZones.push({
            distance: distAcc + segLength * 0.5,
            start: distAcc + segLength * 0.15,
            end: distAcc + segLength * 0.85,
            side: curve > 0 ? 1 : -1,
            hit: false
          });
        }
        distAcc += segLength;
      }
      this.stageDistance = distAcc;
    }

    // Clone concrete chicane obstacles & checkpoints from curated config
    if (cfg && Array.isArray(cfg.obstacles)) {
      this.obstacles = cfg.obstacles.map((o, idx) => ({
        id: idx,
        distance: o.distance,
        laneU: o.laneU,
        laneX: o.laneU * halfWidth,
        width: o.width || 2.2,
        pixelWidth: (o.width || 2.2) * 30.34,
        type: o.type || 'concrete_barrier',
        label: o.label || 'Concrete Barrier'
      }));
    }

    if (cfg && Array.isArray(cfg.checkpoints)) {
      this.checkpoints = cfg.checkpoints.map(cp => ({
        ...cp,
        reached: false
      }));
    }

    // Populate Traffic Vehicles scaled proportionally to road width
    if (cfg && cfg.traffic && cfg.traffic.enabled && cfg.traffic.count > 0) {
      const count = cfg.traffic.count;
      const baseTrafficSpeed = cfg.traffic.speed || 85;
      const usableDistance = Math.max(500, this.stageDistance - 360);
      const spacing = usableDistance / count;
      const laneRatios = [-0.54, -0.20, 0.20, 0.54];

      for (let t = 0; t < count; t++) {
        const laneU = count === 1 ? 0.54 : laneRatios[(t * 2 + 1) % laneRatios.length];
        const spawnDist = count === 1 ? Math.min(this.stageDistance * 0.5, 580) : (280 + t * spacing + ((t * 67) % 70));
        this.trafficCars.push({
          id: t,
          distance: spawnDist,
          laneU,
          laneX: laneU * halfWidth,
          speed: baseTrafficSpeed + ((t % 3) - 1) * 8,
          color: ['#06b6d4', '#f59e0b', '#ec4899', '#10b981', '#a855f7'][t % 5],
          overtaken: false
        });
      }
    }
  }

  // Get track curvature at distance with smooth cosine interpolation
  getCurvatureAt(dist) {
    for (let i = 0; i < this.trackSegments.length; i++) {
      const seg = this.trackSegments[i];
      if (dist >= seg.start && dist < seg.end) {
        const t = (dist - seg.start) / (seg.end - seg.start);
        const nextSeg = this.trackSegments[i + 1] || seg;
        const c1 = seg.curvature;
        const c2 = nextSeg.curvature;
        const factor = (1 - Math.cos(t * Math.PI)) / 2;
        return c1 + (c2 - c1) * factor;
      }
    }
    return 0;
  }

  attachListeners() {
    if (this.listenersAttached || typeof window === 'undefined') return;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.listenersAttached = true;
  }

  detachListeners() {
    if (!this.listenersAttached || typeof window === 'undefined') return;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.listenersAttached = false;
    this.activeKeys.clear();
  }

  handleKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space'].includes(e.code)) {
      e.preventDefault();
      this.activeKeys.add(e.code);
    } else if (e.code === 'KeyR') {
      e.preventDefault();
      this.restart();
    } else if (e.code === 'Escape') {
      e.preventDefault();
      this.togglePause();
    }
  }

  handleKeyUp(e) {
    this.activeKeys.delete(e.code);
  }

  handleBlur() {
    this.activeKeys.clear();
  }

  start() {
    this.running = true;
    this.paused = false;
    this.reset();
    this.lastTime = performance.now();
    if (!this.loopRunning) {
      this.loopRunning = true;
      this.loop(this.lastTime);
    }
  }

  restart() {
    this.reset();
    this.attachListeners();
    this.running = true;
    this.paused = false;
    this.lastTime = performance.now();
    if (!this.loopRunning) {
      this.loopRunning = true;
      this.loop(this.lastTime);
    }
  }

  reset() {
    this.carX = 480;
    this.carY = 410;
    this.speed = 0;
    this.steerAngle = 0;
    this.carAngle = 0;
    this.lateralVelocity = 0;
    this.worldDistance = 0;
    this.trackOffset = 0;
    this.currentCurvature = 0;

    this.isDrifting = false;
    this.driftDirection = 0;
    this.driftAngle = 0;
    this.driftMultiplier = 1.0;
    this.driftDuration = 0;
    this.currentDriftPoints = 0;

    this.score = 0;
    this.totalBankedScore = 0;
    this.skidMarks = [];
    this.smokeParticles = [];
    this.sparkParticles = [];
    this.screenShake = 0;
    this.apexBannerText = '';
    this.apexBannerTimer = 0;

    // Reset Stage Objectives & Telemetry
    this.stageTimer = 0;
    this.hasStartedRace = false;
    this.topSpeedReached = 0;
    this.perfectApexHits = 0;
    this.cleanDrivingTime = 0;
    this.maxComboAchieved = 1.0;
    this.nearMissCount = 0;
    this.trafficCollisions = 0;
    this.wallHits = 0;
    this.cleanRun = true;
    this.objectiveCompleted = false;
    this.objectiveStatusText = '';

    // Reset apex zone hits & checkpoints
    this.apexZones.forEach(az => (az.hit = false));
    if (this.checkpoints) this.checkpoints.forEach(cp => (cp.reached = false));

    // Reset traffic positions
    if (this.stageConfig && this.stageConfig.traffic && this.stageConfig.traffic.enabled) {
      const count = this.trafficCars.length;
      const usableDistance = Math.max(500, this.stageDistance - 360);
      const spacing = usableDistance / Math.max(1, count);
      this.trafficCars.forEach((tc, idx) => {
        tc.distance = count === 1 ? Math.min(this.stageDistance * 0.5, 580) : (280 + idx * spacing + ((idx * 67) % 70));
        tc.overtaken = false;
      });
    }
  }

  togglePause() {
    if (!this.running) return;
    this.paused = !this.paused;
    if (!this.paused) {
      this.lastTime = performance.now();
      if (!this.loopRunning) {
        this.loopRunning = true;
        this.loop(this.lastTime);
      }
    }
  }

  // Main Delta-Time Update Cycle
  update(dt) {
    if (!this.running || this.paused) return;

    // Input States
    const gas = this.activeKeys.has('KeyW') || this.activeKeys.has('ArrowUp') || this.touchControls.gas;
    const brake = this.activeKeys.has('KeyS') || this.activeKeys.has('ArrowDown') || this.touchControls.brake;
    const left = this.activeKeys.has('KeyA') || this.activeKeys.has('ArrowLeft') || this.touchControls.steerLeft;
    const right = this.activeKeys.has('KeyD') || this.activeKeys.has('ArrowRight') || this.touchControls.steerRight;
    const handbrake = this.activeKeys.has('Space') || this.touchControls.drift;

    // Telemetry — race clock starts only once driver launches or throttle is applied
    if (gas || brake || Math.abs(this.speed) > 0.5 || this.worldDistance > 0) {
      this.hasStartedRace = true;
    }
    if (this.hasStartedRace) {
      this.stageTimer += dt;
    }

    // 1. Acceleration & Braking Dynamics
    if (gas) {
      if (this.speed < 0) {
        // Quick brake out of reverse back to forward
        this.speed = Math.min(this.maxSpeed, this.speed + this.braking * 1.6 * dt);
      } else {
        // Realistic torque curve with sustained high-speed pull
        const torque = Math.max(0.42, 1 - (this.speed / this.maxSpeed) * 0.62);
        this.speed = Math.min(this.maxSpeed, this.speed + this.acceleration * torque * dt);
      }
    } else if (brake) {
      if (this.speed > 0.5) {
        // Controlled, predictable progressive braking
        this.speed = Math.max(0, this.speed - this.braking * dt);
      } else {
        // Reverse gear engages smoothly only after car is stopped
        this.speed = Math.max(this.reverseMax, this.speed - this.acceleration * 0.45 * dt);
      }
    } else {
      // Natural rolling friction coasting
      if (this.speed > 0) {
        this.speed = Math.max(0, this.speed - this.coastFriction * dt);
      } else if (this.speed < 0) {
        this.speed = Math.min(0, this.speed + this.coastFriction * dt);
      }
    }

    this.topSpeedReached = Math.max(this.topSpeedReached, this.speed);

    // 2. Track Curvature Progression
    const metersTravelled = (this.speed / 3.6) * dt; // km/h to m/s
    this.worldDistance += metersTravelled;
    this.targetCurvature = this.getCurvatureAt(this.worldDistance);
    this.currentCurvature += (this.targetCurvature - this.currentCurvature) * 4.2 * dt;

    // 3. Precision Steering & Intentional Drift Separation (A = Left [-], D = Right [+])
    const inputDir = (left ? -1 : 0) + (right ? 1 : 0);
    const isCounterSteer = (inputDir !== 0) && (Math.sign(this.steerAngle) !== 0) && (Math.sign(inputDir) !== Math.sign(this.steerAngle));

    if (inputDir !== 0) {
      // Progressive speed-scaled steering response: responsive without twitchiness
      const speedFactor = Math.min(1.0, Math.max(0.40, Math.abs(this.speed) / 75));
      const targetSteer = inputDir * 0.45;
      // Counter-steering responds briskly to catch and balance the chassis smoothly
      const responseRate = (isCounterSteer ? 11.5 : 7.5) * speedFactor;
      this.steerAngle += (targetSteer - this.steerAngle) * Math.min(1, responseRate * dt);
      this.steerAngle = Math.max(-0.45, Math.min(0.45, this.steerAngle));
    } else {
      // Smooth exponential stabilization back to straight with zero wobble or snap-back
      this.steerAngle *= Math.pow(0.004, dt);
      if (Math.abs(this.steerAngle) < 0.001) this.steerAngle = 0;
    }

    // Handbrake Drift Initiation — STRICTLY requires Space at speed with steering angle
    // Ordinary A/D steering NEVER triggers automatic drifting
    const canDrift = Math.abs(this.speed) > 35 && handbrake && Math.abs(this.steerAngle) > 0.08;

    if (canDrift) {
      this.isDrifting = true;
      this.driftDirection = this.steerAngle < 0 ? -1 : 1;

      // Body tilts sideways into drift yaw smoothly
      const targetDriftAngle = this.driftDirection * 0.65;
      this.driftAngle += (targetDriftAngle - this.driftAngle) * 7.2 * dt;

      // Bounded lateral slide velocity so long drifts remain balanced & controllable via A/D
      const targetLatVel = this.driftDirection * 185;
      this.lateralVelocity += (targetLatVel - this.lateralVelocity) * Math.min(1, 5.5 * dt);

      // Tire scrub deceleration during slide
      this.speed = Math.max(25, this.speed - 28 * dt);

      // Accumulate Drift Combo & Score
      this.driftDuration += dt;
      this.driftMultiplier = Math.min(5.0, 1.0 + this.driftDuration * 0.45);
      this.maxComboAchieved = Math.max(this.maxComboAchieved, this.driftMultiplier);

      const pointsThisFrame = Math.floor(
        Math.abs(this.driftAngle) * (Math.abs(this.speed) / 10) * this.driftMultiplier * 40 * dt
      );
      this.currentDriftPoints += pointsThisFrame;

      // Billowing tire smoke from rear wheels
      this.emitTireSmoke();

      // Persistent rubber skid marks
      this.recordSkidMarks();

      // Audio feedback
      const now = performance.now();
      if (now - this.lastTireScreech > 320 && this.sound) {
        if (this.sound.turbo) this.sound.turbo();
        this.lastTireScreech = now;
      }
    } else {
      // Clean recovery from drift: bank points and stabilize chassis grip immediately
      if (this.isDrifting && this.currentDriftPoints > 0) {
        this.totalBankedScore += Math.floor(this.currentDriftPoints);
        if (this.sound) if (this.sound.score) this.sound.score();
        this.currentDriftPoints = 0;
      }
      this.isDrifting = false;
      this.driftDuration = 0;
      this.driftMultiplier = Math.max(1.0, this.driftMultiplier - 2.5 * dt);
      this.driftAngle *= Math.pow(0.015, dt);
      if (Math.abs(this.driftAngle) < 0.002) this.driftAngle = 0;
      this.lateralVelocity *= Math.pow(0.002, dt);
      if (Math.abs(this.lateralVelocity) < 0.5) this.lateralVelocity = 0;
    }

    // 4. Update Horizontal Car Position (High Grip & Forward Momentum Preservation)
    const centrifugalForce = -this.currentCurvature * (this.speed / 100) * 55 * dt;

    if (this.isDrifting) {
      this.carX += (this.steerAngle * 310 + this.lateralVelocity) * dt + centrifugalForce;
    } else {
      // Normal steering preserves forward momentum with clean grip and zero unwanted sideways slide
      const forwardFactor = Math.abs(this.speed) > 5 ? 1.0 : (Math.abs(this.speed) / 5);
      this.carX += (this.steerAngle * 355 * forwardFactor) * dt + centrifugalForce * 0.35;
      this.lateralVelocity *= Math.pow(0.0005, dt);
      if (Math.abs(this.lateralVelocity) < 0.5) this.lateralVelocity = 0;
    }

    // Visual Car Orientation Angle
    this.carAngle = this.steerAngle * 0.5 + this.driftAngle;

    // 5. Track-Relative Boundary & Solid Collision Handling
    // Normalized lateral coordinate: u in [-1, 1], centered at 480
    const halfWidth = this.trackWidth / 2;
    const u = (this.carX - 480) / halfWidth;

    if (Math.abs(u) > 0.80 && Math.abs(u) <= 0.88) {
      // Rumble Strip Zone: Haptic rumble feedback, mild speed scrub, gentle centering force
      this.screenShake = Math.max(this.screenShake, 3.5);
      this.speed = Math.max(20, this.speed - 12 * dt);
      this.carX -= Math.sign(u) * 60 * dt;
    } else if (Math.abs(u) > 0.88) {
      // Solid Armco Barrier & Wall Containment: car CANNOT pass through
      const clampU = Math.sign(u) * 0.88;
      this._applySolidCollisionResponse(-Math.sign(u), 480 + clampU * halfWidth, 'SOLID BARRIER HIT');
    } else if (this.speed > 45) {
      this.cleanDrivingTime += dt;
    }

    // Solid Concrete Obstacles Collision Check (Shared across 2D & 3D)
    if (this.obstacles && this.obstacles.length > 0) {
      const carHalfPx = 28;
      for (let i = 0; i < this.obstacles.length; i++) {
        const obs = this.obstacles[i];
        const relZ = obs.distance - this.worldDistance;
        const obsHalfPx = (obs.pixelWidth || 64) / 2;
        const playerLat = this.carX - 480;
        if (Math.abs(relZ) < 4.5 && Math.abs(playerLat - obs.laneX) < (carHalfPx + obsHalfPx)) {
          const pushDir = playerLat >= obs.laneX ? 1 : -1;
          const clampedX = 480 + obs.laneX + pushDir * (carHalfPx + obsHalfPx + 2);
          this._applySolidCollisionResponse(pushDir, clampedX, 'CONCRETE BARRIER IMPACT');
          // Prevent overlapping forward movement through solid concrete obstacle
          if (relZ > 0 && relZ < 4.2) {
            this.worldDistance = Math.max(0, obs.distance - 4.5);
          }
        }
      }
    }

    // 3D Engine Solid Collision Check against buildings, obstacles and barriers
    if (this.renderer3D && this.renderer3D.active && this.renderer3D.checkSolidCollision) {
      const normX = (this.carX - 480) / halfWidth;
      const car3DX = -normX * (this.renderer3D.trackWidth * 0.5);
      const col = this.renderer3D.checkSolidCollision(car3DX, 0, 1.9, 4.3, this.stageConfig?.obstacles, this.worldDistance);
      if (col.collided) {
        const clampedNormX = -col.clampedX / (this.renderer3D.trackWidth * 0.5);
        const clampedX = 480 + Math.max(-0.88, Math.min(0.88, clampedNormX)) * halfWidth;
        this._applySolidCollisionResponse(-col.normalX, clampedX, `SOLID ${col.type.toUpperCase()} IMPACT`);
      }
    }

    // 6. Traffic Car Simulation & Collision Handling
    if (this.trafficCars.length > 0) {
      for (let t = 0; t < this.trafficCars.length; t++) {
        const tc = this.trafficCars[t];
        tc.distance += (tc.speed / 3.6) * dt;

        const longitudinalDist = tc.distance - this.worldDistance;
        const playerLateral = this.carX - 480;
        const lateralDist = Math.abs(playerLateral - tc.laneX);

        // Collision check: solid vehicle bounding overlap
        if (Math.abs(longitudinalDist) < 6 && lateralDist < 42) {
          this.trafficCollisions++;
          const pushDir = playerLateral >= tc.laneX ? 1 : -1;
          const clampedX = Math.max(480 - halfWidth * 0.85, Math.min(480 + halfWidth * 0.85, 480 + tc.laneX + pushDir * 44));
          this._applySolidCollisionResponse(pushDir, clampedX, 'TRAFFIC CRASH');
          tc.distance += 12;
          tc.speed += 18;
        }
        // Near-miss check: overtakes close by at high speed (>90 km/h) without crash
        else if (!tc.overtaken && longitudinalDist < 0 && longitudinalDist > -25 && lateralDist < 75 && this.speed > 90) {
          tc.overtaken = true;
          this.nearMissCount++;
          this.score += 250;
          this.apexBannerText = '⚡ NEAR MISS! +250 ⚡';
          this.apexBannerTimer = 1.4;
          if (this.sound && this.sound.score) this.sound.score();
        }
      }
    }

    // 6b. Checkpoints Progression
    if (this.checkpoints && this.checkpoints.length > 0) {
      this.checkpoints.forEach(cp => {
        if (!cp.reached && this.worldDistance >= cp.distance) {
          cp.reached = true;
          this.apexBannerText = `✓ ${cp.label || 'CHECKPOINT REACHED'}!`;
          this.apexBannerTimer = 1.4;
          if (this.sound && this.sound.score) this.sound.score();
        }
      });
    }

    // 7. Apex Clipping Zone Detection (Strict Racing Line Inside Designated Corner)
    this.apexZones.forEach(az => {
      const inTurnRange = az.start !== undefined
        ? (this.worldDistance >= az.start && this.worldDistance <= az.end && Math.abs(this.worldDistance - az.distance) < 28)
        : (Math.abs(this.worldDistance - az.distance) < 28);

      if (!az.hit && inTurnRange) {
        const targetSideX = 480 + az.side * (halfWidth * 0.72);
        const distToApex = Math.abs(this.carX - targetSideX);
        const lineTolerance = Math.max(46, halfWidth * 0.28);

        // Requires speed and inner-corner racing line while steering/drifting
        if (Math.abs(this.speed) > 45 && (this.isDrifting || Math.abs(this.steerAngle) > 0.14) && distToApex <= lineTolerance) {
          az.hit = true;
          this.perfectApexHits++;
          const bonus = Math.floor(500 * this.driftMultiplier);
          this.currentDriftPoints += bonus;
          const apexTitle = az.label ? az.label.toUpperCase() : 'PERFECT APEX';
          this.apexBannerText = `✦ ${apexTitle} CLIPPED! +${bonus} ✦`;
          this.apexBannerTimer = 1.8;
          if (this.sound && this.sound.click) this.sound.click();
        }
      }
    });

    if (this.apexBannerTimer > 0) {
      this.apexBannerTimer -= dt;
      if (this.apexBannerTimer <= 0) this.apexBannerText = '';
    }

    // 8. Update Particles & Skid Marks
    this.updateParticles(dt, metersTravelled);

    // Screen Shake Decay
    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - 38 * dt);
    }

    // 9. Total Score Accumulation
    this.score = Math.floor(this.worldDistance * 0.8) + this.totalBankedScore + Math.floor(this.currentDriftPoints);
    if (this.onScore) this.onScore(this.score);

    // 10. Stage Finish Check
    if (this.worldDistance >= this.stageDistance) {
      this.handleStageCompletion();
    }

    // 11. Update 3D Graphics Engine
    if (this.renderer3D && this.renderer3D.active) {
      this.renderer3D.update(this, dt);
    }
  }

  // Unified solid impact response: containment, restitution bounce, speed penalty, sparks, audio, combo reset
  _applySolidCollisionResponse(normalX, clampedCarX, label) {
    const penaltyMult = 1 - (this.stageConfig?.collisionPenalty || 0.22);
    this.carX = clampedCarX;
    this.lateralVelocity = normalX * 55;
    this.speed = Math.max(15, this.speed * penaltyMult);
    this.screenShake = 16;
    this.spawnSparks(this.carX - normalX * 14, this.carY);
    if (this.sound && this.sound.bounce) this.sound.bounce();

    this.wallHits = (this.wallHits || 0) + 1;
    this.cleanRun = false;

    if (this.currentDriftPoints > 0) {
      this.currentDriftPoints = 0;
      this.driftMultiplier = 1.0;
    }
    this.apexBannerText = `⚠️ ${label} — COMBO BROKEN!`;
    this.apexBannerTimer = 1.4;
  }

  emitTireSmoke() {
    const rearX = this.carX - Math.sin(this.carAngle) * 30;
    const rearY = this.carY + Math.cos(this.carAngle) * 30;

    for (let i = 0; i < 2; i++) {
      const offsetX = (i === 0 ? -1 : 1) * 16 * Math.cos(this.carAngle);
      const offsetY = (i === 0 ? -1 : 1) * 16 * Math.sin(this.carAngle);

      this.smokeParticles.push({
        x: rearX + offsetX + (Math.random() - 0.5) * 8,
        y: rearY + offsetY + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 40 - Math.sin(this.carAngle) * 30,
        vy: 40 + Math.random() * 60,
        radius: 8 + Math.random() * 8,
        alpha: 0.75,
        maxRadius: 28 + Math.random() * 12
      });
    }
  }

  recordSkidMarks() {
    const rearX = this.carX;
    const rearY = this.carY + 22;

    this.skidMarks.push({
      x1: rearX - 16,
      x2: rearX + 16,
      y: rearY,
      worldY: this.worldDistance,
      alpha: 0.65
    });

    if (this.skidMarks.length > 250) {
      this.skidMarks.shift();
    }
  }

  spawnSparks(x, y) {
    for (let i = 0; i < 18; i++) {
      const angle = (Math.random() - 0.5) * Math.PI;
      const spd = 120 + Math.random() * 180;
      this.sparkParticles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0.35 + Math.random() * 0.25,
        color: Math.random() > 0.5 ? '#fef08a' : '#f97316'
      });
    }
  }

  updateParticles(dt, metersTravelled) {
    // Scroll skid marks with track movement
    const pixelScroll = metersTravelled * 16;
    for (let i = this.skidMarks.length - 1; i >= 0; i--) {
      this.skidMarks[i].y += pixelScroll;
      if (this.skidMarks[i].y > 560) {
        this.skidMarks.splice(i, 1);
      }
    }

    // Smoke particles
    for (let i = this.smokeParticles.length - 1; i >= 0; i--) {
      const p = this.smokeParticles[i];
      p.x += p.vx * dt;
      p.y += (p.vy + pixelScroll * 40) * dt;
      p.radius += (p.maxRadius - p.radius) * 3 * dt;
      p.alpha -= 1.1 * dt;
      if (p.alpha <= 0 || p.y > 560) {
        this.smokeParticles.splice(i, 1);
      }
    }

    // Sparks
    for (let i = this.sparkParticles.length - 1; i >= 0; i--) {
      const sp = this.sparkParticles[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.life -= dt;
      if (sp.life <= 0) {
        this.sparkParticles.splice(i, 1);
      }
    }
  }

  // Evaluates 1, 2, or 3 Stars based on Curated Objective Thresholds
  evaluateStars() {
    let stars = 1;
    const obj = this.stageConfig ? this.stageConfig.objective : null;

    if (obj) {
      const driftPts = this.totalBankedScore + Math.floor(this.currentDriftPoints);

      // Stage 5 & Technical Apex Challenges
      if (obj.type === 'technical_challenge') {
        const reqApex = obj.targetApex || 4;
        const reqDrift = obj.targetDrift || 2500;
        const reqTime = obj.targetTime || 55;
        const isClean = !obj.cleanRunRequired || ((this.wallHits || 0) === 0);

        if (this.perfectApexHits >= reqApex && driftPts >= reqDrift && this.stageTimer <= reqTime && isClean) {
          stars = 3;
        } else if (this.perfectApexHits >= 3 && driftPts >= 1800 && this.stageTimer <= 65) {
          stars = 2;
        } else {
          stars = 1;
        }
        return stars;
      }

      // Stage 1 & Time Trial / Finish Challenges
      if (obj.type === 'time_trial' || obj.type === 'finish') {
        const tGold = obj.targetTime || (obj.thresholds ? obj.thresholds.gold : 45);
        const tSilver = tGold + 8;
        if (this.stageTimer <= tGold) stars = 3;
        else if (this.stageTimer <= tSilver) stars = 2;
        else stars = 1;
        return stars;
      }

      // Drift Challenges
      if (obj.type === 'drift' || obj.type === 'drift_challenge') {
        const target = obj.targetDrift || (obj.thresholds ? obj.thresholds.gold : 1500);
        if (driftPts >= target) stars = 3;
        else if (driftPts >= target * 0.7) stars = 2;
        else stars = 1;
        return stars;
      }

      // Threshold-based objectives
      if (obj.thresholds) {
        const t = obj.thresholds;
        if (obj.type === 'traffic_escape') {
          if (this.trafficCollisions <= t.gold) stars = 3;
          else if (this.trafficCollisions <= t.silver) stars = 2;
          else stars = 1;
        } else if (obj.type === 'perfect_corner') {
          if (this.perfectApexHits >= t.gold) stars = 3;
          else if (this.perfectApexHits >= t.silver) stars = 2;
          else stars = 1;
        } else if (obj.type === 'speed_challenge') {
          if (this.topSpeedReached >= t.gold) stars = 3;
          else if (this.topSpeedReached >= t.silver) stars = 2;
          else stars = 1;
        } else if (obj.type === 'precision_driving') {
          if (this.cleanDrivingTime >= t.gold) stars = 3;
          else if (this.cleanDrivingTime >= t.silver) stars = 2;
          else stars = 1;
        } else if (obj.type === 'combo_challenge') {
          if (this.maxComboAchieved >= t.gold) stars = 3;
          else if (this.maxComboAchieved >= t.silver) stars = 2;
          else stars = 1;
        }
        return stars;
      }
    }

    // Default Score-based rating
    if (this.score >= this.targetScore * 1.4) stars = 3;
    else if (this.score >= this.targetScore) stars = 2;
    else stars = 1;

    // High performance override
    if (this.score >= this.targetScore * 1.5) {
      stars = 3;
    }

    return stars;
  }

  handleStageCompletion() {
    this.running = false;
    const stars = this.evaluateStars();

    if (this.sound) if (this.sound.score) this.sound.score();

    if (this.onStageComplete) {
      this.onStageComplete(this.score, stars, this.currentLevel, this.stageConfig ? this.stageConfig.rewards : null);
    } else if (this.onGameOver) {
      this.onGameOver(this.score);
    }
  }

  // =========================================================================
  // RENDER ENGINE (Dynamic Curved Track, Real-Time HUD & Visual Effects)
  // =========================================================================

  draw() {
    const { ctx, canvas } = this;
    if (!ctx || !canvas) return;
    const w = canvas.width;
    const h = canvas.height;

    // 1. Render 3D Scene if active
    if (this.renderer3D && this.renderer3D.active) {
      this.renderer3D.render();

      // Clear 2D canvas for transparent crisp HUD layer
      ctx.clearRect(0, 0, w, h);

      ctx.save();
      if (this.screenShake > 0) {
        const ox = (Math.random() - 0.5) * this.screenShake;
        const oy = (Math.random() - 0.5) * this.screenShake;
        ctx.translate(ox, oy);
      }

      const biomeIdx = Math.floor((this.currentLevel - 1) / 5) % this.biomes.length;
      const theme = this.biomes[biomeIdx];

      // Dynamic Speed Atmosphere
      this.drawSpeedAtmosphere(ctx, w, h, theme);

      // Complete Racing HUD & Telemetry
      this.drawHUD(ctx, w, h, theme);

      // In-Game Pause Screen (if paused)
      if (this.paused) {
        this.drawPauseOverlay(ctx, w, h);
      }

      ctx.restore();
      return;
    }

    // 2. 2D Fallback Rendering (Headless test environments & WebGL disabled fallback)
    ctx.save();

    // Camera Screen Shake
    if (this.screenShake > 0) {
      const ox = (Math.random() - 0.5) * this.screenShake;
      const oy = (Math.random() - 0.5) * this.screenShake;
      ctx.translate(ox, oy);
    }

    const biomeIdx = Math.floor((this.currentLevel - 1) / 5) % this.biomes.length;
    const theme = this.biomes[biomeIdx];

    // 1. Sky & Horizon Gradient
    const sky = ctx.createLinearGradient(0, 0, 0, 220);
    sky.addColorStop(0, theme.skyTop);
    sky.addColorStop(1, theme.skyBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, 220);

    // 2. Parallax Distant Mountains / Skyline
    this.drawParallaxScenery(ctx, w, 220, theme);

    // 3. Ground / Track Surrounds (Asphalt runoff)
    ctx.fillStyle = '#080c14';
    ctx.fillRect(0, 160, w, h - 160);

    // 4. Dynamic Curved 2.5D Race Track
    this.drawDynamicTrack(ctx, w, h, theme);

    // 5. Skid Marks on Asphalt
    this.drawSkidMarks(ctx);

    // 6. Traffic Vehicles & Concrete Obstacles in 2D
    this.drawTraffic2D(ctx, w, h);
    this.drawObstacles2D(ctx, w, h);

    // 7. Apex Clipping Zones
    this.drawApexZones(ctx);

    // 8. Checkered Finish Line (if approaching)
    this.drawFinishLine(ctx, w, h);

    // 9. Billowing Tire Smoke
    this.drawSmokeParticles(ctx);

    // 10. Spark Particles
    this.drawSparks(ctx);

    // 11. High-Performance Apex Hypercar (Player Vehicle)
    this.drawPlayerCar(ctx);

    // 12. Cinematic Speed Lines & Motion Blur
    this.drawSpeedAtmosphere(ctx, w, h, theme);

    // 13. Complete Racing HUD & Alerts
    this.drawHUD(ctx, w, h, theme);

    // 14. In-Game Pause Screen (if paused)
    if (this.paused) {
      this.drawPauseOverlay(ctx, w, h);
    }

    ctx.restore();
  }

  // Parallax Scenery (Pans with road curvature & steering)
  drawParallaxScenery(ctx, w, horizonY, theme) {
    const panOffset = -this.currentCurvature * 90 - (this.carX - 480) * 0.12;

    ctx.fillStyle = '#0a101d';
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    for (let x = 0; x <= w; x += 60) {
      const peakY = horizonY - 45 + Math.sin((x + panOffset) * 0.02) * 25;
      ctx.lineTo(x, peakY);
    }
    ctx.lineTo(w, horizonY);
    ctx.closePath();
    ctx.fill();

    // Distant Neon City Buildings
    ctx.fillStyle = 'rgba(214, 168, 95, 0.4)';
    for (let i = 0; i < 14; i++) {
      const bx = ((i * 75 + panOffset * 0.7) % (w + 100)) - 50;
      ctx.fillRect(bx, horizonY - 32 - (i % 4) * 8, 20, 32 + (i % 4) * 8);
    }
  }

  // Dynamic Curved Track Rendering
  drawDynamicTrack(ctx, w, h, theme) {
    const horizonY = 160;
    const roadBottomY = h;
    const slices = 36;
    const sliceH = (roadBottomY - horizonY) / slices;

    const scrollY = (this.worldDistance * 16) % 60; // Scrolling texture offset

    for (let i = slices - 1; i >= 0; i--) {
      const y1 = horizonY + i * sliceH;
      const y2 = y1 + sliceH;
      const p1 = (y1 - horizonY) / (roadBottomY - horizonY); // 0 at horizon, 1 at bottom
      const p2 = (y2 - horizonY) / (roadBottomY - horizonY);

      // Width expands with perspective
      const w1 = this.trackWidth * (0.35 + p1 * 0.65);
      const w2 = this.trackWidth * (0.35 + p2 * 0.65);

      // Road curves laterally based on current track curvature
      const curveOffset1 = this.currentCurvature * Math.pow(1 - p1, 1.8) * 160;
      const curveOffset2 = this.currentCurvature * Math.pow(1 - p2, 1.8) * 160;

      const cx1 = 480 + curveOffset1;
      const cx2 = 480 + curveOffset2;

      // Asphalt Track Surface
      const isAltStripe = (Math.floor((y1 + scrollY) / 28) % 2 === 0);
      ctx.fillStyle = isAltStripe ? theme.road : '#0d131f';
      ctx.beginPath();
      ctx.moveTo(cx1 - w1 / 2, y1);
      ctx.lineTo(cx1 + w1 / 2, y1);
      ctx.lineTo(cx2 + w2 / 2, y2);
      ctx.lineTo(cx2 - w2 / 2, y2);
      ctx.closePath();
      ctx.fill();

      // Red & White Apex Kerbs / Rumble Strips
      const curbW1 = 18 * p1 + 6;
      const curbW2 = 18 * p2 + 6;
      ctx.fillStyle = isAltStripe ? theme.curb1 : theme.curb2;

      // Left Curb
      ctx.beginPath();
      ctx.moveTo(cx1 - w1 / 2 - curbW1, y1);
      ctx.lineTo(cx1 - w1 / 2, y1);
      ctx.lineTo(cx2 - w2 / 2, y2);
      ctx.lineTo(cx2 - w2 / 2 - curbW2, y2);
      ctx.closePath();
      ctx.fill();

      // Right Curb
      ctx.beginPath();
      ctx.moveTo(cx1 + w1 / 2, y1);
      ctx.lineTo(cx1 + w1 / 2 + curbW1, y1);
      ctx.lineTo(cx2 + w2 / 2 + curbW2, y2);
      ctx.lineTo(cx2 + w2 / 2, y2);
      ctx.closePath();
      ctx.fill();

      // Center Dashed White/Yellow Line
      if (isAltStripe && p1 > 0.15) {
        ctx.fillStyle = '#ffffff';
        const dashW = 4 * p1 + 2;
        ctx.fillRect(cx1 - dashW / 2, y1, dashW, sliceH);
      }
    }
  }

  // Draw 2D Traffic Cars on track
  drawTraffic2D(ctx, w, h) {
    if (!this.trafficCars || this.trafficCars.length === 0) return;

    this.trafficCars.forEach(tc => {
      const distFromPlayer = tc.distance - this.worldDistance;
      if (distFromPlayer > 0 && distFromPlayer < 120) {
        const p = 1 - (distFromPlayer / 120);
        const y = 160 + p * (this.carY - 160);
        const curveOffset = this.currentCurvature * Math.pow(1 - p, 1.8) * 160;
        const scale = 0.4 + p * 0.7;
        const x = 480 + curveOffset + tc.laneX * scale;

        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);

        // Traffic vehicle body
        ctx.fillStyle = tc.color;
        ctx.fillRect(-18, -28, 36, 56);

        // Windshields & Roof
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-14, -14, 28, 28);

        // Taillights
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-16, 24, 8, 4);
        ctx.fillRect(8, 24, 8, 4);

        ctx.restore();
      }
    });
  }

  // Draw Concrete Chicane Barriers in 2D Fallback
  drawObstacles2D(ctx, w, h) {
    if (!this.obstacles || this.obstacles.length === 0) return;
    this.obstacles.forEach(obs => {
      const distFromPlayer = obs.distance - this.worldDistance;
      if (distFromPlayer > 0 && distFromPlayer < 120) {
        const p = 1 - (distFromPlayer / 120);
        const y = 160 + p * (this.carY - 160);
        const curveOffset = this.currentCurvature * Math.pow(1 - p, 1.8) * 160;
        const scale = 0.4 + p * 0.7;
        const x = 480 + curveOffset + obs.laneX * scale;
        const bw = (obs.pixelWidth || 64) * scale;
        const bh = 22 * scale;

        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(-bw / 2, -bh / 2, bw, bh * 0.35);
        ctx.restore();
      }
    });
  }

  drawSkidMarks(ctx) {
    if (this.skidMarks.length < 2) return;
    ctx.strokeStyle = 'rgba(7, 10, 16, 0.7)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (let i = 0; i < this.skidMarks.length; i++) {
      const sm = this.skidMarks[i];
      if (i === 0) ctx.moveTo(sm.x1, sm.y);
      else ctx.lineTo(sm.x1, sm.y);
    }
    ctx.stroke();

    ctx.beginPath();
    for (let i = 0; i < this.skidMarks.length; i++) {
      const sm = this.skidMarks[i];
      if (i === 0) ctx.moveTo(sm.x2, sm.y);
      else ctx.lineTo(sm.x2, sm.y);
    }
    ctx.stroke();
  }

  drawApexZones(ctx) {
    this.apexZones.forEach(az => {
      const distFromCar = az.distance - this.worldDistance;
      if (distFromCar > 0 && distFromCar < 120) {
        const p = 1 - (distFromCar / 120);
        const y = 160 + p * (this.carY - 160);
        const roadW = this.trackWidth * (0.35 + p * 0.65);
        const curveOffset = this.currentCurvature * Math.pow(1 - p, 1.8) * 160;
        const cx = 480 + curveOffset;
        const x = az.side === -1 ? cx - roadW / 2 + 30 : cx + roadW / 2 - 30;

        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = az.hit ? '#10b981' : '#f59e0b';
        ctx.shadowColor = az.hit ? '#10b981' : '#f59e0b';
        ctx.shadowBlur = 12;

        // Glowing Diamond Apex Marker
        ctx.beginPath();
        ctx.moveTo(0, -12);
        ctx.lineTo(12, 0);
        ctx.lineTo(0, 12);
        ctx.lineTo(-12, 0);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(az.hit ? 'CLIPPED!' : 'APEX', 0, 22);
        ctx.restore();
      }
    });
  }

  drawFinishLine(ctx, w, h) {
    const distToFinish = this.stageDistance - this.worldDistance;
    if (distToFinish > 0 && distToFinish < 140) {
      const p = 1 - (distToFinish / 140);
      const y = 160 + p * (this.carY - 160);
      const roadW = this.trackWidth * (0.35 + p * 0.65);
      const curveOffset = this.currentCurvature * Math.pow(1 - p, 1.8) * 160;
      const cx = 480 + curveOffset;

      // Checkered Finish Strip across road
      const squares = 16;
      const sqW = roadW / squares;
      const sqH = 14 * p + 6;

      for (let s = 0; s < squares; s++) {
        ctx.fillStyle = s % 2 === 0 ? '#ffffff' : '#090d16';
        ctx.fillRect(cx - roadW / 2 + s * sqW, y - sqH / 2, sqW, sqH);
      }

      // Finish Overhead Banner
      ctx.fillStyle = '#d6a85f';
      ctx.font = '900 16px "Syne", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🏁 FINISH LINE 🏁', cx, y - 24);
    }
  }

  drawSmokeParticles(ctx) {
    ctx.save();
    this.smokeParticles.forEach(p => {
      ctx.fillStyle = `rgba(226, 232, 240, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  drawSparks(ctx) {
    ctx.save();
    this.sparkParticles.forEach(sp => {
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  drawPlayerCar(ctx) {
    ctx.save();
    CharacterRenderer.drawRealisticCar(
      ctx,
      this.carX,
      this.carY,
      this.carAngle - Math.PI / 2, // Facing upwards with rotation
      '#d6a85f', // Prestige Champagne Gold
      true,
      1.35
    );

    // Dynamic Headlights Casting Light onto Forward Asphalt
    if (this.speed > 0) {
      const coneGrad = ctx.createRadialGradient(
        this.carX, this.carY - 20, 10,
        this.carX, this.carY - 140, 160
      );
      coneGrad.addColorStop(0, 'rgba(254, 240, 138, 0.45)');
      coneGrad.addColorStop(0.5, 'rgba(120, 184, 255, 0.12)');
      coneGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(this.carX - 16, this.carY - 20);
      ctx.lineTo(this.carX - 85, this.carY - 160);
      ctx.lineTo(this.carX + 85, this.carY - 160);
      ctx.lineTo(this.carX + 16, this.carY - 20);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  drawSpeedAtmosphere(ctx, w, h, theme) {
    if (this.speed > 130) {
      const intensity = (this.speed - 130) / 70;
      ctx.strokeStyle = `rgba(120, 184, 255, ${0.18 * intensity})`;
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 8; i++) {
        const lx = 240 + Math.random() * 480;
        const ly = 160 + Math.random() * 260;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx, ly + 40 + intensity * 40);
        ctx.stroke();
      }
    }
  }

  // Live Heads-Up Display with Stage Telemetry & Objective Progression
  drawHUD(ctx, w, h, theme) {
    // 1. Stage Progress Bar at Top
    const barW = 380;
    const barH = 8;
    const barX = w / 2 - barW / 2;
    const barY = 22;
    const progress = Math.min(1, this.worldDistance / Math.max(1, this.stageDistance));

    // Track Background
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 4);
    ctx.fill();

    // Progress Fill
    ctx.fillStyle = theme.neon || '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW * progress, barH, 4);
    ctx.fill();

    // Car Icon on Progress Bar
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(barX + barW * progress - 4, barY - 3, 8, 14);

    // Finish Flag Icon at end
    ctx.font = '14px sans-serif';
    ctx.fillText('🏁', barX + barW + 12, barY + 8);

    // Stage Title, World Eyebrow & Difficulty Badge
    const stageName = this.stageConfig ? this.stageConfig.name.toUpperCase() : theme.name.toUpperCase();
    const worldName = this.worldConfig ? this.worldConfig.name.toUpperCase() : 'WORLD';
    const diff = this.stageConfig ? this.stageConfig.difficulty : 'MEDIUM';

    const diffColors = {
      BEGINNER: '#34d399',
      EASY: '#38bdf8',
      MEDIUM: '#fbbf24',
      HARD: '#fb923c',
      EXPERT: '#f87171',
      MASTER: '#c084fc',
      CHAMPION: '#fde047'
    };
    const diffColor = diffColors[diff] || '#fbbf24';

    const titleStr = `STAGE ${this.currentLevel} / 30: ${stageName}`;
    const diffStr = `[${diff}]`;
    ctx.font = '800 13px "Syne", sans-serif';
    const titleW = ctx.measureText(titleStr).width;
    ctx.font = '900 11px "JetBrains Mono", monospace';
    const diffW = ctx.measureText(diffStr).width;
    const totalW = titleW + 10 + diffW;
    const startX = w / 2 - totalW / 2;

    // Frosted dark-glass top banner pill for crisp legibility
    const pillW = Math.max(520, totalW + 40);
    ctx.fillStyle = 'rgba(10, 15, 30, 0.78)';
    ctx.beginPath();
    ctx.roundRect(w / 2 - pillW / 2, 4, pillW, 54, 12);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.font = '800 13px "Syne", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(titleStr, startX, barY - 6);

    // Color-Coded Difficulty Badge cleanly spaced after title
    ctx.fillStyle = diffColor;
    ctx.font = '900 11px "JetBrains Mono", monospace';
    ctx.fillText(diffStr, startX + titleW + 10, barY - 6);
    ctx.textAlign = 'center';

    // Objective Status Banner (Top Center below bar)
    const obj = this.stageConfig ? this.stageConfig.objective : null;
    if (obj) {
      let progressTxt = '';
      const driftPts = this.totalBankedScore + Math.floor(this.currentDriftPoints);

      if (obj.type === 'technical_challenge') {
        const cleanStatus = (this.wallHits || 0) === 0 ? '✓ CLEAN' : `✗ ${this.wallHits} HITS`;
        progressTxt = `✦ APEX: ${this.perfectApexHits}/${obj.targetApex || 4}  🔥 DRIFT: ${driftPts}/${obj.targetDrift || 2500}  🛡️ ${cleanStatus}  ⏱️ ${this.stageTimer.toFixed(1)}s/${obj.targetTime || 55}s`;
      } else if (obj.type === 'finish') {
        const targetTime = obj.targetTime || 45;
        const remainMeters = Math.max(0, Math.floor(this.stageDistance - this.worldDistance));
        progressTxt = `⏱️ ${this.stageTimer.toFixed(1)}s / ${targetTime}s TARGET  •  ${remainMeters}M TO FINISH`;
      } else if (obj.type === 'drift' || obj.type === 'drift_challenge') {
        const target = obj.targetDrift || obj.target || 1500;
        progressTxt = `🔥 DRIFT: ${driftPts} / ${target} PTS`;
      } else if (obj.type === 'speed') {
        progressTxt = `⚡ SPEED: ${Math.floor(this.speed)} / ${obj.target || 140} KM/H (TOP: ${Math.floor(this.topSpeedReached)})`;
      } else if (obj.type === 'time_trial') {
        progressTxt = `⏱️ ${this.stageTimer.toFixed(1)}s / ${obj.target || obj.targetTime || 50}s`;
      } else if (obj.type === 'traffic_escape') {
        progressTxt = `🚗 ${this.trafficCollisions} CRASHES (MAX ${obj.target})`;
      } else if (obj.type === 'perfect_corner') {
        progressTxt = `✦ ${this.perfectApexHits} / ${obj.target} APEXES`;
      } else {
        progressTxt = `🎯 TARGET: ${this.targetScore} PTS`;
      }

      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(`${obj.title.toUpperCase()}  •  ${progressTxt}`, w / 2, barY + 22);
    } else {
      const remainMeters = Math.max(0, Math.floor(this.stageDistance - this.worldDistance));
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(`${remainMeters}M REMAINING`, w / 2, barY + 22);
    }

    // 2. Digital Speedometer (Bottom Left)
    const kmh = Math.floor(Math.abs(this.speed));
    ctx.textAlign = 'left';
    ctx.font = '900 32px "JetBrains Mono", monospace';
    ctx.fillStyle = kmh > 170 ? '#ef4444' : (kmh > 110 ? '#d6a85f' : '#78b8ff');
    ctx.fillText(`${kmh}`, 28, h - 38);

    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('KM/H', 96, h - 42);

    // Accurate Gear indicator (Direction of travel synchronized)
    let gear = 'N';
    if (this.speed < -1) {
      gear = 'R';
    } else if (kmh <= 1) {
      gear = 'N';
    } else if (kmh < 45) {
      gear = '1';
    } else if (kmh < 85) {
      gear = '2';
    } else if (kmh < 125) {
      gear = '3';
    } else if (kmh < 165) {
      gear = '4';
    } else if (kmh < 195) {
      gear = '5';
    } else {
      gear = '6';
    }
    ctx.fillStyle = gear === 'R' ? '#ef4444' : '#ffffff';
    ctx.font = '800 13px "Syne", sans-serif';
    ctx.fillText(`GEAR: ${gear}`, 28, h - 18);

    // 3. Live Score & Drift Score (Top Right)
    ctx.textAlign = 'right';
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('DRIFT SCORE', w - 28, 30);

    ctx.font = '900 24px "JetBrains Mono", monospace';
    ctx.fillStyle = '#d6a85f';
    ctx.fillText(`${this.score}`, w - 28, 56);

    // 4. Drift Alert & Combo Multiplier (Center Screen)
    if (this.isDrifting && this.currentDriftPoints > 0) {
      ctx.textAlign = 'center';
      ctx.font = '900 22px "Syne", sans-serif';
      ctx.fillStyle = '#d6a85f';
      ctx.shadowColor = 'rgba(214, 168, 95, 0.6)';
      ctx.shadowBlur = 12;
      ctx.fillText(`🔥 DRIFT x${this.driftMultiplier.toFixed(1)} (+${Math.floor(this.currentDriftPoints)})`, w / 2, h / 2 - 50);
      ctx.shadowBlur = 0;
    }

    // 5. Apex Banner Notification
    if (this.apexBannerText) {
      ctx.textAlign = 'center';
      ctx.font = '800 17px "Syne", sans-serif';
      ctx.fillStyle = this.apexBannerText.includes('BROKEN') || this.apexBannerText.includes('CRASH') ? '#ef4444' : '#10b981';
      ctx.fillText(this.apexBannerText, w / 2, h / 2 - 80);
    }

    // 6. Controls are displayed in the portal footer bar cleanly below the viewport
  }

  // In-Game Pause Overlay
  drawPauseOverlay(ctx, w, h) {
    ctx.fillStyle = 'rgba(7, 9, 14, 0.88)';
    ctx.fillRect(0, 0, w, h);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#d6a85f';
    ctx.font = '800 14px "JetBrains Mono", monospace';
    ctx.fillText('✦ NEON DRIFT: APEX CIRCUIT ✦', w / 2, h / 2 - 70);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 38px "Syne", sans-serif';
    ctx.fillText('PAUSED', w / 2, h / 2 - 20);

    ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('Press [ESC] to Resume  •  Press [R] to Restart Stage', w / 2, h / 2 + 25);
    ctx.fillText(`Stage ${this.currentLevel} of 30 — Current Score: ${this.score}`, w / 2, h / 2 + 55);
  }

  // Animation Frame Loop with Capped Delta-Time
  loop(currentTime) {
    if (!this.running || !this.loopRunning) {
      this.loopRunning = false;
      return;
    }

    const dt = Math.min((currentTime - this.lastTime) / 1000, 0.05); // cap at 50ms
    this.lastTime = currentTime;

    this.update(dt);
    this.draw();

    if (typeof requestAnimationFrame !== 'undefined') {
      this.animId = requestAnimationFrame((t) => this.loop(t));
    }
  }

  destroy() {
    this.running = false;
    this.loopRunning = false;
    if (this.animId) {
      if (typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(this.animId);
      this.animId = null;
    }
    this.detachListeners();
    if (this.renderer3D) {
      this.renderer3D.destroy();
      this.renderer3D = null;
    }
  }
}
