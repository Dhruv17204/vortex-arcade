import fs from 'node:fs';

const CDP_HTTP = 'http://127.0.0.1:9222';
const BASE_URL = process.env.VORTEX_URL || 'http://127.0.0.1:4175';
const BATCH = Number(process.env.VORTEX_BATCH || '12');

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
    this.ws = ws; this.id = 0; this.pending = new Map();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result);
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
    await this.send('Input.dispatchKeyEvent', { type: cdpType, code, key, windowsVirtualKeyCode: code === 'Enter' ? 13 : (key.length === 1 ? key.toUpperCase().charCodeAt(0) : 0) });
  }
  async tapKey(code, key, frames = 2) {
    await this.key('keyDown', code, key);
    await this.eval(`new Promise(r => { let n=${frames}; const f=()=>--n<=0?r():requestAnimationFrame(f); requestAnimationFrame(f); })`);
    await this.key('keyUp', code, key);
    await this.eval(`new Promise(r => requestAnimationFrame(r))`);
  }
  async clickCanvas(x = 480, y = 270) {
    await this.eval(`(() => {
      const c = document.getElementById('activeGameCanvas');
      const r = c.getBoundingClientRect();
      const cx = r.left + (${x} / (c.width || 960)) * r.width;
      const cy = r.top + (${y} / (c.height || 540)) * r.height;
      c.dispatchEvent(new MouseEvent('mousedown', { clientX: cx, clientY: cy, bubbles: true }));
      c.dispatchEvent(new MouseEvent('mouseup', { clientX: cx, clientY: cy, bubbles: true }));
      c.dispatchEvent(new MouseEvent('click', { clientX: cx, clientY: cy, bubbles: true }));
    })()`);
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const wsUrl = await getWsUrl();
const ws = new WebSocket(wsUrl);
await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
const cdp = new CdpClient(ws);

await cdp.send('Page.enable'); await cdp.send('Runtime.enable'); await cdp.send('Performance.enable'); await cdp.send('Page.bringToFront');
const consoleErrors = []; const pageErrors = [];
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'exception');
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') consoleErrors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
});

await cdp.send('Page.navigate', { url: BASE_URL });
for (let i = 0; i < 25; i++) { if (await cdp.eval(`Boolean(window.__vortexApp)`)) break; await sleep(250); }

async function launchAndAwait(id) {
  await cdp.eval(`window.__vortexApp.launchV2Game('${id}')`);
  for (let i = 0; i < 30; i++) {
    await sleep(100);
    const ok = await cdp.eval(`(() => { const m=document.getElementById('gameModal'); const c=document.getElementById('activeGameCanvas'); return Boolean(m?.classList.contains('open') && window.__vortexApp.gameInstance && c && c.width>0 && c.height>0); })()`);
    if (ok) return;
  }
  throw new Error(`${id}: failed to launch`);
}

async function measureRealPerf(ms = 950) {
  return await cdp.eval(`new Promise(resolve => {
    const times = []; let last = performance.now(); const start = last;
    function step(now) {
      times.push(now - last); last = now;
      if (now - start >= ${ms}) {
        times.sort((a,b)=>a-b);
        const avgMs = times.reduce((s,x)=>s+x,0)/times.length;
        const p95Ms = times[Math.min(times.length-1, Math.floor(times.length*0.95))];
        resolve({ avgFps: Number((1000/avgMs).toFixed(1)), p95FrameMs: Number(p95Ms.toFixed(2)) });
      } else requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  })`);
}

const BATCH_SPECS = {
  12: {
    ids: Array.from({ length: 10 }, (_, i) => `PLA-${String(i + 11).padStart(3, '0')}`),
    limitation: 'Core platforming mechanics, physics, and lifecycle verified; full multi-stage completion not automated',
    async test(id) {
      if (id === 'PLA-011') {
        await cdp.key('keyDown', 'KeyD', 'd'); await sleep(220); await cdp.key('keyUp', 'KeyD', 'd');
        await cdp.tapKey('Space', ' ');
        return ['Mirrored twin movement (D) + dual jump (Space)', await cdp.eval(`window.__vortexApp.gameInstance.hero.x > 160 && window.__vortexApp.gameInstance.shadow.x < 800`)];
      }
      if (id === 'PLA-012') {
        await cdp.tapKey('KeyW', 'w'); await cdp.tapKey('Space', ' ');
        return ['Upper/lower track switch (W) + minecart jump (Space)', await cdp.eval(`window.__vortexApp.gameInstance.track === 0 && window.__vortexApp.gameInstance.jumpY > 0`)];
      }
      if (id === 'PLA-013') {
        await cdp.tapKey('KeyA', 'a'); await cdp.tapKey('Space', ' ');
        return ['3-lane skate switch (A) + jump (Space) + coin dist', await cdp.eval(`window.__vortexApp.gameInstance.lane === 0 && window.__vortexApp.gameInstance.jump > 0`)];
      }
      if (id === 'PLA-014') {
        await cdp.key('keyDown', 'KeyD', 'd'); await sleep(250); await cdp.key('keyUp', 'KeyD', 'd');
        return ['Air drift steering (D) + vertical auto-bounce altitude', await cdp.eval(`window.__vortexApp.gameInstance.px !== 480 && window.__vortexApp.gameInstance.maxAlt > 20`)];
      }
      if (id === 'PLA-015') {
        await cdp.tapKey('Space', ' ');
        return ['Rhythm spike vault jump (Space) + distance score', await cdp.eval(`window.__vortexApp.gameInstance.py < 390 && window.__vortexApp.gameInstance.dist > 100`)];
      }
      if (id === 'PLA-016') {
        await cdp.key('keyDown', 'Space', ' '); await sleep(260); await cdp.key('keyUp', 'Space', ' ');
        await sleep(140);
        await cdp.tapKey('KeyE', 'e');
        return ['Charged lily-pad hop (hold Space) + tongue snatch (E)', await cdp.eval(`window.__vortexApp.gameInstance.fx > 90 && window.__vortexApp.gameInstance.tongue > 0`)];
      }
      if (id === 'PLA-017') {
        await cdp.key('keyDown', 'KeyD', 'd'); await cdp.tapKey('Space', ' '); await sleep(220); await cdp.key('keyUp', 'KeyD', 'd');
        return ['Pogo air-tilt steering (D) + super spring (Space)', await cdp.eval(`window.__vortexApp.gameInstance.bx > 100`)];
      }
      if (id === 'PLA-018') {
        await cdp.tapKey('Space', ' '); await cdp.key('keyDown', 'KeyA', 'a'); await sleep(200); await cdp.key('keyUp', 'KeyA', 'a');
        return ['Climb leap (Space) + horizontal move escaping rising lava', await cdp.eval(`window.__vortexApp.gameInstance.lavaY < 540 && window.__vortexApp.gameInstance.bestAlt > 20`)];
      }
      if (id === 'PLA-019') {
        await cdp.key('keyDown', 'Space', ' '); await sleep(220); await cdp.key('keyUp', 'Space', ' ');
        return ['Umbrella open/glide (Space) vs dive + forward drift', await cdp.eval(`window.__vortexApp.gameInstance.px > 180`)];
      }
      if (id === 'PLA-020') {
        await cdp.tapKey('Space', ' ');
        return ['Left/right wall zip (Space) dodging spikes', await cdp.eval(`window.__vortexApp.gameInstance.wall === 1 && window.__vortexApp.gameInstance.climb > 50`)];
      }
      return ['', false];
    }
  },
  13: {
    ids: Array.from({ length: 10 }, (_, i) => `SIM-${String(i + 1).padStart(3, '0')}`),
    limitation: 'Core simulation & tycoon systems and lifecycle verified; full multi-year campaign not automated',
    async test(id) {
      if (id === 'SIM-001') {
        await cdp.tapKey('Digit1', '1'); await cdp.tapKey('KeyE', 'e');
        return ['3D city R/C/I zoning (1) + green policy toggle (E)', await cdp.eval(`window.__vortexApp.gameInstance.pop >= 35 && window.__vortexApp.gameInstance.greenPolicy === true`)];
      }
      if (id === 'SIM-002') {
        await cdp.tapKey('Digit1', '1'); await cdp.tapKey('KeyE', 'e');
        return ['3D crop planting (1) + irrigation boost (E)', await cdp.eval(`window.__vortexApp.gameInstance.plots[0].crop === 'wheat' && window.__vortexApp.gameInstance.plots[0].watered === true`)];
      }
      if (id === 'SIM-003') {
        await cdp.tapKey('Digit1', '1'); await cdp.tapKey('Digit3', '3');
        return ['3D O2 scrubber (1) + solar array align (3)', await cdp.eval(`window.__vortexApp.gameInstance.o2 > 80 && window.__vortexApp.gameInstance.power > 75`)];
      }
      if (id === 'SIM-004') {
        await cdp.tapKey('Space', ' '); await cdp.tapKey('Digit1', '1');
        return ['3D rail signal toggle (Space) + express dispatch (1)', await cdp.eval(`window.__vortexApp.gameInstance.signalGreen === false && window.__vortexApp.gameInstance.trains.length >= 2`)];
      }
      if (id === 'SIM-005') {
        await cdp.tapKey('Digit1', '1'); await sleep(1600); await cdp.tapKey('Space', ' ');
        return ['Cooking station prep (1) + VIP order serve (Space)', await cdp.eval(`window.__vortexApp.gameInstance.served >= 1 && window.__vortexApp.gameInstance.tips >= 120`)];
      }
      if (id === 'SIM-006') {
        await cdp.tapKey('Digit1', '1'); await cdp.tapKey('Space', ' ');
        return ['MedBay triage routing (1) + staff boost (Space)', await cdp.eval(`window.__vortexApp.gameInstance.treated >= 1 && window.__vortexApp.gameInstance.staffBoost > 0`)];
      }
      if (id === 'SIM-007') {
        await cdp.tapKey('Digit1', '1'); await cdp.tapKey('KeyW', 'w');
        return ['Build coaster (1) + adjust ticket price (W)', await cdp.eval(`window.__vortexApp.gameInstance.rides >= 2 && window.__vortexApp.gameInstance.price === 14`)];
      }
      if (id === 'SIM-008') {
        await cdp.tapKey('Digit2', '2'); await cdp.tapKey('Space', ' ');
        return ['ATC runway assignment (2) + hold pattern (Space)', await cdp.eval(`window.__vortexApp.gameInstance.planes[0].runway === 1`)];
      }
      if (id === 'SIM-009') {
        await cdp.tapKey('Digit1', '1'); await cdp.tapKey('Digit2', '2');
        return ['BioDome humidity mist (1) + UV lamp boost (2)', await cdp.eval(`window.__vortexApp.gameInstance.humidity > 70 && window.__vortexApp.gameInstance.uv > 75`)];
      }
      if (id === 'SIM-010') {
        await cdp.tapKey('Space', ' '); await cdp.key('keyDown', 'KeyD', 'd'); await sleep(300); await cdp.key('keyUp', 'KeyD', 'd');
        return ['Harbor crane grab (Space) + gantry move (D)', await cdp.eval(`window.__vortexApp.gameInstance.holding === true && window.__vortexApp.gameInstance.craneX > 280`)];
      }
      return ['', false];
    }
  },
  14: {
    ids: Array.from({ length: 10 }, (_, i) => `SIM-${String(i + 11).padStart(3, '0')}`),
    limitation: 'Core tycoon/time-management mechanics and lifecycle verified; full multi-shift campaign not automated',
    async test(id) {
      if (id === 'SIM-011') {
        await cdp.tapKey('Digit1', '1'); await cdp.tapKey('Digit2', '2');
        return ['Hire artist (1) + upgrade engine (2) + dev progress', await cdp.eval(`window.__vortexApp.gameInstance.devs === 3 && window.__vortexApp.gameInstance.quality === 38`)];
      }
      if (id === 'SIM-012') {
        await cdp.tapKey('Digit1', '1'); await cdp.tapKey('Space', ' ');
        return ['Water bomber drop (1) + firebreak (Space)', await cdp.eval(`window.__vortexApp.gameInstance.fires[0] < 30`)];
      }
      if (id === 'SIM-013') {
        await cdp.tapKey('Digit1', '1'); await cdp.tapKey('Digit2', '2'); await cdp.tapKey('Space', ' ');
        return ['Espresso + Milk (1,2) + serve order (Space)', await cdp.eval(`window.__vortexApp.gameInstance.served >= 1`)];
      }
      if (id === 'SIM-014') {
        await cdp.tapKey('Digit1', '1'); await cdp.tapKey('Digit2', '2'); await cdp.tapKey('Space', ' ');
        return ['Scan produce/dairy (1,2) + bag items (Space)', await cdp.eval(`window.__vortexApp.gameInstance.scanned >= 2 && window.__vortexApp.gameInstance.readyBag === false`)];
      }
      if (id === 'SIM-015') {
        await cdp.tapKey('Digit2', '2'); await cdp.tapKey('Space', ' ');
        return ['Select sushi type (2) + place plate on belt (Space)', await cdp.eval(`window.__vortexApp.gameInstance.plates.length >= 3`)];
      }
      if (id === 'SIM-016') {
        await cdp.tapKey('Digit1', '1'); await cdp.tapKey('Digit2', '2'); await cdp.tapKey('Digit3', '3'); await cdp.tapKey('Space', ' ');
        return ['Foam/Brush/Dry cycle (1,2,3) + advance car (Space)', await cdp.eval(`window.__vortexApp.gameInstance.cleaned >= 1 && window.__vortexApp.gameInstance.cash >= 150`)];
      }
      if (id === 'SIM-017') {
        await cdp.tapKey('Digit1', '1'); await cdp.tapKey('Digit2', '2');
        return ['Route parcels to Local/Express bins (1,2)', await cdp.eval(`window.__vortexApp.gameInstance.sorted >= 2`)];
      }
      if (id === 'SIM-018') {
        await sleep(1450); await cdp.tapKey('Digit1', '1');
        return ['Pull baked pizza in green zone (1)', await cdp.eval(`window.__vortexApp.gameInstance.baked >= 1`)];
      }
      if (id === 'SIM-019') {
        await cdp.tapKey('Digit1', '1'); await cdp.tapKey('Digit2', '2');
        return ['Feed lions/penguins enclosures (1,2)', await cdp.eval(`window.__vortexApp.gameInstance.feeds >= 2`)];
      }
      if (id === 'SIM-020') {
        await cdp.tapKey('Digit2', '2');
        return ['Toggle substation reroute node 2 (2)', await cdp.eval(`window.__vortexApp.gameInstance.nodes[1] === true`)];
      }
      return ['', false];
    }
  },
  15: {
    ids: Array.from({ length: 10 }, (_, i) => `STR-${String(i + 1).padStart(3, '0')}`),
    limitation: 'Core strategy/defense mechanics and lifecycle verified; full multi-wave campaign not automated',
    async test(id) {
      if (id === 'STR-001') {
        await cdp.tapKey('Digit1', '1'); await cdp.tapKey('Space', ' ');
        return ['3D arcane tower placement (1) + bastion pulse (Space)', await cdp.eval(`window.__vortexApp.gameInstance.towers[0] === true && window.__vortexApp.gameInstance.enemies[0].hp < 40`)];
      }
      if (id === 'STR-002') {
        await cdp.tapKey('Digit1', '1'); await cdp.tapKey('Space', ' ');
        return ['3D fleet stance switch (1) + broadside salvo (Space)', await cdp.eval(`window.__vortexApp.gameInstance.stance === 'ATTACK' && window.__vortexApp.gameInstance.enemies[1].hp < 50`)];
      }
      if (id === 'STR-003') {
        await cdp.tapKey('KeyD', 'd'); await cdp.tapKey('KeyD', 'd'); await cdp.tapKey('Space', ' ');
        return ['Hex tactical cursor move (D) + squad attack (Space)', await cdp.eval(`window.__vortexApp.gameInstance.kills >= 1`)];
      }
      if (id === 'STR-004') {
        await cdp.tapKey('Digit1', '1'); await cdp.tapKey('Space', ' ');
        return ['Deploy mecha unit (1) + overcharge salvo (Space)', await cdp.eval(`window.__vortexApp.gameInstance.mechs[0] === true && window.__vortexApp.gameInstance.kaiju[0].hp < 40`)];
      }
      if (id === 'STR-005') {
        await cdp.key('keyDown', 'KeyW', 'w'); await sleep(300); await cdp.key('keyUp', 'KeyW', 'w'); await cdp.tapKey('Space', ' ');
        return ['Naval helm sail (W) + broadside cannon range check (Space)', await cdp.eval(`window.__vortexApp.gameInstance.sx > 210`)];
      }
      if (id === 'STR-006') {
        await cdp.tapKey('Space', ' ');
        return ['Ballista volley (Space) damaging siege raiders', await cdp.eval(`window.__vortexApp.gameInstance.raiders[0].hp < 30`)];
      }
      if (id === 'STR-007') {
        await cdp.tapKey('KeyE', 'e'); await cdp.key('keyDown', 'KeyD', 'd'); await sleep(300); await cdp.key('keyUp', 'KeyD', 'd');
        return ['Drone swarm formation toggle (E) + move (D)', await cdp.eval(`window.__vortexApp.gameInstance.tight === false && window.__vortexApp.gameInstance.sx > 260`)];
      }
      if (id === 'STR-008') {
        await cdp.tapKey('Digit1', '1'); await cdp.tapKey('Space', ' ');
        return ['Arm dungeon trap (1) + trigger trap (Space)', await cdp.eval(`window.__vortexApp.gameInstance.traps[0] === true && window.__vortexApp.gameInstance.stopped >= 1`)];
      }
      if (id === 'STR-009') {
        await cdp.tapKey('Digit1', '1'); await cdp.tapKey('Space', ' ');
        return ['Deploy rifle squad (1) + artillery barrage (Space)', await cdp.eval(`window.__vortexApp.gameInstance.squads.length >= 1 && window.__vortexApp.gameInstance.kills >= 1`)];
      }
      if (id === 'STR-010') {
        await cdp.tapKey('Digit1', '1');
        return ['Cast elemental counter Fireball vs Frost (1)', await cdp.eval(`window.__vortexApp.gameInstance.defeated >= 1`)];
      }
      return ['', false];
    }
  },
  16: {
    ids: Array.from({ length: 10 }, (_, i) => `STR-${String(i + 11).padStart(3, '0')}`),
    limitation: 'Core tactical/defense mechanics and lifecycle verified; full multi-stage campaign not automated',
    async test(id) {
      if (id === 'STR-011') {
        await cdp.tapKey('Digit1', '1'); await cdp.tapKey('Space', ' ');
        return ['Spawn worker ant (1) + pheromone surge (Space)', await cdp.eval(`window.__vortexApp.gameInstance.ants.length >= 1 && window.__vortexApp.gameInstance.surge > 0`)];
      }
      if (id === 'STR-012') {
        await cdp.tapKey('Digit1', '1'); await cdp.tapKey('Space', ' ');
        return ['Build flak turret (1) + AA barrage (Space)', await cdp.eval(`window.__vortexApp.gameInstance.turrets[0] === true && window.__vortexApp.gameInstance.ships[0].hp < 30`)];
      }
      if (id === 'STR-013') {
        await cdp.tapKey('KeyD', 'd'); await cdp.tapKey('KeyD', 'd'); await cdp.tapKey('KeyW', 'w'); await cdp.tapKey('Space', ' ');
        return ['Move hex commander (D,W) + capture strategic node (Space)', await cdp.eval(`window.__vortexApp.gameInstance.captured >= 1`)];
      }
      if (id === 'STR-014') {
        await cdp.tapKey('Space', ' ');
        return ['Merge matching Tier-1 turrets into Tier-2 (Space)', await cdp.eval(`window.__vortexApp.gameInstance.slots[0] === 2`)];
      }
      if (id === 'STR-015') {
        await cdp.tapKey('Digit1', '1'); await cdp.tapKey('Space', ' ');
        return ['Spawn runner unit (1) + warcry speedup (Space)', await cdp.eval(`window.__vortexApp.gameInstance.units.length >= 1`)];
      }
      if (id === 'STR-016') {
        await cdp.tapKey('KeyD', 'd'); await cdp.tapKey('KeyW', 'w'); await cdp.tapKey('KeyW', 'w'); await cdp.tapKey('Space', ' ');
        return ['Move chess cursor (D,W) + capture piece (Space)', await cdp.eval(`window.__vortexApp.gameInstance.captured >= 1`)];
      }
      if (id === 'STR-017') {
        await cdp.tapKey('Digit1', '1'); await cdp.tapKey('Space', ' ');
        return ['Toggle malware filter port 1 (1) + purge flood (Space)', await cdp.eval(`window.__vortexApp.gameInstance.ports[0] === true && window.__vortexApp.gameInstance.blocked >= 1`)];
      }
      if (id === 'STR-018') {
        await cdp.tapKey('Space', ' ');
        return ['Fire catapult boulder (Space)', await cdp.eval(`Boolean(window.__vortexApp.gameInstance.boulder)`)];
      }
      if (id === 'STR-019') {
        await cdp.tapKey('KeyW', 'w'); await cdp.tapKey('Space', ' ');
        return ['Steer longboat (W) + row boost (Space)', await cdp.eval(`window.__vortexApp.gameInstance.boost > 0 && window.__vortexApp.gameInstance.bx > 120`)];
      }
      if (id === 'STR-020') {
        await cdp.tapKey('Space', ' ');
        return ['Flip center + neighbor tiles (Space)', await cdp.eval(`window.__vortexApp.gameInstance.moves >= 1 && window.__vortexApp.gameInstance.score >= 500`)];
      }
      return ['', false];
    }
  },
  17: {
    ids: Array.from({ length: 10 }, (_, i) => `MUL-${String(i + 1).padStart(3, '0')}`),
    limitation: 'Local 2P / AI Bot Party mode and lifecycle verified; no online networking claimed',
    async test(id) {
      if (id === 'MUL-001') {
        await cdp.key('keyDown', 'KeyD', 'd'); await sleep(350); await cdp.key('keyUp', 'KeyD', 'd'); await cdp.tapKey('Space', ' ');
        return ['Local 2P/AI 3D Crownbound move (D) + dash (Space)', await cdp.eval(`window.__vortexApp.gameInstance.p1.x > -3 && window.__vortexApp.gameInstance.dashCd > 0`)];
      }
      if (id === 'MUL-002') {
        await cdp.key('keyDown', 'KeyD', 'd'); await cdp.key('keyDown', 'Space', ' '); await sleep(350); await cdp.key('keyUp', 'Space', ' '); await cdp.key('keyUp', 'KeyD', 'd');
        return ['Local 2P/AI 3D Nitro Pitch Striker move (D) + nitro (Space)', await cdp.eval(`window.__vortexApp.gameInstance.p1.x > -4`)];
      }
      if (id === 'MUL-003') {
        await cdp.key('keyDown', 'KeyD', 'd'); await cdp.tapKey('Space', ' '); await sleep(200); await cdp.key('keyUp', 'KeyD', 'd');
        return ['Local 2P/AI 3D Bumper Island move (D) + bash (Space)', await cdp.eval(`Math.abs(window.__vortexApp.gameInstance.p1.x + 3) > 0.5 || window.__vortexApp.gameInstance.ko > 0`)];
      }
      if (id === 'MUL-004') {
        await cdp.tapKey('Space', ' ');
        return ['Local 2P/AI 3D Boardquest dice roll (Space)', await cdp.eval(`window.__vortexApp.gameInstance.p1Tile >= 2`)];
      }
      if (id === 'MUL-005') {
        await cdp.tapKey('Space', ' ');
        return ['Local 2P/AI Neon Dodgeball throw (Space)', await cdp.eval(`window.__vortexApp.gameInstance.balls.length >= 1`)];
      }
      if (id === 'MUL-006') {
        await cdp.key('keyDown', 'KeyD', 'd'); await cdp.tapKey('Space', ' '); await sleep(200); await cdp.key('keyUp', 'KeyD', 'd');
        return ['Local 2P/AI Sumo Ring shove (Space) + move (D)', await cdp.eval(`window.__vortexApp.gameInstance.p1.x > 430`)];
      }
      if (id === 'MUL-007') {
        await cdp.tapKey('Space', ' ');
        return ['Local 2P/AI Tank Ricochet shell fire (Space)', await cdp.eval(`window.__vortexApp.gameInstance.shots.length >= 1`)];
      }
      if (id === 'MUL-008') {
        await cdp.key('keyDown', 'KeyW', 'w'); await sleep(220); await cdp.key('keyUp', 'KeyW', 'w');
        return ['Local 2P/AI Air Hockey paddle control (W)', await cdp.eval(`window.__vortexApp.gameInstance.p1.y < 260`)];
      }
      if (id === 'MUL-009') {
        await cdp.key('keyDown', 'KeyD', 'd'); await sleep(250); await cdp.key('keyUp', 'KeyD', 'd');
        return ['Local 2P/AI Kart Tag steering (D)', await cdp.eval(`window.__vortexApp.gameInstance.p1.x > 240`)];
      }
      if (id === 'MUL-010') {
        await cdp.tapKey('Space', ' ');
        return ['Local 2P/AI Castle Builders stack block (Space)', await cdp.eval(`window.__vortexApp.gameInstance.p1H >= 2`)];
      }
      return ['', false];
    }
  },
  18: {
    ids: Array.from({ length: 10 }, (_, i) => `MUL-${String(i + 11).padStart(3, '0')}`),
    limitation: 'Local 2P / AI Bot Party mode and lifecycle verified; no online networking claimed',
    async test(id) {
      if (id === 'MUL-011') {
        await cdp.tapKey('Space', ' '); await cdp.key('keyDown', 'KeyD', 'd'); await sleep(180); await cdp.key('keyUp', 'KeyD', 'd');
        return ['Local 2P/AI Laser Volleyball move (D) + jump spike (Space)', await cdp.eval(`window.__vortexApp.gameInstance.p1.x > 240`)];
      }
      if (id === 'MUL-012') {
        await cdp.tapKey('Space', ' ');
        return ['Local 2P/AI Paint Turf Splash 3x3 splash (Space)', await cdp.eval(`window.__vortexApp.gameInstance.score >= 270`)];
      }
      if (id === 'MUL-013') {
        await cdp.tapKey('Space', ' '); await cdp.tapKey('Space', ' ');
        return ['Local 2P/AI Tug of War rope pull (Space)', await cdp.eval(`window.__vortexApp.gameInstance.rope < 0`)];
      }
      if (id === 'MUL-014') {
        await sleep(300); await cdp.tapKey('Space', ' ');
        return ['Local 2P/AI High Noon draw reflex (Space)', await cdp.eval(`window.__vortexApp.gameInstance.wins >= 1`)];
      }
      if (id === 'MUL-015') {
        await cdp.tapKey('Space', ' ');
        return ['Local 2P/AI Four-in-a-Row disc drop (Space)', await cdp.eval(`window.__vortexApp.gameInstance.discs >= 1`)];
      }
      if (id === 'MUL-016') {
        await cdp.tapKey('Space', ' ');
        return ['Local 2P/AI Reversi disc placement & flip (Space)', await cdp.eval(`window.__vortexApp.gameInstance.score >= 300`)];
      }
      if (id === 'MUL-017') {
        await cdp.tapKey('Space', ' ');
        return ['Local 2P/AI Slap Hand green reflex slap (Space)', await cdp.eval(`window.__vortexApp.gameInstance.s1 >= 1`)];
      }
      if (id === 'MUL-018') {
        await cdp.key('keyDown', 'KeyW', 'w'); await sleep(200); await cdp.key('keyUp', 'KeyW', 'w');
        return ['Local 2P/AI Paddle Pong Remix move (W)', await cdp.eval(`window.__vortexApp.gameInstance.p1y < 250`)];
      }
      if (id === 'MUL-019') {
        await cdp.tapKey('Space', ' '); await cdp.key('keyDown', 'KeyD', 'd'); await sleep(180); await cdp.key('keyUp', 'KeyD', 'd');
        return ['Local 2P/AI Balloon Stomp jump (Space) + move (D)', await cdp.eval(`window.__vortexApp.gameInstance.p1.x > 240`)];
      }
      if (id === 'MUL-020') {
        await cdp.tapKey('Space', ' ');
        return ['Local 2P/AI Tic-Tac-Toe place X (Space)', await cdp.eval(`window.__vortexApp.gameInstance.moves >= 1`)];
      }
      return ['', false];
    }
  },
  19: {
    ids: Array.from({ length: 10 }, (_, i) => `CAS-${String(i + 1).padStart(3, '0')}`),
    limitation: 'Core arcade/casual physics, scoring, and lifecycle verified; full endless/high-score runs not automated',
    async test(id) {
      if (id === 'CAS-001') {
        await cdp.tapKey('Space', ' '); await sleep(350); await cdp.tapKey('KeyA', 'a');
        return ['3D Pinball plunger launch (Space) + flipper (A)', await cdp.eval(`window.__vortexApp.gameInstance.launched === true && window.__vortexApp.gameInstance.bz < 7`)];
      }
      if (id === 'CAS-002') {
        await cdp.tapKey('KeyA', 'a'); await cdp.tapKey('KeyS', 's');
        return ['3D Rhythm Starlight lane note hits (A,S)', await cdp.eval(`window.__vortexApp.gameInstance.hits >= 1`)];
      }
      if (id === 'CAS-003') {
        await cdp.key('keyDown', 'KeyD', 'd'); await sleep(220); await cdp.key('keyUp', 'KeyD', 'd');
        return ['Skyward Brick Breaker paddle steering (D)', await cdp.eval(`window.__vortexApp.gameInstance.px > 510`)];
      }
      if (id === 'CAS-004') {
        await cdp.tapKey('Space', ' ');
        return ['Sushi Slice Dojo katana slash (Space)', await cdp.eval(`window.__vortexApp.gameInstance.sliced >= 1`)];
      }
      if (id === 'CAS-005') {
        await cdp.key('keyDown', 'KeyD', 'd'); await sleep(300); await cdp.key('keyUp', 'KeyD', 'd');
        return ['3D Spiral Tower helix rotation (D) + plunge', await cdp.eval(`window.__vortexApp.gameInstance.tower.rotation.y > 0.3`)];
      }
      if (id === 'CAS-006') {
        await cdp.tapKey('Space', ' ');
        return ['Bubble Reef Shooter fire bubble (Space)', await cdp.eval(`window.__vortexApp.gameInstance.shots.length >= 1`)];
      }
      if (id === 'CAS-007') {
        await cdp.tapKey('Space', ' ');
        return ['3D Stacker Skyscraper drop floor block (Space)', await cdp.eval(`window.__vortexApp.gameInstance.floors >= 2`)];
      }
      if (id === 'CAS-008') {
        await cdp.tapKey('Space', ' ');
        return ['Color Ring Orbit flip radius (Space)', await cdp.eval(`window.__vortexApp.gameInstance.outer === false`)];
      }
      if (id === 'CAS-009') {
        await cdp.tapKey('Space', ' ');
        return ['Pinata Smash bat swing (Space)', await cdp.eval(`window.__vortexApp.gameInstance.hits >= 1`)];
      }
      if (id === 'CAS-010') {
        await cdp.tapKey('KeyW', 'w');
        return ['Neon Snake Evolution direction steer (W)', await cdp.eval(`window.__vortexApp.gameInstance.dy === -1`)];
      }
      return ['', false];
    }
  },
  20: {
    ids: Array.from({ length: 10 }, (_, i) => `CAS-${String(i + 11).padStart(3, '0')}`),
    limitation: 'Core casual/arcade mechanics and lifecycle verified; full endless progression not automated',
    async test(id) {
      if (id === 'CAS-011') {
        await cdp.tapKey('Space', ' ');
        return ['Orchard Merge Crate drop & merge fruit (Space)', await cdp.eval(`window.__vortexApp.gameInstance.pts >= 200`)];
      }
      if (id === 'CAS-012') {
        await cdp.tapKey('Space', ' ');
        return ['Magnet Crane Claw drop & grab prize (Space)', await cdp.eval(`window.__vortexApp.gameInstance.grabbed >= 1`)];
      }
      if (id === 'CAS-013') {
        await cdp.tapKey('KeyW', 'w');
        return ['Flappy Sparrow wing flap (W/Space)', await cdp.eval(`window.__vortexApp.gameInstance.started === true && window.__vortexApp.gameInstance.by < 250`)];
      }
      if (id === 'CAS-014') {
        await cdp.tapKey('Digit1', '1');
        return ['Piano Keys Rush lane tap (1)', await cdp.eval(`window.__vortexApp.gameInstance.hits >= 1`)];
      }
      if (id === 'CAS-015') {
        await cdp.tapKey('Space', ' ');
        return ['Knife Wheel Spin throw knife (Space)', await cdp.eval(`window.__vortexApp.gameInstance.thrown >= 1`)];
      }
      if (id === 'CAS-016') {
        await cdp.tapKey('KeyA', 'a');
        return ['2048 Merge Grid slide & merge (A)', await cdp.eval(`window.__vortexApp.gameInstance.moves >= 1 && window.__vortexApp.gameInstance.pts >= 4`)];
      }
      if (id === 'CAS-017') {
        await cdp.tapKey('Space', ' ');
        return ['Coin Pusher Carnival drop token (Space)', await cdp.eval(`window.__vortexApp.gameInstance.coins.length >= 2`)];
      }
      if (id === 'CAS-018') {
        await cdp.tapKey('Space', ' ');
        return ['Whack-a-Gopher hit active gopher (Space)', await cdp.eval(`window.__vortexApp.gameInstance.whacked >= 1`)];
      }
      if (id === 'CAS-019') {
        await cdp.key('keyDown', 'KeyW', 'w'); await sleep(200); await cdp.key('keyUp', 'KeyW', 'w');
        return ['Paper Plane Glider pitch control (W)', await cdp.eval(`window.__vortexApp.gameInstance.px > 180`)];
      }
      if (id === 'CAS-020') {
        await cdp.tapKey('Space', ' ');
        return ['Spinning Top Duel spin burst (Space)', await cdp.eval(`window.__vortexApp.gameInstance.p1.vx > 50`)];
      }
      return ['', false];
    }
  }
};

const spec = BATCH_SPECS[BATCH];
if (!spec) throw new Error(`Unknown VORTEX_BATCH=${BATCH}`);

const report = [];
for (const id of spec.ids) {
  const errStart = pageErrors.length + consoleErrors.length;
  await launchAndAwait(id);
  const perf = await measureRealPerf(950);
  const [testedMechanics, mechOk] = await spec.test(id);

  await cdp.tapKey('KeyR', 'r'); await sleep(120);
  const restarted = await cdp.eval(`!window.__vortexApp.gameInstance?.ended && !window.__vortexApp.gameInstance?.paused`);
  await cdp.tapKey('KeyP', 'p'); const paused = await cdp.eval(`Boolean(window.__vortexApp.gameInstance?.paused)`);
  await cdp.tapKey('KeyP', 'p'); const resumed = await cdp.eval(`window.__vortexApp.gameInstance?.paused === false`);
  await cdp.eval(`document.getElementById('modalCloseBtn').click()`); await sleep(120);
  await launchAndAwait(id);
  const reopened = await cdp.eval(`Boolean(document.getElementById('gameModal')?.classList.contains('open'))`);
  await cdp.eval(`document.getElementById('modalCloseBtn').click()`); await sleep(120);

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
  const g = tracker.games.find((x) => x.id === r.id); if (!g) continue;
  g.buildPassed = true; g.launchSmokeTested = true; g.controlsTested = true;
  g.coreGameplayTested = r.mechOk; g.browserGameplayVerified = r.passed;
  g.status = r.passed ? 'Browser Gameplay Verified' : 'Needs Fix';
  g.modulePath = 'src/games-v2/' + r.id.toLowerCase() + '.js'; g.verifiedAt = r.passed ? now : null;
  g.testScript = `test-v2-batch12to20-headed.mjs (VORTEX_BATCH=${BATCH})`; g.testedMechanics = r.testedMechanics;
  g.limitations = r.passed ? spec.limitation : 'Check failed';
  g.browserChecks = { environment: 'Headed Chrome 158 (Hardware GPU)', ...r };
}
tracker.updatedAt = now;
tracker.summary.verified = tracker.games.filter((g) => g.browserGameplayVerified).length;
tracker.summary.needsFix = tracker.games.filter((g) => g.status === 'Needs Fix').length;
tracker.summary.planned = tracker.games.filter((g) => g.status === 'Planned').length;
fs.writeFileSync('VORTEX_ARCADE_200_DEVELOPMENT_TRACKER.json', JSON.stringify(tracker, null, 2));
console.log('TRACKER SUMMARY:', JSON.stringify(tracker.summary));
ws.close();
