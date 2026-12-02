import assert from 'node:assert/strict';

const CDP_HTTP = 'http://127.0.0.1:9222';
const BASE_URL = process.env.VORTEX_URL || 'http://127.0.0.1:4173';
const BATCH_IDS = [
  'RAC-001', 'RAC-002', 'RAC-003', 'RAC-004', 'RAC-005',
  'RAC-006', 'RAC-007', 'RAC-008', 'RAC-009', 'RAC-010'
];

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
    this.events = [];
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method) {
        this.events.push(msg);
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
    if (res.exceptionDetails) {
      throw new Error(`Eval error: ${res.exceptionDetails.text}`);
    }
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
  if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails?.text || 'exception');
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
    consoleErrors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
  }
});

await cdp.send('Page.navigate', { url: BASE_URL });
for (let i = 0; i < 25; i++) {
  const ready = await cdp.eval(`Boolean(window.__vortexApp && document.querySelectorAll('[data-v2-launch]').length >= 10)`);
  if (ready) break;
  await sleep(250);
}

const v2Count = await cdp.eval(`document.querySelectorAll('[data-v2-launch]').length`);
console.log('Vortex 2.0 playable cards rendered:', v2Count);
if (v2Count < 10) {
  console.log('URL:', await cdp.eval('location.href'));
  console.log('Title:', await cdp.eval('document.title'));
  console.log('PageErrors:', pageErrors);
  console.log('ConsoleErrors:', consoleErrors);
  console.log('vortex2Grid:', await cdp.eval(`document.getElementById('vortex2Grid')?.innerHTML?.slice(0, 300) || 'MISSING'`));
}
assert.ok(v2Count >= 10, `Expected >= 10 playable V2 cards, got ${v2Count}`);

const results = [];
for (const id of BATCH_IDS) {
  // Launch via button click
  const clicked = await cdp.eval(`(() => {
    const btn = document.querySelector('[data-v2-launch="${id}"]');
    if (!btn) return false;
    btn.click();
    return true;
  })()`);
  assert.ok(clicked, `Launch button not found for ${id}`);
  let modalOpen = false;
  for (let i = 0; i < 20; i++) {
    await sleep(150);
    modalOpen = await cdp.eval(`Boolean(document.getElementById('gameModal')?.classList.contains('open') && document.querySelector('.v2-hud-overlay'))`);
    if (modalOpen) break;
  }
  assert.equal(modalOpen, true, `${id}: modal did not open`);

  // Drive forward + steer + boost
  await cdp.key('keyDown', 'KeyW', 'w');
  await cdp.key('keyDown', 'KeyD', 'd');
  await sleep(750);
  await cdp.key('keyUp', 'KeyD', 'd');
  await cdp.key('keyDown', 'KeyA', 'a');
  await sleep(450);
  await cdp.key('keyUp', 'KeyA', 'a');
  await cdp.key('keyUp', 'KeyW', 'w');

  const liveScore = Number(await cdp.eval(`document.getElementById('modalLiveScore')?.textContent || '0'`));
  const hudText = await cdp.eval(`document.querySelector('.v2-hud-overlay')?.innerText || ''`);
  assert.ok(hudText.length > 10, `${id}: HUD overlay missing`);

  // Pause & resume (poll up to 1s for SwiftShader rAF)
  await cdp.key('keyDown', 'KeyP', 'p');
  await sleep(120);
  await cdp.key('keyUp', 'KeyP', 'p');
  let pausedBanner = '';
  for (let i = 0; i < 10; i++) {
    await sleep(120);
    pausedBanner = await cdp.eval(`document.querySelector('.v2-hud-banner')?.textContent || ''`);
    if (pausedBanner.includes('PAUSED')) break;
  }
  assert.ok(pausedBanner.includes('PAUSED'), `${id}: pause banner did not appear`);
  await cdp.key('keyDown', 'KeyP', 'p');
  await sleep(100);
  await cdp.key('keyUp', 'KeyP', 'p');
  await sleep(200);

  // Restart
  await cdp.key('keyDown', 'KeyR', 'r');
  await cdp.key('keyUp', 'KeyR', 'r');
  await sleep(250);

  // Close & Reopen check on RAC-001
  await cdp.eval(`document.getElementById('modalCloseBtn').click()`);
  await sleep(250);
  const stillOpen = await cdp.eval(`document.getElementById('gameModal')?.classList.contains('open')`);
  assert.equal(stillOpen, false, `${id}: modal did not close`);

  const metrics = await cdp.send('Performance.getMetrics');
  const heapMb = (metrics.metrics.find((m) => m.name === 'JSHeapUsedSize')?.value || 0) / (1024 * 1024);
  results.push({ id, liveScore, heapMb: Number(heapMb.toFixed(1)) });
  console.log(`[PASS] ${id} | score=${liveScore} | heap=${heapMb.toFixed(1)} MB`);
}

assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join('; ')}`);
assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join('; ')}`);
console.log('BATCH 1 CHROME VERIFICATION COMPLETE:', JSON.stringify(results));
ws.close();
