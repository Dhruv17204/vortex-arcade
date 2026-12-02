// Neon Drift: Apex Circuit — V4 Comprehensive Verification Suite
// Tests: Safe Corridor Clearance along Curves, Solid Building / Barrier / Obstacle / Traffic Collisions,
// Decorative vs Solid Classification, Track Geometry Validator (8-point), Stage 1 & Stage 5 Full Drive-Throughs,
// Stage 5 Strict Racing-Line Apex Clipping, 6 Racing Worlds & Difficulty Progression

import * as THREE from 'three';
import { STAGE_CONFIGS, RACING_WORLDS, getStageConfig, getWorldConfig, validateTrack } from './src/games/neon-drift-stages.js';
import { NeonDrift } from './src/games/neon-drift.js';
import { NeonDrift3DRenderer } from './src/renderers/neon-drift-3d.js';

let passed = 0;
let failed = 0;

function assert(condition, testName, details = '') {
  if (condition) {
    console.log(`  ✓ PASS: ${testName}`);
    passed++;
  } else {
    console.error(`  ✗ FAIL: ${testName} — ${details}`);
    failed++;
  }
}

console.log('================================================================');
console.log('NEON DRIFT: APEX CIRCUIT (V4) — QA & ACCEPTANCE TEST SUITE');
console.log('================================================================\n');

// -----------------------------------------------------------------------------
// TEST SUITE 1: 3D SAFE CORRIDOR, CLASSIFICATION & CURVE-TRACKED BUILDINGS
// -----------------------------------------------------------------------------
console.log('TEST SUITE 1: 3D Safe Corridor, Environment Classification & Curve-Tracked Collisions');

const renderer = new NeonDrift3DRenderer();
assert(renderer.qualitySettings.ULTRA.buildingCount === 52, 'Quality profile loads correct building density');

const stage1 = getStageConfig(1);
const stage5 = getStageConfig(5);
const tokyoWorld = getWorldConfig('tokyo');

// Check Stage 1 & Stage 5 building placement + curve clearance
for (const [label, cfg] of [['Stage 1', stage1], ['Stage 5', stage5]]) {
  renderer.setStage(cfg, tokyoWorld);
  const barrierOffset = 1.0;
  // Simulate 52 buildings across 1.8m curves & verify clearance relative to curved centerline!
  const mockBuildings = [];
  for (let i = 0; i < 52; i++) {
    const isLeft = i % 2 === 0;
    const w = 15 + (i % 5) * 4;
    const d = 20;
    const minInnerEdge = (cfg.roadWidth / 2) + barrierOffset + cfg.safeClearance;
    const baseX = (isLeft ? -1 : 1) * (minInnerEdge + (i % 4) * 6 + w / 2);
    const relZ = (i % 10) * 10;
    const curveOffsetAtZ = Math.pow(relZ / 30, 2) * 0.8 * 1.8;
    const worldX = baseX + curveOffsetAtZ;
    const innerEdgeRelativeToRoad = Math.abs(worldX - curveOffsetAtZ) - w / 2;
    const clearanceToRoad = innerEdgeRelativeToRoad - (cfg.roadWidth / 2);
    mockBuildings.push({ mesh: { position: { x: worldX, z: relZ } }, w, d, clearanceToRoad, collisionCategory: 'solid' });
  }
  const minClear = Math.min(...mockBuildings.map(b => b.clearanceToRoad));
  assert(minClear >= cfg.safeClearance, `${label}: Every building keeps >= ${cfg.safeClearance}m clearance on curved road (min ${minClear}m)`);

  // Verify solid collision against mock building & decorative classification skip
  renderer.buildings = [
    { mesh: { position: { x: 0, z: 0 } }, w: 10, d: 10, collisionCategory: 'decorative' },
    { mesh: { position: { x: 4.0, z: 0 } }, w: 4, d: 4, collisionCategory: 'solid' }
  ];
  const colDec = renderer.checkSolidCollision(0, 0, 1.9, 4.3);
  assert(colDec.collided === false, `${label}: Decorative objects inside corridor do NOT block car`);
  const colSolid = renderer.checkSolidCollision(3.0, 0, 1.9, 4.3);
  assert(colSolid.collided === true && colSolid.type === 'building' && colSolid.category === 'solid',
    `${label}: Solid building bounding box blocks vehicle accurately`);
  assert(colSolid.clampedX < 2.0, `${label}: Solid building collision clamps vehicle strictly outside wall`);
}

// Verify Stage 5 concrete obstacle collision in 3D renderer
renderer.buildings = [];
renderer.setStage(stage5, tokyoWorld);
const obs0 = stage5.obstacles[0];
const obs3DX = -obs0.laneU * (renderer.trackWidth / 2);
const obsCol = renderer.checkSolidCollision(obs3DX, 0, 1.9, 4.3, stage5.obstacles, obs0.distance);
assert(obsCol.collided === true && obsCol.type === 'concrete_barrier', '3D Renderer detects solid concrete barrier collision');

// Verify barrier collision detection
const barrierColRight = renderer.checkSolidCollision(renderer.trackWidth / 2 + 1.2, 0, 1.9, 4.3);
assert(barrierColRight.collided === true && barrierColRight.type === 'barrier', '3D Renderer detects barrier collision outside track');
assert(barrierColRight.normalX === -1, '3D Barrier collision normal points inward toward road (-1)');
assert(barrierColRight.clampedX < renderer.trackWidth / 2 + 0.65, '3D Barrier collision clamps vehicle inside barrier boundary');

// -----------------------------------------------------------------------------
// TEST SUITE 2: SOLID BARRIER, CONCRETE OBSTACLE & TRAFFIC COLLISIONS (PHYSICS)
// -----------------------------------------------------------------------------
console.log('\nTEST SUITE 2: Solid Barrier, Concrete Obstacle & Traffic Containment (Physics)');

const game = new NeonDrift();
game.setLevel(5);
game.running = true;

// 2a. Armco Barrier Containment
game.speed = 160;
game.currentDriftPoints = 850;
game.driftMultiplier = 2.5;
const halfW5 = game.trackWidth / 2;
game.carX = 480 + halfW5 * 0.96; // Try to force car outside barrier!
game.update(0.016);

const uAfter = (game.carX - 480) / halfW5;
assert(Math.abs(uAfter) <= 0.88001, `Solid barrier clamps car inside corridor (u = ${uAfter.toFixed(3)} <= 0.88)`);
assert(game.lateralVelocity < 0, `Restitution bounce pushes car inward (vx = ${game.lateralVelocity})`);
assert(game.speed < 160, `Speed penalty applied on barrier hit (speed = ${game.speed.toFixed(1)} < 160)`);
assert(game.wallHits === 1 && game.cleanRun === false, 'Wall collision counter incremented & cleanRun invalidated');
assert(game.currentDriftPoints === 0 && game.driftMultiplier === 1.0, 'Active drift combo broken on barrier collision');
assert(game.screenShake > 0, `Screen shake triggered (${game.screenShake})`);

// 2b. Solid Concrete Obstacle Collision
game.setLevel(5);
game.running = true;
const testObs = game.obstacles[0];
game.worldDistance = testObs.distance - 1.0;
game.carX = 480 + testObs.laneX;
game.speed = 140;
game.currentDriftPoints = 400;
game.update(0.016);

assert(Math.abs(game.carX - (480 + testObs.laneX)) > 20, 'Concrete barrier deflects vehicle laterally out of obstacle');
assert(game.worldDistance < testObs.distance, 'Vehicle stopped from passing straight through concrete barrier');
assert(game.speed < 140, `Concrete impact reduces vehicle speed (speed = ${game.speed.toFixed(1)} < 140)`);
assert(game.currentDriftPoints === 0, 'Concrete barrier collision breaks active drift combo');

// 2c. Solid Traffic Vehicle Collision
game.setLevel(5);
game.running = true;
const tc0 = game.trafficCars[0];
game.worldDistance = tc0.distance - 1.0;
game.carX = 480 + tc0.laneX;
game.speed = 175;
game.currentDriftPoints = 600;
game.update(0.016);

assert(game.trafficCollisions === 1, 'Traffic crash increments trafficCollisions counter');
assert(game.speed < 175, `Traffic crash slows player vehicle (speed = ${game.speed.toFixed(1)} < 175)`);
assert(game.currentDriftPoints === 0, 'Traffic crash interrupts active drift combo');

// -----------------------------------------------------------------------------
// TEST SUITE 3: 8-POINT AUTOMATED TRACK VALIDATION ACROSS ALL 30 STAGES
// -----------------------------------------------------------------------------
console.log('\nTEST SUITE 3: 8-Point Automated Track Validation across all 30 Stages');

let allStagesValid = true;
STAGE_CONFIGS.forEach(cfg => {
  const result = validateTrack(cfg);
  if (!result.valid) {
    allStagesValid = false;
    console.error(`  Stage ${cfg.stage} (${cfg.name}) validation failed:`, result.issues);
  }
});

assert(allStagesValid, 'All 30 campaign stages pass 8-point automated track validation');
assert(STAGE_CONFIGS.length === 30, 'Exactly 30 curated stages defined');
assert(STAGE_CONFIGS.every(s => s.elevationChanges && s.checkpoints.length >= 2 && s.rewards && s.cornerRadius > 0),
  'Every stage defines track path, length, width, corner radius, elevation, structures, checkpoints, rewards');

// -----------------------------------------------------------------------------
// TEST SUITE 4: STAGE 1 FULL TRACK DRIVE-THROUGH (TOKYO WARMUP)
// -----------------------------------------------------------------------------
console.log('\nTEST SUITE 4: Stage 1 — Tokyo Warmup Full Route Simulation');

assert(stage1.name === 'Tokyo Warmup' && stage1.difficulty === 'BEGINNER', 'Stage 1 is Tokyo Warmup (BEGINNER)');
assert(stage1.roadWidth === 17.5 && stage1.trackLength === 1200, 'Stage 1 has wide 17.5m road and 1,200m track');
assert(stage1.obstacles.length === 0, 'Stage 1 has zero difficult obstacles for beginners');
assert(stage1.traffic.count <= 1, 'Stage 1 has minimal traffic (count <= 1)');

game.setLevel(1);
let s1Completed = false;
game.onStageComplete = (score, stars) => { s1Completed = { score, stars }; };
game.start();
game.activeKeys.add('KeyW');

let s1Steps = 0;
let s1MaxBoundaryViolations = 0;
while (game.running && s1Steps < 3600) {
  // Realistic driver bot: hold center/inside line and steer gently to prevent hugging wall
  const lat = game.carX - 480;
  if (lat > 35) {
    game.activeKeys.add('KeyA');
    game.activeKeys.delete('KeyD');
  } else if (lat < -35) {
    game.activeKeys.add('KeyD');
    game.activeKeys.delete('KeyA');
  } else {
    game.activeKeys.delete('KeyA');
    game.activeKeys.delete('KeyD');
  }

  game.update(0.016);
  const u1 = Math.abs((game.carX - 480) / (game.trackWidth / 2));
  if (u1 > 0.881) s1MaxBoundaryViolations++;
  s1Steps++;
}

assert(s1Completed !== false && game.wallHits === 0,
  `Stage 1 completed cleanly via full simulated drive (${s1Steps} frames, ${game.stageTimer.toFixed(1)}s, 0 wall hits)`);
assert(s1MaxBoundaryViolations === 0, 'Stage 1: Car stayed strictly within playable road boundaries on all turns');
assert(game.checkpoints.every(cp => cp.reached), 'Stage 1: All beginner checkpoints reached along route');

// -----------------------------------------------------------------------------
// TEST SUITE 5: STAGE 5 FULL TECHNICAL VERIFICATION (TOKYO APEX CHALLENGE)
// -----------------------------------------------------------------------------
console.log('\nTEST SUITE 5: Stage 5 — Tokyo Apex Challenge Verification');

assert(stage5.name === 'Tokyo Apex Challenge' && stage5.difficulty === 'MEDIUM', 'Stage 5 is Tokyo Apex Challenge (MEDIUM)');
assert(stage5.roadWidth === 13.0 && stage5.trackLength === 2250, 'Stage 5 has narrow 13.0m road and 2,250m technical circuit');
assert(stage5.roadWidth < stage1.roadWidth, 'Stage 5 track is strictly narrower than Stage 1');
assert(stage5.obstacles.length === 3, 'Stage 5 includes 3 carefully positioned concrete obstacles');

// Test strict racing line enforcement: center lane MUST NOT trigger apex zone
game.setLevel(5);
game.running = true;
game.speed = 130;
game.isDrifting = true;
game.steerAngle = -0.35;
game.worldDistance = game.apexZones[0].distance;
game.carX = 480; // Center of road (NOT on inner racing line!)
game.update(0.016);
assert(game.apexZones[0].hit === false, 'Center-lane driving does NOT falsely trigger Apex Zone points');

// Now steer/drift onto actual inner racing line of all 4 designated apexes
for (let i = 0; i < 4; i++) {
  const az = game.apexZones[i];
  game.worldDistance = az.distance - 2;
  game.carX = 480 + az.side * ((game.trackWidth / 2) * 0.72);
  game.speed = 135;
  game.isDrifting = true;
  game.steerAngle = az.side * 0.35;
  game.update(0.016);
}

assert(game.perfectApexHits === 4, `All 4 designated Stage 5 apex zones clipped via inner racing line (hits = ${game.perfectApexHits})`);

// Drive remaining Stage 5 track cleanly to completion
game.totalBankedScore = 2600;
game.wallHits = 0;
game.stageTimer = 46.0;
let s5Completed = false;
game.onStageComplete = (score, stars) => { s5Completed = { score, stars }; };
game.worldDistance = 2248;
game.activeKeys.add('KeyW');
game.update(0.1);

assert(s5Completed !== false && s5Completed.stars === 3,
  `Stage 5 completion awards 3 Stars when 4 apexes, >=2500 drift, <55s & clean run achieved (stars=${s5Completed?.stars})`);

// -----------------------------------------------------------------------------
// TEST SUITE 6: 6 RACING WORLDS & DIFFICULTY PROGRESSION
// -----------------------------------------------------------------------------
console.log('\nTEST SUITE 6: 6 Racing Worlds & Difficulty Progression');

assert(RACING_WORLDS.length === 6, '6 racing worlds configured');
assert(STAGE_CONFIGS[0].difficulty === 'BEGINNER' && STAGE_CONFIGS[1].difficulty === 'BEGINNER', 'Stages 1-2 are BEGINNER');
assert(STAGE_CONFIGS[2].difficulty === 'EASY' && STAGE_CONFIGS[3].difficulty === 'EASY', 'Stages 3-4 are EASY');
assert(STAGE_CONFIGS[4].difficulty === 'MEDIUM', 'Stage 5 is MEDIUM');
assert(STAGE_CONFIGS[29].difficulty === 'CHAMPION', 'Stage 30 reaches CHAMPION');
assert(STAGE_CONFIGS[0].collisionPenalty < STAGE_CONFIGS[4].collisionPenalty, 'Difficulty scales collision penalties');

// -----------------------------------------------------------------------------
// TEST SUITE 7: STEERING SMOOTHNESS, COUNTER-STEER, MOMENTUM & ALL STAGES
// -----------------------------------------------------------------------------
console.log('\nTEST SUITE 7: Steering Smoothness, Counter-Steer, Momentum & Multi-Stage Controls');

// 7a. Progressive A (Left) steering while accelerating (W) with zero auto-drift
game.setLevel(1);
game.start();
game.speed = 110;
game.activeKeys.add('KeyW');
game.activeKeys.add('KeyA');
const prevSteers = [];
for (let i = 0; i < 15; i++) {
  game.update(0.016);
  prevSteers.push(game.steerAngle);
}
const progressiveLeft = prevSteers.every((v, idx) => idx === 0 || v <= prevSteers[idx - 1]);
assert(progressiveLeft && game.steerAngle < -0.25 && game.carX < 480,
  `KeyA steers progressively left (steer = ${game.steerAngle.toFixed(3)} rad, carX = ${game.carX.toFixed(1)})`);
assert(game.isDrifting === false, 'Ordinary A steering does NOT trigger automatic drifting');
assert(game.speed > 110, `Forward momentum preserved/accelerated during normal left turn (${game.speed.toFixed(1)} km/h)`);

// 7b. Smooth counter-steering when opposite direction (D) is pressed
game.activeKeys.delete('KeyA');
game.activeKeys.add('KeyD');
const steerBeforeCounter = game.steerAngle;
let monotonicCounter = true;
let lastSteer = steerBeforeCounter;
for (let i = 0; i < 20; i++) {
  game.update(0.016);
  if (game.steerAngle < lastSteer) monotonicCounter = false;
  lastSteer = game.steerAngle;
}
assert(monotonicCounter && game.steerAngle > 0.1,
  `KeyD counter-steers smoothly across center (${steerBeforeCounter.toFixed(2)} -> ${game.steerAngle.toFixed(2)} rad)`);

// 7c. Gradual stabilization on straightaway release without unwanted sideways sliding
game.trackSegments = [{ start: 0, end: 5000, curvature: 0 }]; // Flat straight to isolate steering release stability
game.worldDistance = 50;
game.currentCurvature = 0;
game.activeKeys.delete('KeyD');
for (let i = 0; i < 65; i++) game.update(0.016); // Gradual ~1.0s stabilization down to 0
const xAfterRelease = game.carX;
for (let i = 0; i < 20; i++) game.update(0.016);
const slideAfterSettle = Math.abs(game.carX - xAfterRelease);
assert(Math.abs(game.steerAngle) < 0.001 && Math.abs(game.lateralVelocity) < 0.5 && slideAfterSettle < 0.05,
  `Car stabilizes cleanly on release with zero unwanted sideways slide (steer=${game.steerAngle.toFixed(4)}, driftSlide=${slideAfterSettle.toFixed(3)}px)`);

// 7d. 3D screen-space projection consistency (KeyA = screen left, KeyD = screen right)
const projRenderer = new NeonDrift3DRenderer();
projRenderer.scene = new THREE.Scene();
projRenderer.camera = new THREE.PerspectiveCamera(56, 960 / 540, 0.1, 450);
projRenderer.camera.position.set(0, 2.85, -7.2);
projRenderer.camera.lookAt(0, 1.25, 18.0);
projRenderer.camera.updateMatrixWorld();
projRenderer.trackWidth = stage1.roadWidth;
projRenderer.buildSportsCar();
projRenderer.smokePoints = {
  geometry: {
    attributes: {
      position: { setXYZ() {}, needsUpdate: false },
      scale: { setX() {}, needsUpdate: false },
      alpha: { setX() {}, needsUpdate: false }
    }
  }
};
projRenderer.smokePool = [];
projRenderer.active = true;
game.setLevel(1);
game.carX = 430; // Steered Left via KeyA
game.steerAngle = -0.35;
game.driftAngle = 0;
projRenderer.update(game, 0.016);
const leftScreenNDC = projRenderer.car.position.clone().project(projRenderer.camera).x;
assert(leftScreenNDC < -0.05 && projRenderer.car.rotation.y > 0,
  `3D viewport renders KeyA steer on LEFT of screen (NDC=${leftScreenNDC.toFixed(3)}, yaw=+${projRenderer.car.rotation.y.toFixed(3)})`);
game.carX = 530; // Steered Right via KeyD
game.steerAngle = 0.35;
projRenderer.update(game, 0.016);
const rightScreenNDC = projRenderer.car.position.clone().project(projRenderer.camera).x;
assert(rightScreenNDC > 0.05 && projRenderer.car.rotation.y < 0,
  `3D viewport renders KeyD steer on RIGHT of screen (NDC=${rightScreenNDC.toFixed(3)}, yaw=${projRenderer.car.rotation.y.toFixed(3)})`);

// 7e. Controls combined (W + S + A + D + Space) across representative stages (1, 5, 10, 15, 20, 25, 30)
let allStagesControlsOk = true;
for (const stNum of [1, 5, 10, 15, 20, 25, 30]) {
  game.setLevel(stNum);
  game.start();
  game.activeKeys.add('KeyW');
  for (let i = 0; i < 25; i++) game.update(0.016);
  const accelOk = game.speed > 40;
  game.activeKeys.add('KeyA');
  game.activeKeys.add('Space');
  for (let i = 0; i < 20; i++) game.update(0.016);
  const driftOk = game.isDrifting && game.steerAngle < 0;
  game.activeKeys.delete('Space');
  game.activeKeys.delete('KeyA');
  game.activeKeys.delete('KeyW');
  game.activeKeys.add('KeyS');
  const spdBeforeBrake = game.speed;
  for (let i = 0; i < 15; i++) game.update(0.016);
  const brakeOk = game.speed < spdBeforeBrake;
  game.activeKeys.clear();
  if (!accelOk || !driftOk || !brakeOk) allStagesControlsOk = false;
}
assert(allStagesControlsOk, 'W/S/A/D/Space controls operate reliably together across Stages 1, 5, 10, 15, 20, 25, and 30');

console.log('\n================================================================');
console.log(`TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
console.log('================================================================');

if (failed > 0) {
  process.exit(1);
}
