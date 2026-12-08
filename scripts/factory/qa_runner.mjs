import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ROOT = process.cwd();
const SHOT_DIR = path.join(ROOT, 'reports', 'factory', 'screenshots');
fs.mkdirSync(SHOT_DIR, { recursive: true });

function parseArgs(argv) {
  const gameId = (argv[2] || '').toUpperCase();
  if (!gameId) throw new Error('Usage: node scripts/factory/qa_runner.mjs <GAME_ID> [--deep] [--port=9222]');
  const deep = argv.includes('--deep');
  const portArg = argv.find((a) => a.startsWith('--port='));
  const port = portArg ? Number(portArg.split('=')[1]) : 9222;
  return { gameId, deep, port };
}

function getTargets(port) {
  return new Promise((resolve, reject) => {
    http.get(`http://127.0.0.1:${port}/json/list`, (res) => {
      let d = '';
      res.on('data', (c) => (d += c));
      res.on('end', () => resolve(JSON.parse(d)));
    }).on('error', reject);
  });
}

async function connectCdp(port) {
  let ws = null;
  let browser = null;
  let cdpClient = null;
  const errors = [];
  const failedAssets = [];

  try {
    const targets = await getTargets(port);
    const pageTarget = targets.find((t) => t.type === 'page' && t.url.includes('4175')) || targets.find((t) => t.type === 'page');
    if (pageTarget) {
      ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
      await new Promise((res, rej) => {
        ws.addEventListener('open', res, { once: true });
        ws.addEventListener('error', rej, { once: true });
      });
    }
  } catch (_) {}

  if (!ws) {
    const { chromium } = await import('file:///C:/Users/dhruv/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs');
    browser = await chromium.launch({
      channel: 'chrome',
      headless: true,
      args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-webgl']
    });
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 960 } });
    const page = await ctx.newPage();
    cdpClient = await ctx.newCDPSession(page);
    cdpClient.on('Runtime.exceptionThrown', (params) => {
      const ed = params?.exceptionDetails;
      errors.push('exception: ' + (ed?.exception?.description || ed?.text || 'unknown'));
    });
    cdpClient.on('Log.entryAdded', (params) => {
      if (params?.entry?.level === 'error') errors.push('console: ' + params.entry.text);
    });
    cdpClient.on('Network.responseReceived', (params) => {
      const { url, status, mimeType, headers } = params.response;
      if (url.includes('127.0.0.1:4175')) {
        const ct = (headers?.['content-type'] || headers?.['Content-Type'] || mimeType || '').toLowerCase();
        if (status >= 400 || (url.includes('/assets/cc0/') && ct.includes('text/html'))) {
          failedAssets.push({ url, status, ct });
        }
      }
    });
    const send = (method, params = {}) => cdpClient.send(method, params);
    const evalJs = async (expression) => {
      const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text || 'eval error');
      return r.result?.value;
    };
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Log.enable');
    await send('Network.enable');
    await send('Network.setCacheDisabled', { cacheDisabled: true });
    return { ws: { close: () => browser.close() }, send, evalJs, errors, failedAssets };
  }

  let nextId = 1;
  const pending = new Map();

  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { res, rej } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) rej(new Error(msg.error.message));
      else res(msg.result);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      const ed = msg.params?.exceptionDetails;
      errors.push('exception: ' + (ed?.exception?.description || ed?.text || 'unknown'));
    } else if (msg.method === 'Log.entryAdded' && msg.params?.entry?.level === 'error') {
      errors.push('console: ' + msg.params.entry.text);
    } else if (msg.method === 'Network.responseReceived') {
      const { url, status, mimeType, headers } = msg.params.response;
      if (url.includes('127.0.0.1:4175')) {
        const ct = (headers?.['content-type'] || headers?.['Content-Type'] || mimeType || '').toLowerCase();
        if (status >= 400 || (url.includes('/assets/cc0/') && ct.includes('text/html'))) {
          failedAssets.push({ url, status, ct });
        }
      }
    }
  });

  const send = (method, params = {}) => new Promise((res, rej) => {
    const id = nextId++;
    pending.set(id, { res, rej });
    ws.send(JSON.stringify({ id, method, params }));
  });

  const evalJs = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text || 'eval error');
    return r.result?.value;
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Network.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });

  return { ws, send, evalJs, errors, failedAssets };
}

async function measureLoop(evalJs, send, durationMs, isMobile) {
  const perfPromise = evalJs(`(async () => {
    const dts = [];
    let prev = performance.now();
    const start = prev;
    const heapStart = performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(2) : null;
    await new Promise((resolve) => {
      function tick(now) {
        dts.push(now - prev);
        prev = now;
        if (now - start >= ${durationMs}) resolve();
        else requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
    dts.shift();
    const sorted = [...dts].sort((a, b) => b - a);
    const n = dts.length;
    const avgMs = dts.reduce((a, b) => a + b, 0) / Math.max(1, n);
    const p95Ms = sorted[Math.max(0, Math.floor(n * 0.05))] || avgMs;
    const p99Ms = sorted[Math.max(0, Math.floor(n * 0.01))] || avgMs;
    const p999Ms = sorted[Math.max(0, Math.floor(n * 0.001))] || p99Ms;
    const heapEnd = performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(2) : null;
    return {
      frames: n,
      avgFps: +(1000 / avgMs).toFixed(1),
      low1PctFps: +(1000 / p99Ms).toFixed(1),
      low01PctFps: +(1000 / p999Ms).toFixed(1),
      avgFrameMs: +avgMs.toFixed(2),
      p95FrameMs: +p95Ms.toFixed(2),
      p99FrameMs: +p99Ms.toFixed(2),
      heapStartMB: heapStart,
      heapEndMB: heapEnd,
      heapGrowthMB: (heapStart != null && heapEnd != null) ? +(heapEnd - heapStart).toFixed(2) : null
    };
  })()`);

  const steps = Math.max(4, Math.floor(durationMs / 1000));
  const keys = ['KeyD', 'KeyA', 'KeyW', 'KeyS', 'Space'];
  for (let i = 0; i < steps; i++) {
    const code = keys[i % keys.length];
    const key = code === 'Space' ? ' ' : code.replace('Key', '').toLowerCase();
    if (!isMobile) {
      await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key });
      await sleep(450);
      await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key });
      await sleep(520);
    } else {
      await evalJs(`(() => {
        const c = document.getElementById('gameCanvas') || document.querySelector('canvas');
        if (!c) return;
        const r = c.getBoundingClientRect();
        const x = r.left + r.width * ${(0.3 + (i % 3) * 0.2).toFixed(2)};
        const y = r.top + r.height * 0.55;
        c.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: y, bubbles: true }));
        setTimeout(() => c.dispatchEvent(new PointerEvent('pointerup', { clientX: x, clientY: y, bubbles: true })), 120);
      })()`);
      await sleep(950);
    }
  }
  return await perfPromise;
}

async function main() {
  const { gameId, deep, port } = parseArgs(process.argv);
  const catalogue = JSON.parse(fs.readFileSync(path.join(ROOT, 'GAME_CATALOGUE_200.json'), 'utf8'));
  const entry = catalogue.games.find((g) => g.id === gameId);
  if (!entry) throw new Error(`Unknown gameId: ${gameId}`);

  const { ws, send, evalJs, errors, failedAssets } = await connectCdp(port);
  const t0 = Date.now();

  // Desktop Launch & Controls Verification
  await send('Emulation.setTouchEmulationEnabled', { enabled: false });
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 960, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://127.0.0.1:4175/' });
  await evalJs(`(async () => {
    const tEnd = Date.now() + 8000;
    while (Date.now() < tEnd && !document.getElementById('v2ShowAllBtn')) {
      await new Promise((r) => setTimeout(r, 150));
    }
    localStorage.setItem('vortex_levels_${gameId}', JSON.stringify({ highestUnlocked: 30, stars: {} }));
    document.getElementById('v2ShowAllBtn')?.click();
    const tCard = Date.now() + 5000;
    while (Date.now() < tCard && !document.querySelector('[data-v2-id="${gameId}"]')) {
      await new Promise((r) => setTimeout(r, 150));
    }
    document.querySelector('[data-v2-id="${gameId}"]')?.click();
  })()`);
  await sleep(1600);

  const launchCheck = await evalJs(`(() => {
    const g = window.__vortexApp?.gameInstance;
    const canvas = document.getElementById('gameCanvas') || document.querySelector('canvas');
    return {
      launched: Boolean(g && canvas),
      title: document.getElementById('modalGameTitle')?.textContent?.trim(),
      controlsText: g?.getControls?.() || '',
      hasSetLevel: typeof g?.setLevel === 'function',
      hasRestart: typeof g?.restart === 'function'
    };
  })()`);

  // Test Stage Progression (Stage 1 -> Stage 5 -> Stage 15)
  const levelChecks = [];
  for (const lvl of [1, 5, 15]) {
    await evalJs(`(() => {
      const g = window.__vortexApp?.gameInstance;
      if (g) { g.setLevel(${lvl}, g.profile); g.restart(); }
    })()`);
    await sleep(650);
    const st = await evalJs(`(() => {
      const g = window.__vortexApp?.gameInstance;
      return { level: g?.level, ended: Boolean(g?.ended), score: g?.score || 0 };
    })()`);
    levelChecks.push(st);
  }

  // Return to Stage 1 for Desktop Benchmark
  await evalJs(`(() => {
    const g = window.__vortexApp?.gameInstance;
    if (g) { g.setLevel(1, g.profile); g.restart(); }
  })()`);
  await sleep(700);

  const desktopMs = deep ? 60000 : 20000;
  const desktopRuns = [];
  const runCount = deep ? 3 : 1;
  for (let r = 0; r < runCount; r++) {
    desktopRuns.push(await measureLoop(evalJs, send, desktopMs, false));
  }

  const desktopShot = path.join(SHOT_DIR, `${gameId}-desktop.png`);
  const dPng = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(desktopShot, Buffer.from(dPng.data, 'base64'));

  // Mobile Portrait Verification
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await sleep(500);
  const mobileMs = deep ? 60000 : 15000;
  const mobilePerf = await measureLoop(evalJs, send, mobileMs, true);

  const mobileLayoutOk = await evalJs(`(() => {
    const c = document.getElementById('gameCanvas') || document.querySelector('canvas');
    if (!c) return false;
    const r = c.getBoundingClientRect();
    return r.width > 200 && r.height > 150 && r.right <= window.innerWidth + 2;
  })()`);

  const mobileShot = path.join(SHOT_DIR, `${gameId}-mobile.png`);
  const mPng = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(mobileShot, Buffer.from(mPng.data, 'base64'));

  // Close Modal Verification
  await send('Emulation.setTouchEmulationEnabled', { enabled: false });
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 960, deviceScaleFactor: 1, mobile: false });
  await evalJs(`document.getElementById('modalCloseBtn')?.click();`);
  await sleep(400);
  const closedCleanly = await evalJs(`!window.__vortexApp?.gameInstance`);

  const result = {
    gameId,
    title: entry.title,
    genre: entry.genre,
    tier: entry.tier,
    deepMode: deep,
    durationSec: +((Date.now() - t0) / 1000).toFixed(1),
    launchCheck,
    levelChecks,
    desktopRuns,
    mobilePerf,
    mobileLayoutOk,
    closedCleanly,
    errors,
    failedAssets,
    screenshots: {
      desktop: desktopShot,
      mobile: mobileShot
    },
    passed: Boolean(
      launchCheck.launched &&
      levelChecks.length === 3 &&
      mobileLayoutOk &&
      closedCleanly &&
      errors.length === 0 &&
      failedAssets.length === 0 &&
      desktopRuns.every((r) => r.avgFps >= 50) &&
      mobilePerf.avgFps >= 48
    )
  };

  console.log(JSON.stringify(result, null, 2));
  ws.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
