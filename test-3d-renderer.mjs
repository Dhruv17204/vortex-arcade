// Neon Drift 3D Subsystem Test Suite
import * as THREE from 'three';
import { NeonDrift3DRenderer } from './src/renderers/neon-drift-3d.js';

let passed = 0;
let failed = 0;

function assert(cond, msg) {
  if (cond) {
    console.log(`  ✓ PASS: ${msg}`);
    passed++;
  } else {
    console.error(`  ✗ FAIL: ${msg}`);
    failed++;
  }
}

console.log('--- RUNNING NEON DRIFT 3D RENDERER TESTS ---');

const renderer3d = new NeonDrift3DRenderer();
assert(renderer3d !== null, 'NeonDrift3DRenderer instantiated');

// Mock scene setup to test 3D scene construction without WebGL hardware
renderer3d.scene = new THREE.Scene();
renderer3d.camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.1, 400);
renderer3d.camera.position.set(0, 3.2, -7.5);

// TEST 1: Lighting Setup
renderer3d.setupLighting();
assert(renderer3d.scene.children.some(c => c.isAmbientLight), 'Ambient light added to 3D scene');
assert(renderer3d.scene.children.some(c => c.isDirectionalLight), 'Directional key lighting added to 3D scene');

// TEST 2: 3D Sports Car Model Construction
renderer3d.buildSportsCar();
assert(renderer3d.car !== null, 'Player 3D Sports Car built');
assert(renderer3d.car.children.length >= 10, `Car contains complete sub-component hierarchy (${renderer3d.car.children.length} meshes/lights)`);
assert(renderer3d.carWheels.length === 4, `All 4 performance wheels configured (Count: ${renderer3d.carWheels.length})`);
assert(renderer3d.headlights.length === 2, `Dual forward projector spotlights configured (Count: ${renderer3d.headlights.length})`);
assert(renderer3d.brakeLights.length > 0, `Rear brake light system configured (Count: ${renderer3d.brakeLights.length})`);
assert(renderer3d.underglowLight !== null, 'Underglow neon tube installed on chassis');

// TEST 3: 3D Road Network & Curbs
// Mock canvas for road texture
globalThis.document = {
  createElement: (tag) => {
    if (tag === 'canvas') {
      return {
        width: 512,
        height: 512,
        getContext: () => ({
          fillStyle: '',
          fillRect() {},
          createRadialGradient: () => ({ addColorStop() {} })
        })
      };
    }
    return {};
  }
};

renderer3d.buildRoadNetwork();
assert(renderer3d.roadMesh !== null, '3D road ribbon mesh created');
assert(renderer3d.curbLeftMesh !== null && renderer3d.curbRightMesh !== null, 'Raised 3D red/white curbs created');
assert(renderer3d.barrierLeftMesh !== null && renderer3d.barrierRightMesh !== null, 'Armco metallic safety barriers created');
assert(renderer3d.gantryMesh !== null, 'Finish line gantry arch created');

// TEST 4: Tokyo Midnight Apex Environment
renderer3d.buildTokyoEnvironment();
assert(renderer3d.buildings.length > 0, `Tokyo skyline towers generated (${renderer3d.buildings.length} buildings)`);
assert(renderer3d.overheadGantries.length > 0, `Overhead highway direction gantries installed (${renderer3d.overheadGantries.length} gantries)`);

// TEST 5: Drift FX (Smoke & Skid Marks)
renderer3d.buildDriftFX();
assert(renderer3d.smokePoints !== null, 'Volumetric tire smoke particle system initialized');
assert(renderer3d.smokePool.length > 0, `Smoke particle pool allocated (${renderer3d.smokePool.length} particles)`);
assert(renderer3d.skidMesh !== null, 'Persistent rubber skid mark ribbon initialized');

// TEST 6: Mock Game State Synchronization
renderer3d.active = true;
const mockGameState = {
  carX: 430, // Steering left
  speed: 140, // High speed
  steerAngle: -0.35,
  carAngle: -0.15,
  isDrifting: true,
  driftAngle: 0.55,
  worldDistance: 350,
  stageDistance: 1400,
  screenShake: 5,
  activeKeys: new Set(['KeyW', 'KeyA', 'Space']),
  touchControls: {},
  getCurvatureAt: (dist) => 0.65
};

renderer3d.update(mockGameState, 0.016);

// Verify Car Response (+X projects to screen left when camera looks down +Z)
assert(renderer3d.car.position.x > 0, `Car translates cleanly to screen-left lane (X: ${renderer3d.car.position.x.toFixed(2)})`);
assert(renderer3d.car.rotation.y !== 0, `Car body rotates with drift yaw angle (Yaw: ${renderer3d.car.rotation.y.toFixed(2)} rad)`);
assert(renderer3d.wheelRotation > 0, `Wheels spin dynamically with forward velocity (Rotation: ${renderer3d.wheelRotation.toFixed(2)} rad)`);

// Front wheels steer with input
const frontWheel = renderer3d.carWheels.find(w => w.isFront);
assert(frontWheel.group.rotation.y !== 0, `Front wheels turn with steering input (Steer: ${frontWheel.group.rotation.y.toFixed(2)} rad)`);

// Verify Drift Smoke & Skid Marks
const aliveSmoke = renderer3d.smokePool.filter(p => p.alive);
assert(aliveSmoke.length > 0, `Tire smoke particles emitted during drift (${aliveSmoke.length} active particles)`);
assert(renderer3d.skidPoints.length > 0, `Skid marks recorded on road surface (${renderer3d.skidPoints.length} points)`);

// Verify Dynamic Chase Camera
assert(renderer3d.camera.position.z < -6.0, `Camera maintains chase distance behind vehicle (CamZ: ${renderer3d.camera.position.z.toFixed(2)})`);
assert(renderer3d.camera.fov > 56, `Camera FOV dynamically stretches at high speed (FOV: ${renderer3d.camera.fov.toFixed(1)}°)`);

// TEST 7: Quality Profiles
renderer3d.setQuality('LOW');
assert(renderer3d.quality === 'LOW', 'Switched to LOW quality');
renderer3d.setQuality('ULTRA');
assert(renderer3d.quality === 'ULTRA', 'Switched to ULTRA quality');

// TEST 8: Clean Teardown
renderer3d.destroy();
assert(renderer3d.active === false, 'Renderer deactivated');
assert(renderer3d.scene === null, 'Scene disposed without memory leaks');

console.log(`\nTEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
process.exit(failed > 0 ? 1 : 0);
