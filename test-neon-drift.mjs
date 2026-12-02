// Test harness for NeonDrift AAA physics and state transitions
globalThis.window = {
  addEventListener: () => {},
  removeEventListener: () => {},
  requestAnimationFrame: (cb) => setTimeout(cb, 16),
  cancelAnimationFrame: (id) => clearTimeout(id),
  focus: () => {}
};
globalThis.requestAnimationFrame = (cb) => setTimeout(cb, 16);
globalThis.cancelAnimationFrame = (id) => clearTimeout(id);

import { NeonDrift } from './src/games/neon-drift.js';

class MockContext {
  save() {}
  restore() {}
  beginPath() {}
  closePath() {}
  moveTo() {}
  lineTo() {}
  arc() {}
  fill() {}
  stroke() {}
  fillRect() {}
  strokeRect() {}
  roundRect() {}
  clearRect() {}
  fillText() {}
  strokeText() {}
  measureText() { return { width: 50 }; }
  createLinearGradient() { return { addColorStop() {} }; }
  createRadialGradient() { return { addColorStop() {} }; }
  setLineDash() {}
  translate() {}
  rotate() {}
  scale() {}
}

const mockCanvas = {
  width: 960,
  height: 540,
  getContext: () => new MockContext(),
  focus: () => {}
};

const mockSound = {
  click: () => {},
  score: () => {},
  laser: () => {},
  launch: () => {},
  hit: () => {},
  bounce: () => {},
  gameOver: () => {}
};

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✓ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ✗ FAIL: ${message}`);
    failed++;
  }
}

console.log('--- RUNNING NEON DRIFT AAA ENGINE TESTS ---');

// TEST 1: Initialization & Controls
const game = new NeonDrift();
let scoreReported = 0;
let gameOverReported = false;
let stageCompleteReported = null;

game.init(
  mockCanvas,
  mockSound,
  (s) => { scoreReported = s; },
  (fs) => { gameOverReported = true; },
  (s, stars, lvl) => { stageCompleteReported = { score: s, stars, lvl }; }
);

assert(game.canvas === mockCanvas, 'Canvas assigned');
assert(game.trackSegments.length > 0, `Track segments generated (${game.trackSegments.length} segments)`);
assert(game.apexZones.length > 0, `Apex clipping zones generated (${game.apexZones.length} zones)`);
assert(typeof game.getControls() === 'string' && game.getControls().includes('W / UP'), 'Controls description returned');

// TEST 2: Start & Delta-time loop
game.start();
assert(game.running === true, 'Game running flag set to true');
assert(game.loopRunning === true, 'Game loopRunning lock active');

// TEST 3: Acceleration (W / Up)
game.activeKeys.add('KeyW');
const initialSpeed = game.speed;
// Simulate 0.5s of dt updates
for (let i = 0; i < 30; i++) {
  game.update(0.016);
}
assert(game.speed > initialSpeed, `Speed increases under acceleration (Speed: ${Math.round(game.speed)} km/h)`);
assert(game.worldDistance > 0, `Car progresses along track (Distance: ${Math.round(game.worldDistance)}m)`);
assert(game.score > 0, `Distance converted to score (Score: ${game.score})`);

// TEST 4: Steering (A & D)
const centerCarX = game.carX;
game.activeKeys.add('KeyA');
for (let i = 0; i < 20; i++) {
  game.update(0.016);
}
assert(game.steerAngle < 0, `Steering angle tilts left when A is held (Steer: ${game.steerAngle.toFixed(2)} rad)`);
assert(game.carX < centerCarX, `Car lateral position moves left (X: ${Math.round(game.carX)})`);

game.activeKeys.delete('KeyA');
game.activeKeys.add('KeyD');
for (let i = 0; i < 35; i++) {
  game.update(0.016);
}
assert(game.steerAngle > 0, `Steering angle tilts right when D is held (Steer: ${game.steerAngle.toFixed(2)} rad)`);
assert(game.carX > centerCarX - 50, `Car steers back to the right`);
game.activeKeys.delete('KeyD');

// TEST 5: Braking & Reverse (S)
game.activeKeys.delete('KeyW');
game.activeKeys.add('KeyS');
const highSpeed = game.speed;
for (let i = 0; i < 40; i++) {
  game.update(0.016);
}
assert(game.speed < highSpeed, `Car brakes smoothly on S (Speed dropped from ${Math.round(highSpeed)} to ${Math.round(game.speed)} km/h)`);

// Continue holding S to enter reverse
for (let i = 0; i < 40; i++) {
  game.update(0.016);
}
assert(game.speed < 0 && game.speed >= game.reverseMax, `Car enters reverse gear within reverse limit (Speed: ${Math.round(game.speed)} km/h)`);
game.activeKeys.delete('KeyS');

// TEST 6: Handbrake Drift Mechanics (Space + Turn)
game.activeKeys.add('KeyW');
for (let i = 0; i < 30; i++) {
  game.update(0.016);
}
game.activeKeys.add('KeyD');
game.activeKeys.add('Space');
for (let i = 0; i < 30; i++) {
  game.update(0.016);
}
assert(game.isDrifting === true, 'Handbrake initiates power-slide drift mode');
assert(Math.abs(game.driftAngle) > 0.05, `Vehicle body rotates laterally into drift yaw (Angle: ${game.driftAngle.toFixed(2)} rad)`);
assert(game.smokeParticles.length > 0, `Tire smoke particles spawn during drift (${game.smokeParticles.length} particles)`);
assert(game.skidMarks.length > 0, `Rubber skid marks recorded onto track (${game.skidMarks.length} skid points)`);
assert(game.currentDriftPoints > 0, `Drift combo points accumulating (Current combo: ${Math.round(game.currentDriftPoints)} x${game.driftMultiplier.toFixed(1)})`);

// Release drift and verify combo banking
game.activeKeys.delete('Space');
game.activeKeys.delete('KeyD');
for (let i = 0; i < 20; i++) {
  game.update(0.016);
}
assert(game.isDrifting === false, 'Vehicle exits drift cleanly');
assert(game.totalBankedScore > 0, `Drift points banked into total score (Banked: ${game.totalBankedScore})`);

// TEST 7: Barrier Collision & Screen Shake
game.carX = 90; // Outside left boundary (< 140)
const speedBeforeHit = game.speed;
game.update(0.016);
assert(game.screenShake > 0, `Screen shake triggered on collision (Shake: ${game.screenShake.toFixed(1)})`);
assert(game.sparkParticles.length > 0, `Collision sparks emitted (${game.sparkParticles.length} sparks)`);
assert(game.speed < speedBeforeHit || game.speed === 0, 'Speed drops upon barrier collision');

// TEST 8: Stage Progression (30 distinct stages)
for (let s = 1; s <= 30; s++) {
  game.setLevel(s, { targetScore: 1000 + s * 100 });
  assert(game.currentLevel === s, `Stage ${s} configured`);
  assert(game.stageDistance > 0, `Stage ${s} has valid target distance (${game.stageDistance}m)`);
}

// TEST 9: Stage Completion Finish Line
game.setLevel(1, { targetScore: 1000 });
game.worldDistance = game.stageDistance - 0.2;
game.speed = 100;
game.totalBankedScore = 800; // High drift score to earn 3 stars
game.update(0.02); // Advance past finish line
assert(stageCompleteReported !== null, 'Stage complete callback fired on crossing finish line');
assert(stageCompleteReported && stageCompleteReported.stars === 3, `3-star rating awarded for exceeding target score (Stars: ${stageCompleteReported?.stars})`);

// TEST 10: Restart Functionality
game.restart();
assert(game.worldDistance === 0, 'Distance reset to 0');
assert(game.speed === 0, 'Speed reset to 0');
assert(game.running === true, 'Running state preserved for immediate play');
assert(game.skidMarks.length === 0, 'Skid marks cleared');

// TEST 11: Pause & Resume
assert(game.paused === false, 'Initial state is unpaused');
game.togglePause();
assert(game.paused === true, 'Game paused');
game.togglePause();
assert(game.paused === false, 'Game resumed cleanly');

// TEST 12: Destruction & Cleanup
game.destroy();
assert(game.running === false, 'Game stopped on destroy');
assert(game.listenersAttached === false, 'Event listeners detached');

console.log(`\nTEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
if (failed > 0) process.exit(1);
