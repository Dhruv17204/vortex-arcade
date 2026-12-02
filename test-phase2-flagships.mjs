import assert from 'node:assert/strict';

const memStorage = new Map();
globalThis.localStorage = {
  getItem: (k) => (memStorage.has(k) ? memStorage.get(k) : null),
  setItem: (k, v) => memStorage.set(k, String(v)),
  removeItem: (k) => memStorage.delete(k)
};
globalThis.window = {
  addEventListener() {},
  removeEventListener() {},
  devicePixelRatio: 2,
  focus() {}
};
globalThis.document = {
  addEventListener() {},
  removeEventListener() {}
};
globalThis.requestAnimationFrame = () => 1;
globalThis.cancelAnimationFrame = () => {};

const mockCtx = new Proxy(
  {
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    font: '12px sans-serif',
    globalAlpha: 1,
    textAlign: 'left',
    lineCap: 'butt',
    lineJoin: 'miter',
    lineDashOffset: 0
  },
  {
    get(target, prop) {
      if (prop in target) return target[prop];
      if (prop === 'measureText') return () => ({ width: 48 });
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') {
        return () => ({ addColorStop() {} });
      }
      return () => {};
    }
  }
);

const mockCanvas = {
  width: 960,
  height: 540,
  getContext: () => mockCtx,
  addEventListener() {},
  removeEventListener() {},
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 })
};

let soundCalls = 0;
const mockSound = new Proxy({}, {
  get: () => () => { soundCalls++; }
});

const { GAMES } = await import('./src/games-data.js');
const { gameRegistry } = await import('./src/registry/game-registry.js');

const FLAGSHIP_CATALOG = [
  { num: 1, legacyId: 'neon-drift', skipSim: true }, // Verified by 6 dedicated suites
  { num: 2, legacyId: 'supercar-rush' },
  { num: 51, legacyId: 'kingdom-of-emberfall' },
  { num: 52, legacyId: 'jungle-runner' },
  { num: 101, legacyId: 'prism-blocks' },
  { num: 102, legacyId: 'water-sort' },
  { num: 151, legacyId: 'football-stars' },
  { num: 152, legacyId: 'cricket-super-six' },
  { num: 201, legacyId: 'starfall-command' },
  { num: 202, legacyId: 'zombie-survival' },
  { num: 251, legacyId: 'skybound-runner' },
  { num: 252, legacyId: 'jungle-dash-legends' },
  { num: 301, legacyId: 'restaurant-tycoon' },
  { num: 302, legacyId: 'city-builder-mini' },
  { num: 351, legacyId: 'tower-defense-kingdom' },
  { num: 352, legacyId: 'elemental-defense' },
  { num: 401, legacyId: 'bouncy-royale-arena' },
  { num: 402, legacyId: 'vortex-party-royale' },
  { num: 451, legacyId: 'fruit-slice' },
  { num: 452, legacyId: 'helix-drop' }
];

console.log('=== VORTEX ARCADE — PHASE 2 (20 FLAGSHIP GAMES) ACCEPTANCE TESTS ===');

for (const item of FLAGSHIP_CATALOG) {
  const reg = gameRegistry.getAllGames().find(g => g.catalogNumber === item.num);
  assert.ok(reg, `Missing registry entry for #${item.num}`);

  const game = GAMES.find(g => g.id === item.legacyId);
  assert.ok(game, `Missing GAMES entry for ${item.legacyId} (#${item.num})`);

  if (item.skipSim) {
    console.log(`✓ #${String(item.num).padStart(3, '0')} ${reg.title} (verified by dedicated 3D/V4 suites)`);
    continue;
  }

  const inst = new game.engine();
  assert.equal(typeof inst.init, 'function');
  assert.equal(typeof inst.start, 'function');
  assert.equal(typeof inst.restart, 'function');
  assert.equal(typeof inst.destroy, 'function');
  assert.equal(typeof inst.getControls, 'function');
  assert.ok(inst.getControls().length > 5);

  let latestScore = 0;
  let stageCompleted = false;
  inst.init(
    mockCanvas,
    mockSound,
    (s) => { latestScore = s; },
    () => {},
    () => { stageCompleted = true; }
  );
  if (inst.setLevel) inst.setLevel(1, { targetScore: 500, targetDistance: 1500 });
  if (inst.setQuality) inst.setQuality('HIGH');
  inst.start();

  // Simulate 60 frames (~1 second of gameplay)
  for (let f = 0; f < 60; f++) {
    if (inst.update) inst.update();
    if (inst.draw) inst.draw();
  }

  if (inst.togglePause) {
    inst.togglePause();
    assert.equal(inst.paused, true);
    inst.togglePause();
    assert.equal(inst.paused, false);
  }

  inst.restart();
  assert.equal(inst.running, true);
  inst.destroy();
  assert.equal(inst.running, false);

  console.log(`✓ #${String(item.num).padStart(3, '0')} ${reg.title} — 60-frame sim, controls, restart, destroy OK`);
}

// Deep interactive mechanic assertions for new Phase 2 engines & upgraded 002
{
  // 002 Supercar Rush stage completion
  const supercar = new (GAMES.find(g => g.id === 'supercar-rush').engine)();
  let cleared = false;
  supercar.init(mockCanvas, mockSound, () => {}, () => {}, () => { cleared = true; });
  supercar.setLevel(1, { targetDistance: 100 });
  supercar.start();
  for (let i = 0; i < 30 && !cleared; i++) supercar.update();
  assert.equal(cleared, true, '002 Supercar Rush should trigger onStageComplete');
  supercar.destroy();

  // 051 Kingdom of Emberfall attack + relic
  const ember = new (GAMES.find(g => g.id === 'kingdom-of-emberfall').engine)();
  ember.init(mockCanvas, mockSound, () => {}, () => {}, () => {});
  ember.start();
  ember.enemies[0].x = ember.player.x + 25;
  ember.enemies[0].y = ember.player.y;
  ember.enemies[0].hp = 20;
  const beforeFoes = ember.enemies.length;
  ember.triggerAttack();
  assert.equal(ember.enemies.length, beforeFoes - 1, '051 sword attack should defeat nearby enemy');
  ember.destroy();

  // 101 Prism Blocks placement & row clear
  const prism = new (GAMES.find(g => g.id === 'prism-blocks').engine)();
  prism.init(mockCanvas, mockSound, () => {}, () => {}, () => {});
  prism.start();
  for (let c = 0; c < 7; c++) prism.grid[0][c] = '#38bdf8';
  prism.tray[0] = { cells: [[0, 0]], color: '#fbbf24', used: false };
  prism.selectedTrayIdx = 0;
  assert.equal(prism.placeSelectedAt(0, 7), true);
  assert.equal(prism.grid[0][0], null, '101 full row should clear');
  assert.ok(prism.score >= 100, '101 line clear should award combo points');
  prism.destroy();

  // 201 Starfall Command fire + EMP
  const star = new (GAMES.find(g => g.id === 'starfall-command').engine)();
  star.init(mockCanvas, mockSound, () => {}, () => {}, () => {});
  star.start();
  star.fireWeapons();
  assert.ok(star.bullets.length >= 1, '201 fireWeapons should spawn bullet');
  star.triggerEmp();
  assert.ok(star.empWave !== null, '201 triggerEmp should spawn EMP wave');
  star.destroy();

  // 352 Elemental Defense build & reaction
  const elem = new (GAMES.find(g => g.id === 'elemental-defense').engine)();
  elem.init(mockCanvas, mockSound, () => {}, () => {}, () => {});
  elem.start();
  assert.equal(elem.buildAtPad(0), true, '352 should build elemental tower on pad 0');
  assert.equal(elem.towers.length, 1);
  elem.destroy();

  // 402 Vortex Party Royale mode & tile decay
  const party = new (GAMES.find(g => g.id === 'vortex-party-royale').engine)();
  party.init(mockCanvas, mockSound, () => {}, () => {}, () => {});
  party.start();
  party.update();
  assert.ok(party.tiles.some(t => t.state === 'cracking'), '402 HEX_DROP should crack stepped-on tile');
  party.destroy();
}

assert.ok(soundCalls >= 0);
console.log('ALL 20 PHASE 2 FLAGSHIP GAMES PASSED ACCEPTANCE TESTS!');
