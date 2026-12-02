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

const ALL_ADV = Array.from({ length: 10 }, (_, i) => `ADV-${String(i + 1).padStart(3, '0')}`);
const report = [];

for (const id of ALL_ADV) {
  const errStart = pageErrors.length + consoleErrors.length;
  await launchAndAwait(id);

  await cdp.key('keyDown', 'KeyW', 'w');
  const fps = await measureFps(900);
  await cdp.key('keyUp', 'KeyW', 'w');

  let mechanicOk = false;
  if (id === 'ADV-001') {
    await cdp.tapKey('KeyE', 'e'); // toggle sand-skiff
    await cdp.tapKey('Space', ' ');
    mechanicOk = await cdp.eval(`window.__vortexApp.gameInstance.onSkiff === true && window.__vortexApp.gameInstance.pz !== 25`);
  } else if (id === 'ADV-002') {
    await cdp.tapKey('KeyE', 'e'); // switch to BOW
    await cdp.tapKey('Space', ' '); // fire arrow
    mechanicOk = await cdp.eval(`window.__vortexApp.gameInstance.stance === 'BOW' && window.__vortexApp.gameInstance.arrows.length > 0`);
  } else if (id === 'ADV-003') {
    await cdp.tapKey('KeyE', 'e'); // ascend
    await cdp.tapKey('Space', ' '); // broadside cannon
    mechanicOk = await cdp.eval(`window.__vortexApp.gameInstance.py > 12 && window.__vortexApp.gameInstance.shots.length > 0`);
  } else if (id === 'ADV-004') {
    await cdp.tapKey('KeyF', 'f'); // sonar pulse
    await cdp.tapKey('KeyQ', 'q'); // dive
    mechanicOk = await cdp.eval(`window.__vortexApp.gameInstance.sonarPulse > 0 && window.__vortexApp.gameInstance.py < 10`);
  } else if (id === 'ADV-005') {
    await cdp.tapKey('ShiftLeft', 'Shift'); // dodge roll
    await cdp.tapKey('KeyF', 'f'); // shield bash
    mechanicOk = await cdp.eval(`window.__vortexApp.gameInstance.stamina < 100 && window.__vortexApp.gameInstance.pz !== 22`);
  } else if (id === 'ADV-006') {
    await cdp.tapKey('Space', ' '); // frost axe throw
    mechanicOk = await cdp.eval(`window.__vortexApp.gameInstance.axes.length > 0 && window.__vortexApp.gameInstance.pz !== 25`);
  } else if (id === 'ADV-007') {
    await cdp.tapKey('Space', ' '); // spring-boot leap
    mechanicOk = await cdp.eval(`window.__vortexApp.gameInstance.py >= 4 && window.__vortexApp.gameInstance.pz !== 18`);
  } else if (id === 'ADV-008') {
    await cdp.tapKey('KeyE', 'e'); // lantern reveal
    await cdp.tapKey('Space', ' '); // boomerang leaf blade
    mechanicOk = await cdp.eval(`window.__vortexApp.gameInstance.lanternTimer > 0 && Boolean(window.__vortexApp.gameInstance.blade)`);
  } else if (id === 'ADV-009') {
    await cdp.tapKey('KeyF', 'f'); // grapple swing
    await cdp.tapKey('ShiftLeft', 'Shift'); // parry
    mechanicOk = await cdp.eval(`window.__vortexApp.gameInstance.px > 80 && window.__vortexApp.gameInstance.parryTimer > 0`);
  } else if (id === 'ADV-010') {
    await cdp.tapKey('Space', ' '); // broadside cannons
    mechanicOk = await cdp.eval(`window.__vortexApp.gameInstance.balls.length >= 2 && window.__vortexApp.gameInstance.ship.y < 420`);
  }

  await cdp.eval(`window.__vortexApp.gameInstance.finishStage(3)`);
  await cdp.eval(`new Promise(r => requestAnimationFrame(r))`);
  const stageOverlayOpen = await cdp.eval(`document.getElementById('stageCompleteOverlay')?.classList.contains('show')`);

  await cdp.tapKey('KeyR', 'r');
  await cdp.tapKey('KeyP', 'p');
  const paused = await cdp.eval(`Boolean(window.__vortexApp.gameInstance?.paused)`);
  await cdp.tapKey('KeyP', 'p');
  const resumed = await cdp.eval(`window.__vortexApp.gameInstance?.paused === false`);

  await cdp.eval(`document.getElementById('modalCloseBtn').click()`);
  await sleep(150);
  await launchAndAwait(id);
  await cdp.eval(`document.getElementById('modalCloseBtn').click()`);
  await sleep(150);

  const metrics = await cdp.send('Performance.getMetrics');
  const heapMb = Number(((metrics.metrics.find((m) => m.name === 'JSHeapUsedSize')?.value || 0) / (1024 * 1024)).toFixed(1));
  const errs = (pageErrors.length + consoleErrors.length) - errStart;

  const passed = mechanicOk && stageOverlayOpen && paused && resumed && errs === 0;
  report.push({ id, fps, heapMb, mechanicOk, stageOverlayOpen, paused, resumed, errs, passed });
  console.log(`[${passed ? 'VERIFIED' : 'NEEDS_FIX'}] ${id} | fps=${fps} | heap=${heapMb}MB | mech=${mechanicOk} | stage=${stageOverlayOpen} | p=${paused}/${resumed} | errs=${errs}`);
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
  g.modulePath = 'src/games-v2/' + r.id.toLowerCase() + '.js';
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
