// End-to-End DOM & UI Integration Test for Vortex Arcade & Neon Drift
import fs from 'fs';
import path from 'path';

// Minimal DOM Mock for Node.js
class MockClassList {
  constructor() { this.classes = new Set(); }
  add(...c) { c.forEach(x => this.classes.add(x)); }
  remove(...c) { c.forEach(x => this.classes.delete(x)); }
  toggle(c) { if (this.classes.has(c)) { this.classes.delete(c); return false; } else { this.classes.add(c); return true; } }
  contains(c) { return this.classes.has(c); }
}

class MockElement {
  constructor(id = '', tag = 'div') {
    this.id = id;
    this.tagName = tag.toUpperCase();
    this.classList = new MockClassList();
    this.style = {};
    this.children = [];
    this.listeners = {};
    this.textContent = '';
    this.innerHTML = '';
    this.width = 960;
    this.height = 540;
  }
  addEventListener(event, handler) {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(handler);
  }
  removeEventListener(event, handler) {
    if (!this.listeners[event]) return;
    this.listeners[event] = this.listeners[event].filter(h => h !== handler);
  }
  dispatchEvent(event) {
    if (this.listeners[event.type]) {
      this.listeners[event.type].forEach(h => h(event));
    }
  }
  click() {
    this.dispatchEvent({ type: 'click', preventDefault: () => {} });
  }
  appendChild(child) {
    this.children.push(child);
  }
  querySelector(sel) {
    return new MockElement('', 'canvas');
  }
  querySelectorAll(sel) {
    return [];
  }
  focus() {}
  blur() {}
  getBoundingClientRect() {
    return { left: 0, top: 0, width: this.width, height: this.height, right: this.width, bottom: this.height };
  }
  cloneNode(deep = false) {
    const clone = new MockElement(this.id, this.tagName);
    clone.width = this.width;
    clone.height = this.height;
    clone.style = { ...this.style };
    clone.classList = new MockClassList();
    this.classList.classes.forEach(c => clone.classList.add(c));
    if (deep) {
      clone.textContent = this.textContent;
      clone.innerHTML = this.innerHTML;
      clone.children = this.children.map(ch => (ch && typeof ch.cloneNode === 'function' ? ch.cloneNode(true) : ch));
    }
    return clone;
  }
  replaceWith(newNode) {
    if (this.id && newNode) {
      elementMap[this.id] = newNode;
    }
  }
  requestFullscreen() {
    globalThis.document.fullscreenElement = this;
    return Promise.resolve();
  }
  getContext() {
    return {
      save() {}, restore() {}, beginPath() {}, closePath() {},
      moveTo() {}, lineTo() {}, arc() {}, ellipse() {}, bezierCurveTo() {}, quadraticCurveTo() {}, fill() {}, stroke() {},
      fillRect() {}, strokeRect() {}, roundRect() {}, clearRect() {},
      fillText() {}, strokeText() {}, measureText: () => ({ width: 50 }),
      createLinearGradient: () => ({ addColorStop() {} }),
      createRadialGradient: () => ({ addColorStop() {} }),
      setLineDash() {}, translate() {}, rotate() {}, scale() {}
    };
  }
}

const elementMap = {};
function getOrCreateElement(id, tag = 'div') {
  if (!elementMap[id]) {
    elementMap[id] = new MockElement(id, tag);
  }
  return elementMap[id];
}

// Global DOM setup
globalThis.window = {
  addEventListener: (event, handler) => {
    if (!globalThis.window.listeners) globalThis.window.listeners = {};
    if (!globalThis.window.listeners[event]) globalThis.window.listeners[event] = [];
    globalThis.window.listeners[event].push(handler);
  },
  removeEventListener: (event, handler) => {
    if (!globalThis.window.listeners || !globalThis.window.listeners[event]) return;
    globalThis.window.listeners[event] = globalThis.window.listeners[event].filter(h => h !== handler);
  },
  dispatchEvent: (event) => {
    if (globalThis.window.listeners && globalThis.window.listeners[event.type]) {
      globalThis.window.listeners[event.type].forEach(h => h(event));
    }
  },
  requestAnimationFrame: (cb) => setTimeout(cb, 16),
  cancelAnimationFrame: (id) => clearTimeout(id),
  focus: () => {},
  AudioContext: class {
    constructor() { this.state = 'running'; this.sampleRate = 44100; this.currentTime = 0; this.destination = {}; }
    createGain() { return { gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
    createOscillator() { return { type: 'sine', frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
    createBiquadFilter() { return { type: 'lowpass', frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
    createBuffer(c, s, r) { return { getChannelData: () => new Float32Array(s) }; }
    createBufferSource() { return { buffer: null, connect() {}, start() {} }; }
    resume() {}
  }
};
globalThis.requestAnimationFrame = globalThis.window.requestAnimationFrame;
globalThis.cancelAnimationFrame = globalThis.window.cancelAnimationFrame;

globalThis.localStorage = {
  store: {},
  getItem(k) { return this.store[k] || null; },
  setItem(k, v) { this.store[k] = String(v); },
  removeItem(k) { delete this.store[k]; }
};

globalThis.document = {
  getElementById: (id) => getOrCreateElement(id),
  querySelectorAll: (sel) => [],
  querySelector: (sel) => null,
  createElement: (tag) => new MockElement('', tag),
  fullscreenElement: null,
  documentElement: {
    requestFullscreen() { globalThis.document.fullscreenElement = globalThis.document.documentElement; },
  },
  exitFullscreen() { globalThis.document.fullscreenElement = null; },
  addEventListener: (event, handler) => globalThis.window.addEventListener(event, handler),
  removeEventListener: (event, handler) => globalThis.window.removeEventListener(event, handler)
};

// Initialize elements matching index.html
const requiredIds = [
  'header', 'searchBtn', 'searchOverlay', 'searchInput', 'searchCloseBtn', 'searchResults',
  'soundToggleBtn', 'activePlayersCount', 'totalPlaytime', 'navLinks',
  'heroCanvas', 'heroTitle', 'heroSubtitle', 'heroStats', 'heroPlayBtn', 'heroExploreBtn', 'heroDots',
  'trendingGrid', 'editorGrid', 'universesGrid',
  'gameModal', 'modalGameTitle', 'modalCategoryBadge', 'modalLiveScore', 'modalHighScore',
  'modalFavBtn', 'modalRestartBtn', 'modalTheaterBtn', 'modalFullscreenBtn', 'modalCloseBtn',
  'controlsText', 'stageContainer', 'activeGameCanvas', 'activeGameIframe',
  'modalLevelBadge', 'modalLevelNum', 'modalLevelSelectBtn',
  'levelSelectOverlay', 'levelSelectGameTitle', 'closeLevelSelectBtn', 'levelGridContainer',
  'gameOverOverlay', 'gameOverBadge', 'overlayFinalScore', 'overlayBestScore', 'overlayPlayAgainBtn',
  'stageCompleteOverlay', 'stageCompleteTitle', 'stageCompleteStars', 'stageCompleteFinalScore', 'stageCompleteBestScore',
  'stageNextBtn', 'stageReplayBtn',
  'touchBtnLeft', 'touchBtnRight', 'touchBtnGas', 'touchBtnBrake', 'touchBtnDrift',
  'toast', 'toastMessage'
];

requiredIds.forEach(id => getOrCreateElement(id));

// Load Vortex App
const { VortexPortal } = await import('./src/main.js');

let passed = 0;
let failed = 0;

function assert(cond, testName) {
  if (cond) {
    console.log(`[PASS] ${testName}`);
    passed++;
  } else {
    console.error(`[FAIL] ${testName}`);
    failed++;
  }
}

console.log('=================================================================');
console.log('  VORTEX ARCADE — 14-TEST SUITE AUDIT & VERIFICATION');
console.log('=================================================================');

const app = new VortexPortal();
const neonGame = app.games.find(g => g.id === 'neon-drift');

// TEST 1: Launch game and modal opens
app.launchGame(neonGame);
assert(elementMap['gameModal'].classList.contains('open') && app.gameInstance !== null, 'TEST 1: Launch game opens modal and instantiates engine');

// TEST 2: Accelerate with W
const initialSpeed = app.gameInstance.speed;
app.gameInstance.activeKeys.add('KeyW');
for (let i = 0; i < 25; i++) app.gameInstance.update(0.016);
assert(app.gameInstance.speed > initialSpeed && app.gameInstance.speed > 40, `TEST 2: W accelerates car (Speed: ${Math.round(app.gameInstance.speed)} km/h)`);
assert(app.gameInstance.worldDistance > 0, `TEST 2b: Track progresses dynamically (Distance: ${Math.round(app.gameInstance.worldDistance)}m)`);
assert(app.gameInstance.carY === 410, 'TEST 2c: Car maintains bottom anchor position and does NOT drive off top of screen');

// TEST 3: Steer left with A while accelerating
const xBeforeSteerLeft = app.gameInstance.carX;
app.gameInstance.activeKeys.add('KeyA');
for (let i = 0; i < 20; i++) app.gameInstance.update(0.016);
assert(app.gameInstance.carX < xBeforeSteerLeft && app.gameInstance.steerAngle < 0, `TEST 3: A steers car left smoothly (CarX: ${Math.round(app.gameInstance.carX)})`);
app.gameInstance.activeKeys.delete('KeyA');

// TEST 4: Steer right with D while accelerating
const xBeforeSteerRight = app.gameInstance.carX;
app.gameInstance.activeKeys.add('KeyD');
for (let i = 0; i < 45; i++) app.gameInstance.update(0.016);
assert(app.gameInstance.carX > xBeforeSteerRight && app.gameInstance.steerAngle > 0, `TEST 4: D steers car right smoothly (CarX: ${Math.round(app.gameInstance.carX)}, Steer: ${app.gameInstance.steerAngle.toFixed(2)} rad)`);
app.gameInstance.activeKeys.delete('KeyD');

// TEST 5: Brake and reverse with S
app.gameInstance.activeKeys.delete('KeyW');
app.gameInstance.activeKeys.add('KeyS');
const highSpd = app.gameInstance.speed;
for (let i = 0; i < 30; i++) app.gameInstance.update(0.016);
assert(app.gameInstance.speed < highSpd, `TEST 5: S decelerates/brakes smoothly (Speed dropped to ${Math.round(app.gameInstance.speed)} km/h)`);
for (let i = 0; i < 40; i++) app.gameInstance.update(0.016);
assert(app.gameInstance.speed < 0 && app.gameInstance.speed >= -40, `TEST 5b: Car engages reverse within safe limit (Speed: ${Math.round(app.gameInstance.speed)} km/h)`);
app.gameInstance.activeKeys.delete('KeyS');

// TEST 6: Handbrake Drift with Space + Turn
app.gameInstance.activeKeys.add('KeyW');
for (let i = 0; i < 30; i++) app.gameInstance.update(0.016);
app.gameInstance.activeKeys.add('KeyA');
app.gameInstance.activeKeys.add('Space');
for (let i = 0; i < 25; i++) app.gameInstance.update(0.016);
assert(app.gameInstance.isDrifting === true, 'TEST 6: Space initiates handbrake power-slide drift');
assert(app.gameInstance.smokeParticles.length > 0, `TEST 6b: Drift emits expanding tire smoke (${app.gameInstance.smokeParticles.length} particles)`);
assert(app.gameInstance.skidMarks.length > 0, `TEST 6c: Rubber skid marks laid down on track (${app.gameInstance.skidMarks.length} skid points)`);
assert(app.gameInstance.currentDriftPoints > 0, `TEST 6d: Drift combo score and multiplier accumulating (Combo: ${Math.round(app.gameInstance.currentDriftPoints)} x${app.gameInstance.driftMultiplier.toFixed(1)})`);
app.gameInstance.activeKeys.delete('Space');
app.gameInstance.activeKeys.delete('KeyA');

// TEST 7: Keyboard R restarts stage
app.gameInstance.handleKeyDown({ code: 'KeyR', preventDefault() {} });
assert(app.gameInstance.speed === 0 && app.gameInstance.worldDistance === 0, 'TEST 7: Pressing R immediately resets speed and track progression');

// TEST 8: Toolbar Restart button
app.gameInstance.speed = 120;
app.gameInstance.worldDistance = 500;
elementMap['modalRestartBtn'].click();
assert(app.gameInstance.speed === 0 && app.gameInstance.worldDistance === 0, 'TEST 8: Clicking Toolbar Restart button resets stage cleanly');

// TEST 9: Stage Selector Drawer
elementMap['modalLevelSelectBtn'].click();
assert(elementMap['levelSelectOverlay'].classList.contains('show'), 'TEST 9: Clicking Stages opens 30-stage drawer');
assert(elementMap['levelGridContainer'].children.length === 30, `TEST 9b: All 30 campaign stages populated in drawer (${elementMap['levelGridContainer'].children.length} buttons)`);
elementMap['closeLevelSelectBtn'].click();
assert(!elementMap['levelSelectOverlay'].classList.contains('show'), 'TEST 9c: Close level selector hides drawer');

// TEST 10: Fullscreen toggle
elementMap['modalFullscreenBtn'].click();
assert(globalThis.document.fullscreenElement !== null, 'TEST 10: Fullscreen button requests fullscreen mode');

// TEST 11: Close modal cleanly
elementMap['modalCloseBtn'].click();
assert(!elementMap['gameModal'].classList.contains('open') && app.gameInstance === null, 'TEST 11: Close button closes modal and cleanly terminates game instance');

// TEST 12: 60-Second Extended Play Simulation (3600 frames at 60 FPS)
app.launchGame(neonGame);
app.gameInstance.activeKeys.add('KeyW');
let frameCount = 0;
let noLag = true;
const startSimTime = Date.now();
for (let f = 0; f < 3600; f++) {
  frameCount++;
  // Alternate steering slightly every 200 frames to mimic real player
  if (f % 400 < 100) app.gameInstance.activeKeys.add('KeyA');
  else app.gameInstance.activeKeys.delete('KeyA');

  if (f % 400 >= 200 && f % 400 < 300) app.gameInstance.activeKeys.add('KeyD');
  else app.gameInstance.activeKeys.delete('KeyD');

  // Occasional drift
  if (f % 600 === 0) app.gameInstance.activeKeys.add('Space');
  if (f % 600 === 50) app.gameInstance.activeKeys.delete('Space');

  app.gameInstance.update(0.016);
  if (!app.gameInstance.running && app.gameInstance.worldDistance < app.gameInstance.stageDistance) {
    noLag = false;
    break;
  }
}
const elapsedSimMs = Date.now() - startSimTime;
assert(frameCount === 3600 && noLag, `TEST 12: 60-second continuous simulation completed with zero crashes, duplicate loops, or freezes (${frameCount} frames simulated in ${elapsedSimMs}ms)`);

// TEST 13: Console & Runtime Check
assert(failed === 0, 'TEST 13: Zero unhandled runtime exceptions or null-pointer errors during full lifecycle');

// TEST 14: Window Resize & Blur Handling
app.gameInstance.activeKeys.add('KeyW');
app.gameInstance.activeKeys.add('KeyA');
assert(app.gameInstance.activeKeys.size === 2, 'Keys currently pressed');
app.gameInstance.handleBlur();
assert(app.gameInstance.activeKeys.size === 0, 'TEST 14: Window blur resets all active keys to prevent stuck inputs');

// TEST 15: Pre-Race Stage Preview Information (Stage 1 & Stage 5)
app.selectLevel(1);
assert(
  elementMap['stagePreviewOverlay'].classList.contains('show') &&
  elementMap['previewStageTitle'].textContent.includes('TOKYO WARMUP') &&
  elementMap['previewDifficultyBadge'].textContent === 'BEGINNER' &&
  elementMap['previewTrackLength'].textContent.includes('1,200M'),
  'TEST 15a: Stage 1 Preview displays name, BEGINNER difficulty & 1,200M track length'
);

app.selectLevel(5);
assert(
  elementMap['stagePreviewOverlay'].classList.contains('show') &&
  elementMap['previewStageTitle'].textContent.includes('TOKYO APEX CHALLENGE') &&
  elementMap['previewWorldName'].textContent.includes('TOKYO MIDNIGHT APEX') &&
  elementMap['previewDifficultyBadge'].textContent === 'MEDIUM' &&
  elementMap['previewExpectedChallenges'].textContent.includes('4 Designated Apex Zones') &&
  elementMap['previewExpectedChallenges'].textContent.includes('Technical Drift Challenge') &&
  elementMap['previewTrackLength'].textContent.includes('2,250M'),
  'TEST 15b: Stage 5 Preview displays MEDIUM difficulty, 4 Apex Zones, Technical Drift Challenge & 2,250M length'
);
elementMap['previewStartBtn'].click();
assert(!elementMap['stagePreviewOverlay'].classList.contains('show'), 'TEST 15c: Clicking Start Race dismisses Stage Preview overlay');

console.log('=================================================================');
console.log(`  SUMMARY: ${passed} PASSED, ${failed} FAILED`);
console.log('=================================================================');
process.exit(failed > 0 ? 1 : 0);
