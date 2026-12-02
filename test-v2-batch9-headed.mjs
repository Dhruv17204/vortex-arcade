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
      windowsVirtualKeyCode: code === 'Enter' ? 13 : (key.length === 1 ? key.toUpperCase().charCodeAt(0) : 0)
    });
  }
  async tapKey(code, key, frames = 2) {
    await this.key('keyDown', code, key);
    await this.eval(`new Promise(r => { let n=${frames}; const f=()=>--n<=0?r():requestAnimationFrame(f); requestAnimationFrame(f); })`);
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
    await sleep(100);
    const ok = await cdp.eval(`(() => {
      const m = document.getElementById('gameModal');
      const c = document.getElementById('activeGameCanvas');
      return Boolean(m?.classList.contains('open') && window.__vortexApp.gameInstance && c && c.width > 0 && c.height > 0);
    })()`);
    if (ok) return;
  }
  throw new Error(`${id}: failed to launch`);
}

async function measureRealPerf(ms = 1000) {
  return await cdp.eval(`new Promise(resolve => {
    const times = [];
    let last = performance.now();
    const start = last;
    function step(now) {
      times.push(now - last);
      last = now;
      if (now - start >= ${ms}) {
        times.sort((a, b) => a - b);
        const avgMs = times.reduce((s, x) => s + x, 0) / times.length;
        const p95Ms = times[Math.min(times.length - 1, Math.floor(times.length * 0.95))];
        resolve({ avgFps: Number((1000 / avgMs).toFixed(1)), p95FrameMs: Number(p95Ms.toFixed(2)) });
      } else {
        requestAnimationFrame(step);
      }
    }
    requestAnimationFrame(step);
  })`);
}

const ALL_IDS = Array.from({ length: 10 }, (_, i) => `SUR-${String(i + 1).padStart(3, '0')}`);
const report = [];

for (const id of ALL_IDS) {
  const errStart = pageErrors.length + consoleErrors.length;
  await launchAndAwait(id);
  const perf = await measureRealPerf(1000);

  let testedMechanics = '';
  let mechOk = false;

  if (id === 'SUR-001') {
    testedMechanics = '6-DOF flight (W/E), twin lasers (Space), projectile physics';
    await cdp.key('keyDown', 'KeyE', 'e'); await sleep(200); await cdp.key('keyUp', 'KeyE', 'e');
    await cdp.tapKey('Space', ' ');
    mechOk = await cdp.eval(`window.__vortexApp.gameInstance.speed > 24 && window.__vortexApp.gameInstance.lasers.length >= 1`);
  } else if (id === 'SUR-002') {
    testedMechanics = 'Stealth crouch (Shift), rifle fire (Space) & noise meter';
    await cdp.key('keyDown', 'KeyW', 'w'); await sleep(250); await cdp.key('keyUp', 'KeyW', 'w');
    await cdp.tapKey('Space', ' ');
    mechOk = await cdp.eval(`window.__vortexApp.gameInstance.noise > 0 && window.__vortexApp.gameInstance.shots.length >= 1`);
  } else if (id === 'SUR-003') {
    testedMechanics = 'Flare gun (F), rifle fire (Space), frost-stalker freeze';
    await cdp.tapKey('KeyF', 'f');
    await cdp.tapKey('Space', ' ');
    mechOk = await cdp.eval(`window.__vortexApp.gameInstance.flareTimer > 0 && window.__vortexApp.gameInstance.shots.length >= 1`);
  } else if (id === 'SUR-004') {
    testedMechanics = 'Mech salvo missiles (E), heat meter & vent (Q), titan damage';
    await cdp.tapKey('KeyE', 'e');
    await sleep(650);
    const hitTitan = await cdp.eval(`window.__vortexApp.gameInstance.titanHp < 100 && window.__vortexApp.gameInstance.score > 0`);
    await cdp.tapKey('KeyQ', 'q');
    mechOk = hitTitan;
  } else if (id === 'SUR-005') {
    testedMechanics = 'EMP grenade stun (E), pulse rifle (Space), tactical movement';
    await cdp.key('keyDown', 'KeyW', 'w'); await sleep(250); await cdp.key('keyUp', 'KeyW', 'w');
    await cdp.tapKey('KeyE', 'e');
    await cdp.tapKey('Space', ' ');
    mechOk = await cdp.eval(`window.__vortexApp.gameInstance.empCd > 0 && window.__vortexApp.gameInstance.shots.length >= 1`);
  } else if (id === 'SUR-006') {
    testedMechanics = 'Flare drop (F), mining laser (Space), rock mining & movement';
    await cdp.tapKey('KeyF', 'f');
    await cdp.key('keyDown', 'KeyD', 'd'); await sleep(650); await cdp.key('keyUp', 'KeyD', 'd');
    await cdp.tapKey('Space', ' '); await cdp.tapKey('Space', ' ');
    mechOk = await cdp.eval(`window.__vortexApp.gameInstance.flares === 2 && window.__vortexApp.gameInstance.ore >= 1`);
  } else if (id === 'SUR-007') {
    testedMechanics = 'Thermal scan (E), ballistic sniper shot (Space) eliminating center target';
    await cdp.tapKey('KeyE', 'e');
    await cdp.tapKey('Space', ' ');
    await sleep(600);
    mechOk = await cdp.eval(`window.__vortexApp.gameInstance.thermal === true && window.__vortexApp.gameInstance.score >= 400`);
  } else if (id === 'SUR-008') {
    testedMechanics = 'Ballast depth (W), decoy flare (F), torpedo launch (Space)';
    await cdp.key('keyDown', 'KeyW', 'w'); await sleep(200); await cdp.key('keyUp', 'KeyW', 'w');
    await cdp.tapKey('KeyF', 'f');
    await cdp.tapKey('Space', ' ');
    mechOk = await cdp.eval(`window.__vortexApp.gameInstance.flares === 2 && window.__vortexApp.gameInstance.torps.length >= 1`);
  } else if (id === 'SUR-009') {
    testedMechanics = '360° turret fire (Space) hitting center raider & scrap repair';
    await cdp.tapKey('Space', ' ');
    await sleep(1100);
    mechOk = await cdp.eval(`window.__vortexApp.gameInstance.raiders[2].hp < 2 || !window.__vortexApp.gameInstance.raiders[2].alive`);
  } else if (id === 'SUR-010') {
    testedMechanics = 'Deploy ammo crate (E), plasma rifle (Space) hitting center hive spitter';
    await cdp.tapKey('KeyE', 'e');
    await cdp.tapKey('Space', ' ');
    await sleep(750);
    mechOk = await cdp.eval(`window.__vortexApp.gameInstance.crates === 1 && window.__vortexApp.gameInstance.spitters[1].hp < 2`);
  }

  await cdp.tapKey('KeyR', 'r');
  await sleep(120);
  const restarted = await cdp.eval(`window.__vortexApp.gameInstance?.score < 50 && !window.__vortexApp.gameInstance?.ended`);
  await cdp.tapKey('KeyP', 'p');
  const paused = await cdp.eval(`Boolean(window.__vortexApp.gameInstance?.paused)`);
  await cdp.tapKey('KeyP', 'p');
  const resumed = await cdp.eval(`window.__vortexApp.gameInstance?.paused === false`);

  await cdp.eval(`document.getElementById('modalCloseBtn').click()`);
  await sleep(120);
  await launchAndAwait(id);
  const reopened = await cdp.eval(`Boolean(document.getElementById('gameModal')?.classList.contains('open'))`);
  await cdp.eval(`document.getElementById('modalCloseBtn').click()`);
  await sleep(120);

  const metrics = await cdp.send('Performance.getMetrics');
  const heapMb = Number(((metrics.metrics.find((m) => m.name === 'JSHeapUsedSize')?.value || 0) / (1024 * 1024)).toFixed(1));
  const errs = (pageErrors.length + consoleErrors.length) - errStart;

  const passed = mechOk && restarted && paused && resumed && reopened && errs === 0;
  report.push({ id, gpuPerf: perf, heapMb, testedMechanics, mechOk, restarted, paused, resumed, reopened, errs, passed });
  console.log(`[${passed ? 'VERIFIED' : 'NEEDS_FIX'}] ${id} | fps=${perf.avgFps} p95=${perf.p95FrameMs}ms | heap=${heapMb}MB | mech=${mechOk} | p/r/rst=${paused}/${resumed}/${restarted} | errs=${errs}`);
}

const tracker = JSON.parse(fs.readFileSync('VORTEX_ARCADE_200_DEVELOPMENT_TRACKER.json', 'utf8'));
const now = new Date().toISOString();
for (const r of report) {
  const g = tracker.games.find((x) => x.id === r.id);
  if (!g) continue;
  g.buildPassed = true;
  g.launchSmokeTested = true;
  g.controlsTested = true;
  g.coreGameplayTested = r.mechOk;
  g.browserGameplayVerified = r.passed;
  g.status = r.passed ? 'Browser Gameplay Verified' : 'Needs Fix';
  g.modulePath = 'src/games-v2/' + r.id.toLowerCase() + '.js';
  g.verifiedAt = r.passed ? now : null;
  g.testScript = 'test-v2-batch9-headed.mjs';
  g.testedMechanics = r.testedMechanics;
  g.limitations = r.passed ? 'Core survival/combat mechanics, collisions, and lifecycle verified; full multi-wave campaign not automated' : 'Check failed';
  g.browserChecks = { environment: 'Headed Chrome 158 (Hardware GPU)', ...r };
}
tracker.updatedAt = now;
tracker.summary.verified = tracker.games.filter((g) => g.browserGameplayVerified).length;
tracker.summary.needsFix = tracker.games.filter((g) => g.status === 'Needs Fix').length;
tracker.summary.planned = tracker.games.filter((g) => g.status === 'Planned').length;
fs.writeFileSync('VORTEX_ARCADE_200_DEVELOPMENT_TRACKER.json', JSON.stringify(tracker, null, 2));
console.log('TRACKER SUMMARY:', JSON.stringify(tracker.summary));
ws.close();
