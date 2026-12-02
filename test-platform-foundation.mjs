import assert from 'node:assert/strict';

// Minimal browser globals for Node verification
const memStorage = new Map();
globalThis.localStorage = {
  getItem: (k) => (memStorage.has(k) ? memStorage.get(k) : null),
  setItem: (k, v) => memStorage.set(k, String(v)),
  removeItem: (k) => memStorage.delete(k)
};
if (typeof globalThis.window === 'undefined') {
  globalThis.window = { devicePixelRatio: 2 };
}
if (typeof globalThis.navigator === 'undefined') {
  globalThis.navigator = { hardwareConcurrency: 8, deviceMemory: 8 };
}

const { gameRegistry } = await import('./src/registry/game-registry.js');
const { assetManager, QUALITY_PROFILES, normalizeQualityKey } = await import('./src/shared/assets/asset-manager.js');
const { GameRuntime } = await import('./src/runtime/game-runtime.js');

console.log('=== VORTEX ARCADE — PHASE 1 PLATFORM FOUNDATION TESTS ===');

// 1. Registry completeness: 500 games, 10 genres x 50
const allGames = gameRegistry.getAllGames();
assert.equal(allGames.length, 500, 'Expected 500 games in registry');

const genres = gameRegistry.getGenres();
assert.equal(genres.length, 10, 'Expected 10 genres in registry');

for (const genre of genres) {
  const list = gameRegistry.getGamesByGenre(genre.id);
  assert.equal(list.length, 50, `Expected 50 games in genre ${genre.id}, got ${list.length}`);
}

const summary = gameRegistry.getStatusSummary();
assert.equal(summary.PUBLISHED, 190, 'Expected 190 PUBLISHED games (Phase 2 + Phase 3 Batches 1–4)');
assert.equal(summary.PLAYABLE, 2, 'Expected 2 PLAYABLE legacy games (211, 357)');
assert.equal(summary.PLANNED, 308, 'Expected 308 PLANNED games');

// 2. Honest status gating & required fields
for (const g of allGames) {
  assert.ok(g.id && g.title && g.genre && g.status && g.difficulty && g.engine && g.shortDescription, `Missing required fields on ${g?.id}`);
  assert.equal(typeof g.mapSpec?.stages, 'number', `mapSpec.stages must be number on ${g.id}`);
  if (g.status === 'PLANNED') {
    assert.equal(gameRegistry.isLaunchable(g), false, `PLANNED game ${g.id} must not be launchable`);
  } else if (g.status === 'PUBLISHED' || g.status === 'PLAYABLE') {
    assert.equal(gameRegistry.isLaunchable(g), true, `${g.status} game ${g.id} should be launchable`);
  }
}

// 3. Search & filter queries
const neonSearch = gameRegistry.searchAndFilter({ genre: 'racing', query: 'Neon Drift' });
assert.ok(neonSearch.some((g) => g.id === '001-neon-drift-apex-circuit'), 'Search for Neon Drift in racing should return 001');
assert.equal(gameRegistry.searchAndFilter({ status: 'PUBLISHED' }).length, 190);
assert.equal(gameRegistry.searchAndFilter({ status: 'PLAYABLE' }).length, 2);
assert.equal(gameRegistry.getGameById('neon-drift')?.id, '001-neon-drift-apex-circuit', 'Legacy ID lookup should resolve neon-drift -> 001');

console.log('✓ Registry checks passed (500 games, 10 genres x 50, honest gating)');

// 4. AssetManager quality profiles
assert.ok(QUALITY_PROFILES.LOW && QUALITY_PROFILES.MEDIUM && QUALITY_PROFILES.HIGH && QUALITY_PROFILES.ULTRA);
assert.equal(normalizeQualityKey('MED'), 'MEDIUM');
assetManager.setQuality('HIGH');
assert.equal(assetManager.getProfile().id, 'HIGH');
await assetManager.preloadGameAssets(neonSearch[0]);
assetManager.releaseGameAssets(neonSearch[0].id);
console.log('✓ AssetManager checks passed');

// 5. GameRuntime 10-step lifecycle
const lifecycleLog = [];
class MockEngine {
  constructor() {
    this.paused = false;
  }
  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    lifecycleLog.push('init');
    this.onScore = onScore;
    this.onGameOver = onGameOver;
    this.onStageComplete = onStageComplete;
  }
  setLevel(lvl) { lifecycleLog.push(`setLevel:${lvl}`); }
  setQuality(q) { lifecycleLog.push(`setQuality:${q}`); }
  start() { lifecycleLog.push('start'); }
  togglePause() {
    this.paused = !this.paused;
    lifecycleLog.push(this.paused ? 'pause' : 'resume');
  }
  restart() { lifecycleLog.push('restart'); }
  destroy() { lifecycleLog.push('destroy'); }
  getControls() { return 'WASD'; }
}

const mockCtx = {
  save() {}, restore() {}, fillRect() {}, fillText() {},
  set fillStyle(v) {}, set font(v) {}, set textAlign(v) {}
};
const mockCanvas = { width: 800, height: 600, getContext: () => mockCtx };

const runtime = new GameRuntime(neonSearch[0], MockEngine, assetManager);
runtime.initialize(mockCanvas, {}, {
  onScore: () => lifecycleLog.push('cb:score'),
  onGameOver: () => lifecycleLog.push('cb:gameover'),
  onStageComplete: () => lifecycleLog.push('cb:stagecomplete'),
  onComplete: () => lifecycleLog.push('cb:complete')
});
await runtime.loadAssets();
runtime.showLoadingState(mockCtx);
runtime.start(2, { targetScore: 500 }, 'ULTRA');
runtime.pause();
assert.equal(runtime.state, 'PAUSED');
runtime.resume();
assert.equal(runtime.state, 'RUNNING');
runtime.restart(3, { targetScore: 700 });
runtime.saveProgress('vortex_test_progress', { stage: 3, stars: 3 });
assert.equal(JSON.parse(localStorage.getItem('vortex_test_progress')).stars, 3);
runtime.complete({ type: 'stage', score: 1200, stars: 3, level: 3 });
assert.equal(runtime.state, 'COMPLETED');
runtime.dispose();
assert.equal(runtime.state, 'DISPOSED');

for (const expected of ['init', 'setLevel:2', 'setQuality:ULTRA', 'start', 'pause', 'resume', 'setLevel:3', 'restart', 'cb:complete', 'destroy']) {
  assert.ok(lifecycleLog.includes(expected), `Missing lifecycle step: ${expected}`);
}
console.log('✓ GameRuntime 10-step lifecycle passed');
console.log('ALL PHASE 1 FOUNDATION CHECKS PASSED!');
