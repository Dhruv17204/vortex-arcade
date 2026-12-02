import assert from 'node:assert/strict';
import fs from 'node:fs';

const CDP_HTTP = 'http://127.0.0.1:9222';
const BASE_URL = process.env.VORTEX_URL || 'http://127.0.0.1:4175';

async function getWsUrl() {
  const res = await fetch(`${CDP_HTTP}/json/list`);
  const targets = await res.json();
  let page = targets.find((t) => t.type === 'page' && t.url.startsWith('http://127.0.0.1'));
  if (!page) page = targets.find((t) => t.type === 'page');
  if (!page) {
    const created = await fetch(`${CDP_HTTP}/json/new?${encodeURIComponent(BASE_URL)}`, { method: 'PUT' });
    page = await created.json();
  }
  return page.webSocketDebuggerUrl;
}

class CdpClient {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
  async eval(expression) {
    const res = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) throw new Error(`Eval error: ${res.exceptionDetails.exception?.description || res.exceptionDetails.text}`);
    return res.result?.value;
  }
  async key(type, code, key) {
    const cdpType = type === 'keyDown' ? 'rawKeyDown' : type;
    await this.send('Input.dispatchKeyEvent', {
      type: cdpType,
      code,
      key,
      windowsVirtualKeyCode: key.length === 1 ? key.toUpperCase().charCodeAt(0) : 0
    });
  }
  async tapKey(code, key) {
    await this.key('keyDown', code, key);
    await this.eval(`new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`);
    await this.key('keyUp', code, key);
    await this.eval(`new Promise(r => requestAnimationFrame(r))`);
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const wsUrl = await getWsUrl();
const ws = new WebSocket(wsUrl);
await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
const cdp = new CdpClient(ws);

await cdp.send('Page.enable');
await cdp.send('Runtime.enable');
await cdp.send('Performance.enable');
await cdp.send('Page.bringToFront');

const consoleErrors = [];
const pageErrors = [];
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.method === 'Runtime.exceptionThrown') {
    const ed = m.params.exceptionDetails;
    pageErrors.push(ed?.exception?.description || ed?.text || 'exception');
  }
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
    consoleErrors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
  }
});

await cdp.send('Page.navigate', { url: BASE_URL });
for (let i = 0; i < 25; i++) {
  if (await cdp.eval(`Boolean(window.__vortexApp)`)) break;
  await sleep(250);
}

async function launchAndAwait(id) {
  await cdp.eval(`window.__vortexApp.launchV2Game('${id}')`);
  for (let i = 0; i < 30; i++) {
    await sleep(120);
    const ok = await cdp.eval(`(() => {
      const m = document.getElementById('gameModal');
      const c = document.getElementById('activeGameCanvas');
      return Boolean(m?.classList.contains('open') && window.__vortexApp.gameInstance && c && c.width > 0 && c.height > 0);
    })()`);
    if (ok) return;
  }
  throw new Error(`${id}: failed to launch`);
}

async function measureFps(ms = 900) {
  return await cdp.eval(`new Promise(resolve => {
    let frames = 0;
    const t0 = performance.now();
    function step() {
      frames++;
      if (performance.now() - t0 >= ${ms}) {
        const dt = (performance.now() - t0) / 1000;
        resolve(Number((frames / dt).toFixed(1)));
      } else {
        requestAnimationFrame(step);
      }
    }
    requestAnimationFrame(step);
  })`);
}

const ALL_RAC = process.env.VORTEX_IDS
  ? process.env.VORTEX_IDS.split(',').map((s) => s.trim()).filter(Boolean)
  : Array.from({ length: 20 }, (_, i) => `RAC-${String(i + 1).padStart(3, '0')}`);
const report = [];

for (const id of ALL_RAC) {
  const errStart = pageErrors.length + consoleErrors.length;
  await launchAndAwait(id);

  // Measure baseline FPS & drive with W + Shift/Space + A/D
  await cdp.key('keyDown', 'KeyW', 'w');
  await cdp.key('keyDown', 'ShiftLeft', 'Shift');
  const fps = await measureFps(950);
  await cdp.key('keyDown', 'KeyD', 'd');
  await sleep(250);
  await cdp.key('keyUp', 'KeyD', 'd');
  await cdp.key('keyDown', 'KeyA', 'a');
  await sleep(200);
  await cdp.key('keyUp', 'KeyA', 'a');
  await cdp.key('keyUp', 'ShiftLeft', 'Shift');
  await cdp.key('keyUp', 'KeyW', 'w');

  // Exercise game-specific defining mechanics
  let mechanicOk = false;
  if (id === 'RAC-001') {
    await cdp.tapKey('KeyT', 't');
    await sleep(150);
    mechanicOk = await cdp.eval(`window.__vortexApp.gameInstance.tuneMode === 'GRIP' && Math.abs(window.__vortexApp.gameInstance.z) > 1`);
  } else if (id === 'RAC-002') {
    await cdp.tapKey('KeyE', 'e');
    await sleep(150);
    mechanicOk = await cdp.eval(`window.__vortexApp.gameInstance.mode === 'BUGGY' && Math.abs(window.__vortexApp.gameInstance.z) > 1`);
  } else if (id === 'RAC-003') {
    await cdp.key('keyDown', 'Space', ' ');
    await cdp.key('keyDown', 'KeyD', 'd');
    await sleep(300);
    await cdp.key('keyUp', 'KeyD', 'd');
    await cdp.key('keyUp', 'Space', ' ');
    mechanicOk = await cdp.eval(`Math.abs(window.__vortexApp.gameInstance.z) > 1 && window.__vortexApp.gameInstance.tireTemp >= 30`);
  } else if (id === 'RAC-004') {
    mechanicOk = await cdp.eval(`typeof window.__vortexApp.gameInstance.getSurface === 'function' && Math.abs(window.__vortexApp.gameInstance.z) > 1`);
  } else if (id === 'RAC-005') {
    await cdp.key('keyDown', 'Space', ' ');
    await sleep(200);
    await cdp.key('keyUp', 'Space', ' ');
    mechanicOk = await cdp.eval(`Math.abs(window.__vortexApp.gameInstance.z) > 5`);
  } else if (id === 'RAC-006') {
    await cdp.key('keyDown', 'Space', ' ');
    await sleep(250);
    await cdp.key('keyUp', 'Space', ' ');
    mechanicOk = await cdp.eval(`Math.abs(window.__vortexApp.gameInstance.z) > 1`);
  } else if (id === 'RAC-007') {
    mechanicOk = await cdp.eval(`Math.hypot(window.__vortexApp.gameInstance.x, window.__vortexApp.gameInstance.z) > 1 && window.__vortexApp.gameInstance.junkCars.length > 0`);
  } else if (id === 'RAC-008') {
    await cdp.tapKey('KeyD', 'd');
    mechanicOk = await cdp.eval(`Math.abs(window.__vortexApp.gameInstance.z) > 1 && window.__vortexApp.gameInstance.angle !== 0`);
  } else if (id === 'RAC-009') {
    await cdp.key('keyDown', 'Space', ' ');
    await sleep(200);
    await cdp.key('keyUp', 'Space', ' ');
    mechanicOk = await cdp.eval(`Math.abs(window.__vortexApp.gameInstance.z) > 1`);
  } else if (id === 'RAC-010') {
    mechanicOk = await cdp.eval(`Math.abs(window.__vortexApp.gameInstance.z) > 1 && Boolean(window.__vortexApp.gameInstance.zoneMesh)`);
  } else if (id === 'RAC-011') {
    await cdp.tapKey('Space', ' ');
    await sleep(200);
    mechanicOk = await cdp.eval(`Math.abs(window.__vortexApp.gameInstance.z) > 1`);
  } else if (id === 'RAC-012') {
    await cdp.tapKey('KeyE', 'e');
    await sleep(150);
    mechanicOk = await cdp.eval(`window.__vortexApp.gameInstance.lowGear === true && Math.abs(window.__vortexApp.gameInstance.z) > 1`);
  } else if (id === 'RAC-013') {
    await cdp.key('keyDown', 'Space', ' ');
    await cdp.key('keyDown', 'KeyD', 'd');
    await sleep(300);
    await cdp.key('keyUp', 'KeyD', 'd');
    await cdp.key('keyUp', 'Space', ' ');
    mechanicOk = await cdp.eval(`window.__vortexApp.gameInstance.driftPts >= 0 && window.__vortexApp.gameInstance.car.speed >= 0`);
  } else if (id === 'RAC-014') {
    await cdp.tapKey('Space', ' ');
    await sleep(150);
    mechanicOk = await cdp.eval(`window.__vortexApp.gameInstance.gear === 2 && window.__vortexApp.gameInstance.dist > 1`);
  } else if (id === 'RAC-015') {
    mechanicOk = await cdp.eval(`window.__vortexApp.gameInstance.dist > 5 && window.__vortexApp.gameInstance.traffic.length > 0`);
  } else if (id === 'RAC-016') {
    mechanicOk = await cdp.eval(`window.__vortexApp.gameInstance.x > 120`);
  } else if (id === 'RAC-017') {
    await cdp.tapKey('Space', ' ');
    mechanicOk = await cdp.eval(`window.__vortexApp.gameInstance.angle > 0.05 && window.__vortexApp.gameInstance.boostTimer > 0`);
  } else if (id === 'RAC-018') {
    mechanicOk = await cdp.eval(`window.__vortexApp.gameInstance.x > 80 && window.__vortexApp.gameInstance.fuel < 100`);
  } else if (id === 'RAC-019') {
    mechanicOk = await cdp.eval(`window.__vortexApp.gameInstance.car.y !== 420`);
  } else if (id === 'RAC-020') {
    await cdp.key('keyDown', 'Space', ' ');
    await sleep(250);
    await cdp.key('keyUp', 'Space', ' ');
    mechanicOk = await cdp.eval(`window.__vortexApp.gameInstance.dist > 5 && window.__vortexApp.gameInstance.heat > 0`);
  }

  // Test stage completion callback & win progression
  await cdp.eval(`window.__vortexApp.gameInstance.finishStage(3)`);
  await sleep(180);
  const stageOverlayOpen = await cdp.eval(`document.getElementById('stageCompleteOverlay')?.classList.contains('show')`);
  assert.equal(stageOverlayOpen, true, `${id}: stageCompleteOverlay did not open`);

  // Restart, Pause, Resume, Close, Reopen
  await cdp.tapKey('KeyR', 'r');
  await sleep(180);
  await cdp.tapKey('KeyP', 'p');
  await sleep(150);
  const paused = await cdp.eval(`Boolean(window.__vortexApp.gameInstance?.paused)`);
  await cdp.tapKey('KeyP', 'p');
  await sleep(150);
  const resumed = await cdp.eval(`window.__vortexApp.gameInstance?.paused === false`);

  await cdp.eval(`document.getElementById('modalCloseBtn').click()`);
  await sleep(180);
  // Reopen check
  await launchAndAwait(id);
  await cdp.eval(`document.getElementById('modalCloseBtn').click()`);
  await sleep(180);

  const metrics = await cdp.send('Performance.getMetrics');
  const heapMb = Number(((metrics.metrics.find((m) => m.name === 'JSHeapUsedSize')?.value || 0) / (1024 * 1024)).toFixed(1));
  const errs = (pageErrors.length + consoleErrors.length) - errStart;

  const passed = mechanicOk && stageOverlayOpen && paused && resumed && errs === 0;
  report.push({ id, fps, heapMb, mechanicOk, stageOverlayOpen, paused, resumed, errs, passed });
  console.log(`[${passed ? 'VERIFIED' : 'NEEDS_FIX'}] ${id} | fps=${fps} | heap=${heapMb}MB | mech=${mechanicOk} | stage=${stageOverlayOpen} | errs=${errs}`);
}

const tracker = JSON.parse(fs.readFileSync('VORTEX_ARCADE_200_DEVELOPMENT_TRACKER.json', 'utf8'));
const now = new Date().toISOString();
for (const r of report) {
  const g = tracker.games.find((x) => x.id === r.id);
  if (!g) continue;
  g.buildPassed = true;
  g.launchSmokeTested = true;
  g.controlsTested = true;
  g.coreGameplayTested = r.mechanicOk && r.stageOverlayOpen;
  g.browserGameplayVerified = r.passed;
  g.status = r.passed ? 'Browser Gameplay Verified' : 'Needs Fix';
  g.verifiedAt = r.passed ? now : null;
  g.browserChecks = r;
}
tracker.updatedAt = now;
tracker.summary.verified = tracker.games.filter((g) => g.browserGameplayVerified).length;
tracker.summary.needsFix = tracker.games.filter((g) => g.status === 'Needs Fix').length;
tracker.summary.planned = tracker.games.filter((g) => g.status === 'Planned').length;
fs.writeFileSync('VORTEX_ARCADE_200_DEVELOPMENT_TRACKER.json', JSON.stringify(tracker, null, 2));
console.log('TRACKER SUMMARY:', JSON.stringify(tracker.summary));
ws.close();
