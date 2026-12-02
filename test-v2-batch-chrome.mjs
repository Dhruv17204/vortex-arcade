import assert from 'node:assert/strict';

const CDP_HTTP = 'http://127.0.0.1:9222';
const BASE_URL = process.env.VORTEX_URL || 'http://127.0.0.1:4175';
const BATCH_IDS = (process.env.VORTEX_IDS || '').split(',').map((s) => s.trim()).filter(Boolean);
assert.ok(BATCH_IDS.length > 0, 'Set VORTEX_IDS=ID1,ID2,...');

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
    if (res.exceptionDetails) throw new Error(`Eval error: ${res.exceptionDetails.text}`);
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
  const ready = await cdp.eval(`Boolean(window.__vortexApp)`);
  if (ready) break;
  await sleep(250);
}

const results = [];
for (const id of BATCH_IDS) {
  await cdp.eval(`window.__vortexApp.launchV2Game('${id}')`);
  let modalOpen = false;
  for (let i = 0; i < 25; i++) {
    await sleep(150);
    modalOpen = await cdp.eval(`(() => {
      const m = document.getElementById('gameModal');
      const c = document.getElementById('activeGameCanvas');
      return Boolean(m?.classList.contains('open') && window.__vortexApp.gameInstance && c && c.width > 0 && c.height > 0);
    })()`);
    if (modalOpen) break;
  }
  if (!modalOpen) {
    const diag = await cdp.eval(`JSON.stringify({ open: document.getElementById('gameModal')?.classList.contains('open'), inst: Boolean(window.__vortexApp?.gameInstance), w: document.getElementById('activeGameCanvas')?.width, h: document.getElementById('activeGameCanvas')?.height })`);
    console.log('DIAG', id, diag, 'pageErrors:', pageErrors, 'consoleErrors:', consoleErrors);
  }
  assert.equal(modalOpen, true, `${id}: modal or canvas did not initialize`);

  // Drive / Play input
  await cdp.key('keyDown', 'KeyW', 'w');
  await cdp.key('keyDown', 'KeyD', 'd');
  await sleep(450);
  await cdp.key('keyUp', 'KeyD', 'd');
  await cdp.key('keyDown', 'KeyA', 'a');
  await sleep(300);
  await cdp.key('keyUp', 'KeyA', 'a');
  await cdp.key('keyUp', 'KeyW', 'w');

  // Pause & resume via KeyP
  await cdp.key('keyDown', 'KeyP', 'p');
  await sleep(80);
  await cdp.key('keyUp', 'KeyP', 'p');
  let paused = false;
  for (let i = 0; i < 10; i++) {
    await sleep(100);
    paused = await cdp.eval(`Boolean(window.__vortexApp.gameInstance?.paused)`);
    if (paused) break;
  }
  assert.equal(paused, true, `${id}: pause failed`);

  await cdp.key('keyDown', 'KeyP', 'p');
  await sleep(80);
  await cdp.key('keyUp', 'KeyP', 'p');
  let resumed = false;
  for (let i = 0; i < 10; i++) {
    await sleep(100);
    resumed = await cdp.eval(`window.__vortexApp.gameInstance?.paused === false`);
    if (resumed) break;
  }
  assert.equal(resumed, true, `${id}: resume failed`);

  // Restart via KeyR
  await cdp.key('keyDown', 'KeyR', 'r');
  await sleep(80);
  await cdp.key('keyUp', 'KeyR', 'r');
  await sleep(200);

  const liveScore = Number(await cdp.eval(`document.getElementById('modalLiveScore')?.textContent || '0'`));

  await cdp.eval(`document.getElementById('modalCloseBtn').click()`);
  await sleep(200);
  const stillOpen = await cdp.eval(`document.getElementById('gameModal')?.classList.contains('open')`);
  assert.equal(stillOpen, false, `${id}: modal did not close`);

  const metrics = await cdp.send('Performance.getMetrics');
  const heapMb = (metrics.metrics.find((m) => m.name === 'JSHeapUsedSize')?.value || 0) / (1024 * 1024);
  results.push({ id, liveScore, heapMb: Number(heapMb.toFixed(1)) });
  console.log(`[PASS] ${id} | score=${liveScore} | heap=${heapMb.toFixed(1)} MB`);
}

assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join('; ')}`);
assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join('; ')}`);
console.log('BATCH CHROME VERIFICATION COMPLETE:', JSON.stringify(results));
ws.close();
