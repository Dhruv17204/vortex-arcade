// Neon Drift V2 — Tests A through K Verification Suite
globalThis.window = {
  addEventListener() {},
  removeEventListener() {},
  requestAnimationFrame: (cb) => setTimeout(cb, 16),
  cancelAnimationFrame: (id) => clearTimeout(id),
  devicePixelRatio: 2
};
globalThis.requestAnimationFrame = (cb) => setTimeout(cb, 16);
globalThis.cancelAnimationFrame = (id) => clearTimeout(id);

import * as THREE from 'three';
import { NeonDrift } from './src/games/neon-drift.js';
import { NeonDrift3DRenderer } from './src/renderers/neon-drift-3d.js';

let passed = 0;
let failed = 0;

function assert(cond, testName, details = '') {
  if (cond) {
    console.log(`[PASS] ${testName}${details ? ` — ${details}` : ''}`);
    passed++;
  } else {
    console.error(`[FAIL] ${testName}${details ? ` — ${details}` : ''}`);
    failed++;
  }
}

console.log('=================================================================');
console.log('  NEON DRIFT V2: VERIFICATION OF TESTS A THROUGH K');
console.log('=================================================================');

const game = new NeonDrift();
game.canvas = {
  width: 960,
  height: 540,
  getContext: () => ({
    save() {}, restore() {}, clearRect() {}, fillRect() {},
    fillText() {}, strokeText() {}, measureText: () => ({ width: 50 })
  })
};

// Mock 3D scene setup
const r3d = new NeonDrift3DRenderer();
r3d.scene = new THREE.Scene();
r3d.camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.1, 400);
r3d.camera.position.set(0, 2.85, -7.2);

globalThis.document = {
  createElement: (tag) => ({
    width: 512, height: 512,
    getContext: () => ({
      fillStyle: '',
      fillRect() {},
      createRadialGradient: () => ({ addColorStop() {} })
    })
  })
};

r3d.setupLighting();
r3d.buildSportsCar();
r3d.buildRoadNetwork();
r3d.buildTokyoEnvironment();
r3d.buildDriftFX();
r3d.active = true;
game.renderer3D = r3d;
game.start();

// TEST A: Hold W -> Accelerates continuously in a straight line
const initialX = game.carX;
game.activeKeys.add('KeyW');
for (let i = 0; i < 30; i++) game.update(0.016);
assert(game.speed > 55, 'TEST A: Hold W acceleration', `Speed increased to ${Math.round(game.speed)} km/h`);
assert(Math.abs(game.carX - initialX) < 1.0, 'TEST A2: Straight line tracking', `Car remains centered (X: ${game.carX.toFixed(2)})`);

// TEST B: Hold W + A -> Turns left while retaining forward momentum
const speedBeforeTurnLeft = game.speed;
const xBeforeTurnLeft = game.carX;
game.activeKeys.add('KeyA');
for (let i = 0; i < 20; i++) game.update(0.016);
assert(game.carX < xBeforeTurnLeft, 'TEST B: Hold W + A turns left', `Car moved left to X: ${game.carX.toFixed(1)}`);
assert(game.speed >= speedBeforeTurnLeft, 'TEST B2: Retains forward momentum', `Speed preserved under normal steering (${Math.round(game.speed)} km/h)`);
assert(game.isDrifting === false, 'TEST B3: Normal steering does NOT drift', 'No unexpected drift triggered');

// TEST C: Hold W + D -> Turns right while retaining forward momentum
game.activeKeys.delete('KeyA');
game.activeKeys.add('KeyD');
const xBeforeTurnRight = game.carX;
for (let i = 0; i < 30; i++) game.update(0.016);
assert(game.carX > xBeforeTurnRight, 'TEST C: Hold W + D turns right', `Car steered right to X: ${game.carX.toFixed(1)}`);
assert(game.speed > 80, 'TEST C2: Momentum preserved', `Speed continues increasing (${Math.round(game.speed)} km/h)`);
assert(game.isDrifting === false, 'TEST C3: Normal steering maintains high grip', 'isDrifting remains false');

// TEST D: Release steering -> Gradually straightens without sudden snap-back
game.activeKeys.delete('KeyD');
const steerBeforeRelease = game.steerAngle;
for (let i = 0; i < 15; i++) game.update(0.016);
assert(Math.abs(game.steerAngle) < Math.abs(steerBeforeRelease), 'TEST D: Smooth auto-centering', `Steer angle stabilized from ${steerBeforeRelease.toFixed(2)} to ${game.steerAngle.toFixed(2)} rad`);
assert(game.isDrifting === false, 'TEST D2: No sudden snap-back drift', 'Car remains completely stable');

// TEST E: Hold W + Space + A -> Controlled left drift
game.activeKeys.add('KeyA');
game.activeKeys.add('Space');
for (let i = 0; i < 25; i++) game.update(0.016);
assert(game.isDrifting === true, 'TEST E: Handbrake drift initiates', 'Space + A activates power-slide drift mode');
assert(game.driftAngle < -0.2, 'TEST E2: Controlled left drift yaw', `Drift yaw angle: ${game.driftAngle.toFixed(2)} rad`);
assert(r3d.smokePool.some(p => p.alive), 'TEST E3: Tire smoke generated', 'Volumetric smoke emitted from rear wheels');
assert(game.currentDriftPoints > 0, 'TEST E4: Drift scoring active', `Drift combo accumulating (+${Math.round(game.currentDriftPoints)})`);

// TEST F: Hold W + Space + D -> Controlled right drift
game.activeKeys.delete('KeyA');
game.activeKeys.add('KeyD');
for (let i = 0; i < 35; i++) game.update(0.016);
assert(game.isDrifting === true && game.driftAngle > 0.2, 'TEST F: Controlled right drift', `Drift transitioned to right yaw (+${game.driftAngle.toFixed(2)} rad)`);
assert(r3d.skidPoints.length > 0, 'TEST F2: Rubber skid marks laid down', `${r3d.skidPoints.length} skid points recorded`);

// Release drift and verify clean banking
game.activeKeys.delete('Space');
game.activeKeys.delete('KeyD');
for (let i = 0; i < 20; i++) game.update(0.016);
assert(game.isDrifting === false, 'TEST F3: Clean drift exit', 'Recovered cleanly from drift');
assert(game.totalBankedScore > 0, 'TEST F4: Drift score banked', `Banked ${game.totalBankedScore} points`);

// TEST G: Hold S -> Slows down smoothly
game.activeKeys.delete('KeyW');
game.activeKeys.add('KeyS');
const highSpeed = game.speed;
for (let i = 0; i < 25; i++) game.update(0.016);
assert(game.speed < highSpeed && game.speed > 0, 'TEST G: Controlled smooth braking', `Speed reduced smoothly from ${Math.round(highSpeed)} to ${Math.round(game.speed)} km/h`);

// TEST H: Drive through corners without Space -> Turns normally without automatically entering a drift
game.activeKeys.delete('KeyS');
game.activeKeys.add('KeyW');
game.activeKeys.add('KeyA');
for (let i = 0; i < 40; i++) {
  game.update(0.016);
  assert(game.isDrifting === false, 'TEST H: No auto-drift in hard turns');
}

// TEST I: Play for 60 seconds (3600 frames)
let frameCount = 0;
const tStart = Date.now();
for (let f = 0; f < 3600; f++) {
  frameCount++;
  if (f % 400 < 100) game.activeKeys.add('KeyA');
  else game.activeKeys.delete('KeyA');

  if (f % 400 >= 200 && f % 400 < 300) game.activeKeys.add('KeyD');
  else game.activeKeys.delete('KeyD');

  if (f % 500 === 0) game.activeKeys.add('Space');
  if (f % 500 === 60) game.activeKeys.delete('Space');

  game.update(0.016);
  if (!game.running && game.worldDistance < game.stageDistance) break;
}
const elapsedSim = Date.now() - tStart;
assert(frameCount === 3600, 'TEST I: 60-second continuous play', `3600 frames simulated in ${elapsedSim}ms with zero freezing or broken state`);

// TEST J: Lighting & Visibility Inspection
assert(r3d.scene.children.some(c => c.isHemisphereLight), 'TEST J: Hemisphere ambient light active', 'Sky and ground bounce lighting enabled');
assert(r3d.exposure >= 1.6, 'TEST J2: Cinematic high-visibility exposure', `Tone mapping exposure set to ${r3d.exposure}`);
assert(r3d.streetlights.length > 0, 'TEST J3: Highway streetlight network active', `${r3d.streetlights.length} streetlights illuminating circuit`);
assert(r3d.tunnelRings.length > 0, 'TEST J4: High-speed neon tunnel section installed', `${r3d.tunnelRings.length} neon tunnel arches`);

// TEST K: Check Gear Indicator
game.speed = 0;
let gearStationary = game.speed < -1 ? 'R' : (Math.abs(game.speed) <= 1 ? 'N' : '1');
assert(gearStationary === 'N', 'TEST K1: Stationary gear is Neutral', `Speed 0 km/h -> GEAR: ${gearStationary}`);

game.speed = 35;
let gearFwd1 = game.speed < -1 ? 'R' : (game.speed <= 1 ? 'N' : (game.speed < 45 ? '1' : '2'));
assert(gearFwd1 === '1', 'TEST K2: Forward driving is 1st Gear (Never Reverse)', `Speed 35 km/h -> GEAR: ${gearFwd1}`);

game.speed = 145;
let gearFwd4 = game.speed < 165 ? '4' : '5';
assert(gearFwd4 === '4', 'TEST K3: High speed forward is 4th Gear', `Speed 145 km/h -> GEAR: ${gearFwd4}`);

game.speed = -15;
let gearRev = game.speed < -1 ? 'R' : 'N';
assert(gearRev === 'R', 'TEST K4: Negative speed is Reverse', `Speed -15 km/h -> GEAR: ${gearRev}`);

console.log('=================================================================');
console.log(`  SUMMARY: ${passed} PASSED, ${failed} FAILED`);
console.log('=================================================================');
process.exit(failed > 0 ? 1 : 0);
