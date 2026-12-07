import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawSky, drawOrb, drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

const LEFT_WALL = 160;
const RIGHT_WALL = 800;
const R = 20;
const COL_SPACING = R * 2; // 40
const ROW_SPACING = Math.round(R * Math.sqrt(3) * 100) / 100; // 34.64
const EVEN_COLS = 16;
const ODD_COLS = 15;
const CANNON_X = 480;
const CANNON_Y = 468;
const DANGER_Y = 428;
const MIN_ANG = -2.75;
const MAX_ANG = -0.39;
const SWAP_BTN_X = 368;
const SWAP_BTN_Y = 492;
const SWAP_BTN_R = 28; // 56px diameter tap target
const SPRITE_R = 20;
const SPRITE_PAD = 18;
const SPRITE_SIZE = (SPRITE_R + SPRITE_PAD) * 2;
const SPRITE_CENTER = SPRITE_SIZE * 0.5;
const RAINBOW_BINS = 24;
const bubbleSpriteCache = new Map();

const PALETTE = [
  { name: 'Coral',   hi: '#fecaca', mid: '#ef4444', edge: '#991b1b', glyph: 'ring' },
  { name: 'Lagoon',  hi: '#e0f2fe', mid: '#38bdf8', edge: '#0369a1', glyph: 'crescent' },
  { name: 'Sun',     hi: '#fef9c3', mid: '#facc15', edge: '#a16207', glyph: 'diamond' },
  { name: 'Kelp',    hi: '#dcfce7', mid: '#22c55e', edge: '#15803d', glyph: 'leaf' },
  { name: 'Shell',   hi: '#f3e8ff', mid: '#a855f7', edge: '#6b21a8', glyph: 'spiral' },
  { name: 'Star',    hi: '#ffedd5', mid: '#f97316', edge: '#c2410c', glyph: 'star' },
  { name: 'Gem',     hi: '#fce7f3', mid: '#ec4899', edge: '#9d174d', glyph: 'hex' },
];

const HEX_DIRS_EVEN = [[-1, -1], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 0]];
const HEX_DIRS_ODD  = [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0], [1, 1]];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class BubbleReefShooter extends BaseCanvas2DGame {
  getControls() {
    return 'A/D or Drag/Hover: Aim • Space/Up/Tap: Fire • E/Shift/Tab or Tap Next: Swap • P: Pause';
  }

  setupWorld() {
    const lvl = Math.max(1, Math.min(30, this.level || 1));
    this.lvl = lvl;
    this.t = 0;
    this.ang = -Math.PI / 2;
    this.combo = 1;
    this.maxCombo = 1;
    this.bombCharge = 0;
    this.shotsFired = 0;
    this.totalPopped = 0;
    this.lastReportedScore = -1;
    this.activeShot = null;
    this.fallingBubbles = [];
    this.dangerPulse = 0;
    this.inDanger = false;

    // Input state tracking for pointer/touch
    this.prevPointerDown = false;
    this.pointerAction = null;
    this.lastHoverX = -1;
    this.lastHoverY = -1;

    // Level-scaled parameters (1..30)
    this.colorCount = lvl <= 5 ? 4 : (lvl <= 12 ? 5 : (lvl <= 22 ? 6 : 7));
    this.shotSpeed = 760 + ((lvl - 1) / 29) * 160;
    this.aimMaxLen = lvl <= 20 ? 960 : Math.max(380, 560 - (lvl - 20) * 16);
    this.dropEvery = Math.max(4, 8 - Math.floor(lvl / 6));
    this.shotsUntilDrop = this.dropEvery;
    this.tideSpeed = lvl >= 15 ? (lvl - 14) * 0.14 : 0;
    this.ceilingY = lvl <= 20 ? 64 : 64 + Math.min(10, lvl - 20);

    // Pooled ambient micro-bubbles
    this.ambientBubbles = Array.from({ length: 28 }, (_, i) => ({
      x: LEFT_WALL + 14 + ((i * 97) % (RIGHT_WALL - LEFT_WALL - 28)),
      y: 80 + ((i * 53) % 390),
      r: 1.5 + (i % 4) * 1.1,
      spd: 14 + (i % 5) * 6,
      phase: i * 0.8,
    }));

    // Build deterministic hex grid
    this.grid = [];
    const rng = mulberry32(lvl * 7919 + 137);
    const initRows = Math.min(10, 4 + Math.floor((lvl - 1) / 4));
    // Ensure initial bottom stays safely above danger line (>= 105 px headroom)
    const maxSafeRows = Math.floor((DANGER_Y - 115 - this.ceilingY - R) / ROW_SPACING) + 1;
    const rowsToBuild = Math.min(initRows, Math.max(4, maxSafeRows));

    for (let r = 0; r < rowsToBuild; r++) {
      const cols = this.colsInRow(r);
      const rowArr = new Array(cols).fill(null);
      for (let c = 0; c < cols; c++) {
        // Carve arch/gap patterns on lower rows for visual & tactical variety
        if (r >= 2 && lvl >= 3) {
          const centerDist = Math.abs(c - (cols - 1) / 2);
          if (r === rowsToBuild - 1 && centerDist < 2.2 && rng() < 0.65) continue;
          if (r >= 3 && rng() < 0.12) continue;
        }

        let type = 'normal';
        let hp = 1;
        let color = Math.floor(rng() * this.colorCount);

        // Cluster-friendly color bias with neighbor
        if (c > 0 && rowArr[c - 1] && rowArr[c - 1].type === 'normal' && rng() < 0.42) {
          color = rowArr[c - 1].color;
        }

        if (lvl >= 16 && r >= 1 && r < rowsToBuild - 1 && rng() < Math.min(0.11, 0.04 + (lvl - 15) * 0.005)) {
          type = 'stone';
          hp = 2;
          color = -1;
        } else if (lvl >= 7 && r >= 1 && rng() < Math.min(0.16, 0.06 + (lvl - 6) * 0.006)) {
          type = 'clam';
          hp = 2;
        } else if (lvl >= 4 && rng() < 0.045) {
          type = 'rainbow';
          color = -1;
        }

        rowArr[c] = { type, color, hp, phase: rng() * Math.PI * 2 };
      }
      this.grid.push(rowArr);
    }

    // Guarantee at least 6 clearable bubbles exist
    if (this.countClearable() < 6) {
      for (let c = 2; c < 12; c++) {
        if (!this.grid[0][c]) {
          this.grid[0][c] = { type: 'normal', color: c % this.colorCount, hp: 1, phase: c * 0.5 };
        }
      }
    }

    this.initialClearable = this.countClearable();
    this.parShots = Math.max(8, Math.ceil(this.initialClearable * 0.65));

    this.currentBubble = this.pickNextBubble(rng);
    this.nextBubble = this.pickNextBubble(rng);
    this.reportScore(0);
  }

  colsInRow(r) {
    return r % 2 === 0 ? EVEN_COLS : ODD_COLS;
  }

  cellToXY(r, c) {
    const x = LEFT_WALL + R + (r % 2 === 1 ? R : 0) + c * COL_SPACING;
    const y = this.ceilingY + R + r * ROW_SPACING;
    return { x, y };
  }

  getNeighbors(r, c) {
    const dirs = r % 2 === 0 ? HEX_DIRS_EVEN : HEX_DIRS_ODD;
    const out = [];
    for (let i = 0; i < dirs.length; i++) {
      const nr = r + dirs[i][0];
      const nc = c + dirs[i][1];
      if (nr >= 0 && nc >= 0 && nc < this.colsInRow(nr)) {
        out.push([nr, nc]);
      }
    }
    return out;
  }

  ensureRow(r) {
    while (this.grid.length <= r) {
      this.grid.push(new Array(this.colsInRow(this.grid.length)).fill(null));
    }
  }

  getRemainingColors() {
    const set = new Set();
    for (let r = 0; r < this.grid.length; r++) {
      const row = this.grid[r];
      for (let c = 0; c < row.length; c++) {
        const cell = row[c];
        if (cell && cell.color >= 0) set.add(cell.color);
      }
    }
    return Array.from(set);
  }

  countClearable() {
    let count = 0;
    for (let r = 0; r < this.grid.length; r++) {
      const row = this.grid[r];
      for (let c = 0; c < row.length; c++) {
        const cell = row[c];
        if (cell && cell.type !== 'stone') count++;
      }
    }
    return count;
  }

  pickNextBubble(rng = Math.random) {
    const avail = this.getRemainingColors();
    const color = avail.length > 0
      ? avail[Math.floor(rng() * avail.length)]
      : Math.floor(rng() * this.colorCount);
    if (this.lvl >= 5 && rng() < 0.05) {
      return { type: 'rainbow', color: -1 };
    }
    return { type: 'normal', color };
  }

  refreshQueueColors() {
    const avail = this.getRemainingColors();
    if (avail.length === 0) return;
    if (this.currentBubble && this.currentBubble.type === 'normal' && !avail.includes(this.currentBubble.color)) {
      this.currentBubble.color = avail[Math.floor(Math.random() * avail.length)];
    }
    if (this.nextBubble && this.nextBubble.type === 'normal' && !avail.includes(this.nextBubble.color)) {
      this.nextBubble.color = avail[Math.floor(Math.random() * avail.length)];
    }
  }

  swapBubbles() {
    if (this.activeShot || this.ended) return;
    const tmp = this.currentBubble;
    this.currentBubble = this.nextBubble;
    this.nextBubble = tmp;
    this.sound?.jump?.();
    this.fx.ring(SWAP_BTN_X, SWAP_BTN_Y, { color: '#38bdf8', maxRadius: 34, life: 0.25 });
  }

  fireBubble() {
    if (this.activeShot || this.ended) return;
    const b = this.currentBubble;
    const muzzleX = CANNON_X + Math.cos(this.ang) * 42;
    const muzzleY = CANNON_Y + Math.sin(this.ang) * 42;
    this.activeShot = {
      x: muzzleX,
      y: muzzleY,
      vx: Math.cos(this.ang) * this.shotSpeed,
      vy: Math.sin(this.ang) * this.shotSpeed,
      type: b.type,
      color: b.color,
    };
    this.shotsFired++;
    this.currentBubble = this.nextBubble;
    this.nextBubble = this.pickNextBubble();

    const col = b.type === 'bomb' ? '#facc15' : (b.type === 'rainbow' ? '#f472b6' : PALETTE[b.color].mid);
    this.sound?.jump?.();
    this.fx.burst(muzzleX, muzzleY, { count: 9, colors: [col, '#ffffff'], speed: 115, life: 0.32 });
  }

  aimToward(px, py) {
    const dx = px - CANNON_X;
    const dy = py - CANNON_Y;
    if (dy > -18) {
      this.ang = dx < 0 ? MIN_ANG : MAX_ANG;
      return;
    }
    const a = Math.atan2(dy, dx);
    this.ang = Math.max(MIN_ANG, Math.min(MAX_ANG, a));
  }

  update(dt) {
    this.t += dt;

    // Ambient rising bubbles
    for (let i = 0; i < this.ambientBubbles.length; i++) {
      const ab = this.ambientBubbles[i];
      ab.y -= ab.spd * dt;
      ab.x += Math.sin(this.t * 1.8 + ab.phase) * 8 * dt;
      if (ab.y < 60) {
        ab.y = 470;
        ab.x = LEFT_WALL + 14 + ((i * 97 + Math.floor(this.t * 17)) % (RIGHT_WALL - LEFT_WALL - 28));
      }
    }

    // Falling detached bubbles
    for (let i = this.fallingBubbles.length - 1; i >= 0; i--) {
      const fb = this.fallingBubbles[i];
      fb.vy += 680 * dt;
      fb.x += fb.vx * dt;
      fb.y += fb.vy * dt;
      fb.rot += fb.vr * dt;
      if (fb.y > 476) {
        const col = fb.color >= 0 ? PALETTE[fb.color].mid : '#94a3b8';
        this.fx.burst(fb.x, 472, { count: 8, colors: [col, '#e0f2fe'], speed: 120, life: 0.35 });
        this.fallingBubbles.splice(i, 1);
      }
    }

    // Gentle tide descent on Lv 15+ once the player has started firing
    if (this.tideSpeed > 0 && this.shotsFired > 0 && !this.activeShot) {
      this.ceilingY += this.tideSpeed * dt;
    }

    // Keyboard aiming & actions
    const dir = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    if (dir !== 0) {
      this.ang = Math.max(MIN_ANG, Math.min(MAX_ANG, this.ang + dir * 1.9 * dt));
    }
    if (this.input.consumePress('KeyE') || this.input.consumePress('ShiftLeft') || this.input.consumePress('ShiftRight') || this.input.consumePress('Tab')) {
      this.swapBubbles();
    }
    if (this.input.consumePress('Space') || this.input.consumePress('ArrowUp') || this.input.consumePress('KeyW')) {
      this.fireBubble();
    }

    // Pointer / Touch aiming & firing
    const ptr = this.input.pointer;
    if (ptr) {
      if (ptr.down && !this.prevPointerDown) {
        if (ptr.y < 58) {
          this.pointerAction = 'hud';
        } else if (
          Math.hypot(ptr.x - SWAP_BTN_X, ptr.y - SWAP_BTN_Y) <= SWAP_BTN_R + 6 ||
          Math.hypot(ptr.x - CANNON_X, ptr.y - CANNON_Y) <= 34
        ) {
          this.pointerAction = 'swap';
          this.swapBubbles();
        } else if (ptr.y <= 525) {
          this.pointerAction = 'aim';
          this.aimToward(ptr.x, ptr.y);
        }
      } else if (ptr.down && this.pointerAction === 'aim') {
        this.aimToward(ptr.x, ptr.y);
      } else if (!ptr.down && this.prevPointerDown) {
        if (this.pointerAction === 'aim' && ptr.y >= 58) {
          this.aimToward(ptr.x, ptr.y);
          this.fireBubble();
        }
        this.pointerAction = null;
      } else if (!ptr.down && (ptr.x !== this.lastHoverX || ptr.y !== this.lastHoverY)) {
        this.lastHoverX = ptr.x;
        this.lastHoverY = ptr.y;
        if (ptr.y >= 58 && ptr.y < 448 && ptr.x >= LEFT_WALL - 30 && ptr.x <= RIGHT_WALL + 30) {
          this.aimToward(ptr.x, ptr.y);
        }
      }
      this.prevPointerDown = ptr.down;
    }

    // Sub-stepped active shot physics
    if (this.activeShot) {
      const s = this.activeShot;
      const dist = Math.hypot(s.vx, s.vy) * dt;
      const steps = Math.max(1, Math.ceil(dist / 6));
      const subDt = dt / steps;
      const trailCol = s.type === 'bomb' ? '#facc15' : (s.type === 'rainbow' ? '#f472b6' : PALETTE[s.color].mid);

      let impacted = false;
      for (let i = 0; i < steps; i++) {
        s.x += s.vx * subDt;
        s.y += s.vy * subDt;

        if (s.x < LEFT_WALL + R) {
          s.x = LEFT_WALL + R + (LEFT_WALL + R - s.x);
          s.vx = Math.abs(s.vx);
          this.fx.burst(LEFT_WALL + 4, s.y, { count: 6, colors: [trailCol, '#ffffff'], speed: 80, life: 0.22 });
        } else if (s.x > RIGHT_WALL - R) {
          s.x = RIGHT_WALL - R - (s.x - (RIGHT_WALL - R));
          s.vx = -Math.abs(s.vx);
          this.fx.burst(RIGHT_WALL - 4, s.y, { count: 6, colors: [trailCol, '#ffffff'], speed: 80, life: 0.22 });
        }

        if (s.y <= this.ceilingY + R) {
          s.y = this.ceilingY + R;
          impacted = true;
          break;
        }

        if (this.checkGridCollision(s.x, s.y)) {
          impacted = true;
          break;
        }
      }

      this.fx.trail(s.x, s.y, { color: trailCol, size: s.type === 'bomb' ? 7 : 5, life: 0.2 });

      if (impacted) {
        this.handleImpact(s);
        this.activeShot = null;
      }
    }

    // Check danger & win/fail conditions
    this.evaluateBoardState(dt);
  }

  checkGridCollision(x, y) {
    const hitDist = R * 1.82;
    for (let r = 0; r < this.grid.length; r++) {
      const row = this.grid[r];
      for (let c = 0; c < row.length; c++) {
        if (!row[c]) continue;
        const pos = this.cellToXY(r, c);
        if (Math.hypot(x - pos.x, y - pos.y) <= hitDist) {
          return true;
        }
      }
    }
    return false;
  }

  findSnapCell(x, y) {
    const approxR = Math.max(0, Math.round((y - this.ceilingY - R) / ROW_SPACING));
    let best = null;
    let bestD = Infinity;

    for (let r = Math.max(0, approxR - 2); r <= approxR + 2; r++) {
      const cols = this.colsInRow(r);
      for (let c = 0; c < cols; c++) {
        if (r < this.grid.length && this.grid[r][c]) continue;
        // Must be at ceiling or adjacent to an existing bubble
        let anchored = r === 0;
        if (!anchored) {
          const nbs = this.getNeighbors(r, c);
          for (let i = 0; i < nbs.length; i++) {
            const [nr, nc] = nbs[i];
            if (nr < this.grid.length && this.grid[nr][nc]) {
              anchored = true;
              break;
            }
          }
        }
        if (!anchored) continue;
        const pos = this.cellToXY(r, c);
        const d = Math.hypot(x - pos.x, y - pos.y);
        if (d < bestD) {
          bestD = d;
          best = [r, c];
        }
      }
    }

    if (!best) {
      // Fallback: nearest empty cell near approxR
      this.ensureRow(approxR);
      const cols = this.colsInRow(approxR);
      for (let c = 0; c < cols; c++) {
        if (!this.grid[approxR][c]) {
          const pos = this.cellToXY(approxR, c);
          const d = Math.hypot(x - pos.x, y - pos.y);
          if (d < bestD) {
            bestD = d;
            best = [approxR, c];
          }
        }
      }
    }
    return best || [0, 0];
  }

  handleImpact(shot) {
    const [sr, sc] = this.findSnapCell(shot.x, shot.y);
    this.ensureRow(sr);
    const snapPos = this.cellToXY(sr, sc);

    if (shot.type === 'bomb') {
      this.detonatePearlBomb(sr, sc, snapPos.x, snapPos.y);
      return;
    }

    // Determine effective match color for rainbow shot
    let matchColor = shot.color;
    if (shot.type === 'rainbow') {
      const nbs = this.getNeighbors(sr, sc);
      for (let i = 0; i < nbs.length; i++) {
        const [nr, nc] = nbs[i];
        const nb = nr < this.grid.length ? this.grid[nr][nc] : null;
        if (nb && nb.color >= 0) {
          matchColor = nb.color;
          break;
        }
      }
      if (matchColor < 0) matchColor = 0;
    }

    this.grid[sr][sc] = {
      type: shot.type === 'rainbow' ? 'rainbow' : 'normal',
      color: shot.type === 'rainbow' ? matchColor : shot.color,
      hp: 1,
      phase: this.t,
    };

    // BFS for 3+ connected same-color (or rainbow) bubbles
    const cluster = this.findColorCluster(sr, sc, matchColor);

    if (cluster.length >= 3) {
      let earned = 0;
      const poppedSet = new Set();

      for (let i = 0; i < cluster.length; i++) {
        const [cr, cc] = cluster[i];
        const cell = this.grid[cr][cc];
        if (!cell) continue;
        if (cell.type === 'clam' && cell.hp > 1) {
          cell.hp--;
          const pos = this.cellToXY(cr, cc);
          this.fx.burst(pos.x, pos.y, { count: 8, colors: ['#f8fafc', '#cbd5e1'], speed: 120, life: 0.3 });
          continue;
        }
        const pos = this.cellToXY(cr, cc);
        const col = cell.color >= 0 ? PALETTE[cell.color].mid : '#f472b6';
        this.fx.burst(pos.x, pos.y, { count: 14, colors: [col, '#ffffff', '#fef08a'], speed: 170, life: 0.45 });
        this.fx.ring(pos.x, pos.y, { color: col, maxRadius: 42, life: 0.28 });
        this.grid[cr][cc] = null;
        poppedSet.add(`${cr},${cc}`);
        this.totalPopped++;
      }

      // Crack adjacent Armored Clams
      for (const key of poppedSet) {
        const [pr, pc] = key.split(',').map(Number);
        const nbs = this.getNeighbors(pr, pc);
        for (let i = 0; i < nbs.length; i++) {
          const [nr, nc] = nbs[i];
          const nb = nr < this.grid.length ? this.grid[nr][nc] : null;
          if (nb && nb.type === 'clam' && nb.hp > 1) {
            nb.hp--;
            const pos = this.cellToXY(nr, nc);
            this.fx.burst(pos.x, pos.y, { count: 6, colors: ['#f8fafc', '#94a3b8'], speed: 95, life: 0.28 });
          }
        }
      }

      const popPts = 100 * poppedSet.size * this.combo;
      earned += popPts;
      this.fx.floatText(snapPos.x, snapPos.y - 10, `+${popPts}`, '#fef08a', 18);

      // Avalanche drops for unanchored clusters
      const dropped = this.dropFloatingClusters();
      if (dropped.length > 0) {
        const dropPts = 200 * dropped.length * this.combo;
        earned += dropPts;
        this.fx.floatText(snapPos.x, snapPos.y + 18, `DROP x${dropped.length}! +${dropPts}`, '#38bdf8', 20);
        this.fx.shake(Math.min(10, 3 + dropped.length * 0.7), 0.22);
      }

      if (this.combo > 1) {
        this.fx.floatText(CANNON_X, 404, `COMBO x${this.combo}!`, '#facc15', 22);
      }

      this.combo++;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;

      // Pearl Bomb charge every 5-combo streak
      this.bombCharge++;
      if (this.bombCharge >= 5) {
        this.bombCharge = 0;
        this.currentBubble = { type: 'bomb', color: -1 };
        this.fx.floatText(CANNON_X, CANNON_Y - 56, 'PEARL BOMB READY!', '#fde047', 20);
        this.fx.ring(CANNON_X, CANNON_Y, { color: '#facc15', maxRadius: 68, life: 0.45 });
      }

      this.sound?.collect?.();
      this.addScore(earned);
      this.refreshQueueColors();
    } else {
      // Non-clearing shot
      this.combo = 1;
      this.shotsUntilDrop--;
      this.fx.ring(snapPos.x, snapPos.y, { color: 'rgba(255,255,255,0.45)', maxRadius: 28, life: 0.2 });
      if (this.shotsUntilDrop <= 0) {
        this.shotsUntilDrop = this.dropEvery;
        this.ceilingY += ROW_SPACING * 0.4;
        this.fx.shake(4, 0.16);
        this.fx.floatText(480, this.ceilingY + 26, 'TIDE RISING!', '#fb923c', 18);
      }
    }
  }

  detonatePearlBomb(cr, cc, cx, cy) {
    // Destroy all bubbles within 2-ring hex distance
    const queue = [[cr, cc, 0]];
    const visited = new Set([`${cr},${cc}`]);
    let destroyed = 0;

    while (queue.length > 0) {
      const [r, c, d] = queue.shift();
      if (r < this.grid.length && this.grid[r][c]) {
        const cell = this.grid[r][c];
        const pos = this.cellToXY(r, c);
        const col = cell.color >= 0 ? PALETTE[cell.color].mid : '#facc15';
        this.fx.burst(pos.x, pos.y, { count: 14, colors: [col, '#fde047', '#ffffff'], speed: 210, life: 0.5 });
        this.grid[r][c] = null;
        destroyed++;
        if (cell.type !== 'stone') this.totalPopped++;
      }
      if (d < 2) {
        const nbs = this.getNeighbors(r, c);
        for (let i = 0; i < nbs.length; i++) {
          const [nr, nc] = nbs[i];
          const k = `${nr},${nc}`;
          if (!visited.has(k)) {
            visited.add(k);
            queue.push([nr, nc, d + 1]);
          }
        }
      }
    }

    this.fx.ring(cx, cy, { color: '#fde047', maxRadius: 110, life: 0.45, lineWidth: 5 });
    this.fx.ring(cx, cy, { color: '#38bdf8', maxRadius: 80, life: 0.35, lineWidth: 3 });
    this.fx.shake(10, 0.28);
    this.sound?.collect?.();

    const dropped = this.dropFloatingClusters();
    const pts = (destroyed * 150 + dropped.length * 250) * this.combo;
    this.fx.floatText(cx, cy, `PEARL BOMB! +${pts}`, '#fde047', 22);
    if (dropped.length > 0) {
      this.fx.floatText(cx, cy + 26, `AVALANCHE x${dropped.length}!`, '#38bdf8', 19);
    }
    this.addScore(pts);
    this.refreshQueueColors();
  }

  findColorCluster(startR, startC, targetColor) {
    const visited = new Set([`${startR},${startC}`]);
    const queue = [[startR, startC]];
    const cluster = [];

    while (queue.length > 0) {
      const [r, c] = queue.shift();
      const cell = r < this.grid.length ? this.grid[r][c] : null;
      if (!cell || cell.type === 'stone') continue;
      if (cell.type !== 'rainbow' && cell.color !== targetColor) continue;

      cluster.push([r, c]);
      const nbs = this.getNeighbors(r, c);
      for (let i = 0; i < nbs.length; i++) {
        const [nr, nc] = nbs[i];
        const k = `${nr},${nc}`;
        if (!visited.has(k)) {
          visited.add(k);
          queue.push([nr, nc]);
        }
      }
    }
    return cluster;
  }

  dropFloatingClusters() {
    if (this.grid.length === 0) return [];
    const anchored = new Set();
    const queue = [];

    for (let c = 0; c < this.grid[0].length; c++) {
      if (this.grid[0][c]) {
        anchored.add(`0,${c}`);
        queue.push([0, c]);
      }
    }

    while (queue.length > 0) {
      const [r, c] = queue.shift();
      const nbs = this.getNeighbors(r, c);
      for (let i = 0; i < nbs.length; i++) {
        const [nr, nc] = nbs[i];
        const k = `${nr},${nc}`;
        if (!anchored.has(k) && nr < this.grid.length && this.grid[nr][nc]) {
          anchored.add(k);
          queue.push([nr, nc]);
        }
      }
    }

    const dropped = [];
    for (let r = 0; r < this.grid.length; r++) {
      for (let c = 0; c < this.grid[r].length; c++) {
        const cell = this.grid[r][c];
        if (cell && !anchored.has(`${r},${c}`)) {
          const pos = this.cellToXY(r, c);
          this.fallingBubbles.push({
            x: pos.x,
            y: pos.y,
            vx: (pos.x - CANNON_X) * 0.25 + (Math.random() - 0.5) * 60,
            vy: -40 - Math.random() * 50,
            type: cell.type,
            color: cell.color,
            rot: 0,
            vr: (Math.random() - 0.5) * 6,
          });
          this.grid[r][c] = null;
          if (cell.type !== 'stone') this.totalPopped++;
          dropped.push(cell);
        }
      }
    }
    return dropped;
  }

  addScore(delta) {
    const next = this.score + Math.round(delta);
    if (next !== this.lastReportedScore) {
      this.lastReportedScore = next;
      this.reportScore(next);
    }
  }

  evaluateBoardState(dt) {
    if (this.ended) return;

    let remainingClearable = 0;
    let maxBottomY = 0;

    for (let r = 0; r < this.grid.length; r++) {
      for (let c = 0; c < this.grid[r].length; c++) {
        const cell = this.grid[r][c];
        if (!cell) continue;
        if (cell.type !== 'stone') remainingClearable++;
        const pos = this.cellToXY(r, c);
        if (pos.y + R > maxBottomY) maxBottomY = pos.y + R;
      }
    }

    this.inDanger = maxBottomY >= DANGER_Y - ROW_SPACING;
    if (this.inDanger) this.dangerPulse += dt * 7;

    if (remainingClearable === 0) {
      // Clear any remaining stone blockers in celebration
      for (let r = 0; r < this.grid.length; r++) {
        for (let c = 0; c < this.grid[r].length; c++) {
          if (this.grid[r][c]) {
            const pos = this.cellToXY(r, c);
            this.fx.burst(pos.x, pos.y, { count: 10, colors: ['#94a3b8', '#fde047'], speed: 150, life: 0.4 });
            this.grid[r][c] = null;
          }
        }
      }
      const efficiency = this.parShots / Math.max(1, this.shotsFired);
      const stars = efficiency >= 0.75 || this.maxCombo >= 4 ? 3 : (efficiency >= 0.45 ? 2 : 1);
      this.addScore(stars * 500);
      this.finishStage(stars);
      return;
    }

    if (maxBottomY >= DANGER_Y) {
      this.fx.shake(10, 0.35);
      this.failGame();
    }
  }

  computeAimRay() {
    const points = [{ x: CANNON_X, y: CANNON_Y }];
    let rx = CANNON_X;
    let ry = CANNON_Y;
    let vx = Math.cos(this.ang);
    let vy = Math.sin(this.ang);
    const step = 6;
    const hitDist = R * 1.82;
    const hitDistSq = hitDist * hitDist;
    const gridLen = this.grid.length;
    let traveled = 0;

    while (traveled < this.aimMaxLen) {
      rx += vx * step;
      ry += vy * step;
      traveled += step;

      if (rx < LEFT_WALL + R) {
        rx = LEFT_WALL + R;
        points.push({ x: rx, y: ry });
        vx = Math.abs(vx);
      } else if (rx > RIGHT_WALL - R) {
        rx = RIGHT_WALL - R;
        points.push({ x: rx, y: ry });
        vx = -Math.abs(vx);
      }

      if (ry <= this.ceilingY + R) {
        ry = this.ceilingY + R;
        points.push({ x: rx, y: ry });
        return { points, hit: { x: rx, y: ry } };
      }

      const minR = Math.max(0, Math.floor((ry - hitDist - this.ceilingY - R) / ROW_SPACING));
      const maxR = Math.min(gridLen - 1, Math.ceil((ry + hitDist - this.ceilingY - R) / ROW_SPACING));
      for (let r = minR; r <= maxR; r++) {
        const row = this.grid[r];
        const py = this.ceilingY + R + r * ROW_SPACING;
        const dy = ry - py;
        const dySq = dy * dy;
        const x0 = LEFT_WALL + R + (r % 2 === 1 ? R : 0);
        for (let c = 0; c < row.length; c++) {
          if (!row[c]) continue;
          const dx = rx - (x0 + c * COL_SPACING);
          if (dx * dx + dySq <= hitDistSq) {
            points.push({ x: rx, y: ry });
            return { points, hit: { x: rx, y: ry } };
          }
        }
      }
    }
    points.push({ x: rx, y: ry });
    return { points, hit: null };
  }

  getBubbleSprite(key, drawFn) {
    let canvas = bubbleSpriteCache.get(key);
    if (canvas) return canvas;
    if (typeof document === 'undefined') return null;
    canvas = document.createElement('canvas');
    canvas.width = SPRITE_SIZE;
    canvas.height = SPRITE_SIZE;
    const sctx = canvas.getContext('2d');
    if (!sctx) return null;
    drawFn(sctx, SPRITE_CENTER, SPRITE_CENTER, SPRITE_R);
    bubbleSpriteCache.set(key, canvas);
    return canvas;
  }

  drawBubbleSprite(ctx, sprite, x, y, r, alpha = 1) {
    const size = SPRITE_SIZE * (r / SPRITE_R);
    const half = size * 0.5;
    if (alpha < 1) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.drawImage(sprite, x - half, y - half, size, size);
      ctx.restore();
    } else {
      ctx.drawImage(sprite, x - half, y - half, size, size);
    }
  }

  drawBubbleEntity(ctx, x, y, r, cell, alpha = 1) {
    if (cell.type === 'bomb') {
      const pulse = 1 + Math.sin(this.t * 8) * 0.08;
      const sprite = this.getBubbleSprite('bomb', (sctx, cx, cy, sr) => {
        drawOrb(sctx, cx, cy, sr, '#fef9c3', '#f59e0b', '#78350f');
        sctx.strokeStyle = '#38bdf8';
        sctx.lineWidth = 2.5;
        sctx.beginPath();
        sctx.arc(cx, cy, sr * 0.65, 0, Math.PI * 2);
        sctx.stroke();
        sctx.fillStyle = '#ffffff';
        sctx.beginPath();
        sctx.arc(cx, cy, sr * 0.28, 0, Math.PI * 2);
        sctx.fill();
      });
      if (sprite) {
        this.drawBubbleSprite(ctx, sprite, x, y, r * pulse, alpha);
        return;
      }
    } else if (cell.type === 'stone') {
      const sprite = this.getBubbleSprite('stone', (sctx, cx, cy, sr) => {
        drawOrb(sctx, cx, cy, sr, '#cbd5e1', '#64748b', '#334155');
        sctx.strokeStyle = '#1e293b';
        sctx.lineWidth = 2;
        sctx.beginPath();
        sctx.moveTo(cx - sr * 0.45, cy - sr * 0.25);
        sctx.lineTo(cx + sr * 0.1, cy + sr * 0.15);
        sctx.lineTo(cx + sr * 0.45, cy - sr * 0.1);
        sctx.stroke();
      });
      if (sprite) {
        this.drawBubbleSprite(ctx, sprite, x, y, r, alpha);
        return;
      }
    } else if (cell.type === 'rainbow') {
      const bin = Math.floor(((this.t * 140) % 360) / (360 / RAINBOW_BINS)) % RAINBOW_BINS;
      const hue = bin * (360 / RAINBOW_BINS);
      const sprite = this.getBubbleSprite(`rainbow:${bin}`, (sctx, cx, cy, sr) => {
        drawOrb(sctx, cx, cy, sr, '#ffffff', `hsl(${hue}, 88%, 62%)`, `hsl(${(hue + 50) % 360}, 85%, 38%)`);
        this.drawGlyph(sctx, cx, cy, sr * 0.48, 'star');
      });
      if (sprite) {
        this.drawBubbleSprite(ctx, sprite, x, y, r, alpha);
        return;
      }
    } else {
      const colorIdx = cell.color % PALETTE.length;
      const p = PALETTE[colorIdx];
      const key = cell.type === 'clam'
        ? (cell.hp > 1 ? `clam2:${colorIdx}` : `clam1:${colorIdx}`)
        : `normal:${colorIdx}`;
      const sprite = this.getBubbleSprite(key, (sctx, cx, cy, sr) => {
        drawOrb(sctx, cx, cy, sr, p.hi, p.mid, p.edge);
        this.drawGlyph(sctx, cx, cy, sr * 0.42, p.glyph);
        if (cell.type === 'clam') {
          sctx.strokeStyle = cell.hp > 1 ? '#f8fafc' : '#fde047';
          sctx.lineWidth = 3;
          sctx.beginPath();
          sctx.arc(cx, cy, sr - 2, 0, Math.PI * 2);
          sctx.stroke();
          if (cell.hp === 1) {
            sctx.strokeStyle = '#0f172a';
            sctx.lineWidth = 2;
            sctx.beginPath();
            sctx.moveTo(cx - sr * 0.5, cy - sr * 0.4);
            sctx.lineTo(cx, cy + sr * 0.1);
            sctx.lineTo(cx + sr * 0.45, cy - sr * 0.2);
            sctx.stroke();
          }
        }
      });
      if (sprite) {
        this.drawBubbleSprite(ctx, sprite, x, y, r, alpha);
        return;
      }
    }

    // Fallback path when DOM canvas is unavailable
    ctx.save();
    if (alpha < 1) ctx.globalAlpha = alpha;
    if (cell.type === 'bomb') {
      const pulse = 1 + Math.sin(this.t * 8) * 0.08;
      drawOrb(ctx, x, y, r * pulse, '#fef9c3', '#f59e0b', '#78350f');
    } else if (cell.type === 'stone') {
      drawOrb(ctx, x, y, r, '#cbd5e1', '#64748b', '#334155');
    } else if (cell.type === 'rainbow') {
      const hue = (this.t * 140) % 360;
      drawOrb(ctx, x, y, r, '#ffffff', `hsl(${hue}, 88%, 62%)`, `hsl(${(hue + 50) % 360}, 85%, 38%)`);
    } else {
      const p = PALETTE[cell.color % PALETTE.length];
      drawOrb(ctx, x, y, r, p.hi, p.mid, p.edge);
    }
    ctx.restore();
  }

  drawGlyph(ctx, x, y, s, glyph) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.72)';
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    if (glyph === 'ring') {
      ctx.arc(x, y, s, 0, Math.PI * 2);
      ctx.stroke();
    } else if (glyph === 'crescent') {
      ctx.arc(x, y, s, 0.4, Math.PI * 1.65);
      ctx.stroke();
    } else if (glyph === 'diamond') {
      ctx.moveTo(x, y - s);
      ctx.lineTo(x + s, y);
      ctx.lineTo(x, y + s);
      ctx.lineTo(x - s, y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (glyph === 'leaf') {
      ctx.ellipse(x, y, s * 0.55, s, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (glyph === 'spiral') {
      ctx.arc(x, y, s * 0.45, 0, Math.PI * 1.5);
      ctx.arc(x, y, s * 0.9, Math.PI * 1.5, Math.PI * 2.8);
      ctx.stroke();
    } else if (glyph === 'star') {
      for (let i = 0; i < 5; i++) {
        const a1 = (i * 2 * Math.PI) / 5 - Math.PI / 2;
        const a2 = a1 + Math.PI / 5;
        ctx.lineTo(x + Math.cos(a1) * s, y + Math.sin(a1) * s);
        ctx.lineTo(x + Math.cos(a2) * s * 0.45, y + Math.sin(a2) * s * 0.45);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const px = x + Math.cos(a) * s;
        const py = y + Math.sin(a) * s;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  draw(ctx) {
    // 1. Deep underwater lagoon gradient (no clouds!)
    drawSky(ctx, this.W, this.H, '#031d28', '#0a4a5c', '#0d3b49', { time: this.t, clouds: 0 });

    // Underwater sunbeam caustics
    ctx.save();
    ctx.fillStyle = 'rgba(153, 246, 228, 0.065)';
    for (let i = 0; i < 4; i++) {
      const sway = Math.sin(this.t * 0.7 + i) * 18;
      ctx.beginPath();
      ctx.moveTo(180 + i * 185 + sway, 0);
      ctx.lineTo(255 + i * 185 + sway, 0);
      ctx.lineTo(335 + i * 185 - sway, this.H);
      ctx.lineTo(205 + i * 185 - sway, this.H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Ambient micro-bubbles
    ctx.save();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
    ctx.fillStyle = 'rgba(224, 242, 254, 0.14)';
    ctx.lineWidth = 1;
    for (let i = 0; i < this.ambientBubbles.length; i++) {
      const ab = this.ambientBubbles[i];
      ctx.beginPath();
      ctx.arc(ab.x, ab.y, ab.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // 2. Left & Right Reef Wall Pillars framing x=160..800
    drawBevelBlock(ctx, 0, 52, LEFT_WALL, this.H - 52, '#0f3f46', '#062026', 0);
    drawBevelBlock(ctx, RIGHT_WALL, 52, this.W - RIGHT_WALL, this.H - 52, '#0f3f46', '#062026', 0);

    // Swaying kelp silhouettes in side reef margins
    ctx.save();
    ctx.strokeStyle = 'rgba(20, 184, 166, 0.32)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 10;
    const kelpX = [42, 92, 126, 834, 874, 918];
    for (let i = 0; i < kelpX.length; i++) {
      const kx = kelpX[i];
      ctx.beginPath();
      ctx.moveTo(kx, 480);
      for (let ky = 450; ky >= 160; ky -= 40) {
        const wave = Math.sin(this.t * 1.6 + i + ky * 0.025) * 12;
        ctx.lineTo(kx + wave, ky);
      }
      ctx.stroke();
    }
    ctx.restore();

    // Glowing reef corridor boundary rails
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(LEFT_WALL, 54); ctx.lineTo(LEFT_WALL, 470);
    ctx.moveTo(RIGHT_WALL, 54); ctx.lineTo(RIGHT_WALL, 470);
    ctx.stroke();
    ctx.restore();

    // 3. Descending barnacle-encrusted ceiling bar
    drawBevelBlock(ctx, LEFT_WALL, 48, RIGHT_WALL - LEFT_WALL, Math.max(16, this.ceilingY - 48), '#164e63', '#082f49', 4);
    ctx.save();
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(LEFT_WALL, this.ceilingY - 3, RIGHT_WALL - LEFT_WALL, 3);
    ctx.restore();

    // 4. Danger reef line (y = 428)
    ctx.save();
    const dangerAlpha = this.inDanger ? (0.45 + 0.45 * Math.sin(this.dangerPulse)) : 0.32;
    ctx.strokeStyle = this.inDanger ? `rgba(239, 68, 68, ${dangerAlpha})` : 'rgba(251, 146, 60, 0.32)';
    ctx.lineWidth = this.inDanger ? 3 : 2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(LEFT_WALL + 4, DANGER_Y);
    ctx.lineTo(RIGHT_WALL - 4, DANGER_Y);
    ctx.stroke();
    ctx.setLineDash([]);
    if (this.inDanger) {
      ctx.fillStyle = `rgba(239, 68, 68, ${dangerAlpha})`;
      ctx.font = '800 12px Inter, system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('DANGER REEF LINE!', RIGHT_WALL - 12, DANGER_Y - 8);
    }
    ctx.restore();

    // 5. Grid bubbles
    for (let r = 0; r < this.grid.length; r++) {
      const row = this.grid[r];
      const py = this.ceilingY + R + r * ROW_SPACING;
      const x0 = LEFT_WALL + R + (r % 2 === 1 ? R : 0);
      for (let c = 0; c < row.length; c++) {
        const cell = row[c];
        if (!cell) continue;
        const bob = Math.sin(this.t * 2.6 + cell.phase) * 1.4;
        this.drawBubbleEntity(ctx, x0 + c * COL_SPACING, py + bob, R - 0.8, cell);
      }
    }

    // 6. Falling detached bubbles
    for (let i = 0; i < this.fallingBubbles.length; i++) {
      const fb = this.fallingBubbles[i];
      this.drawBubbleEntity(ctx, fb.x, fb.y, R - 1, fb, 0.92);
    }

    // 7. Multi-bounce bank-shot aim raycast
    if (!this.activeShot && !this.ended) {
      const { points, hit } = this.computeAimRay();
      const rayCol = this.currentBubble.type === 'bomb'
        ? 'rgba(250, 204, 21, 0.72)'
        : (this.currentBubble.type === 'rainbow' ? 'rgba(244, 114, 182, 0.72)' : `${PALETTE[this.currentBubble.color].mid}aa`);
      ctx.save();
      ctx.strokeStyle = rayCol;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      if (hit) {
        ctx.strokeStyle = rayCol;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(hit.x, hit.y, 8 + Math.sin(this.t * 7) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 8. Active flying shot
    if (this.activeShot) {
      this.drawBubbleEntity(ctx, this.activeShot.x, this.activeShot.y, R - 1, this.activeShot);
    }

    // 9. Reef floor & Coral Cannon Console
    drawBevelBlock(ctx, 0, 468, this.W, 72, '#115e59', '#042f2e', 0);

    // Cannon barrel
    ctx.save();
    ctx.translate(CANNON_X, CANNON_Y);
    ctx.rotate(this.ang + Math.PI / 2);
    drawBevelBlock(ctx, -14, -46, 28, 48, '#f59e0b', '#92400e', 8);
    ctx.restore();

    // Cannon turret base & loaded bubble
    const turretSprite = this.getBubbleSprite('turret', (sctx, cx, cy, sr) => {
      drawOrb(sctx, cx, cy, sr, '#fde68a', '#d97706', '#78350f');
    });
    if (turretSprite) {
      this.drawBubbleSprite(ctx, turretSprite, CANNON_X, CANNON_Y + 6, 28);
    } else {
      drawOrb(ctx, CANNON_X, CANNON_Y + 6, 28, '#fde68a', '#d97706', '#78350f');
    }
    if (!this.activeShot) {
      this.drawBubbleEntity(ctx, CANNON_X, CANNON_Y, R - 2, this.currentBubble);
    }

    // Clickable / tappable NEXT / SWAP pod (min 56px tap target)
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(SWAP_BTN_X, SWAP_BTN_Y, SWAP_BTN_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    this.drawBubbleEntity(ctx, SWAP_BTN_X, SWAP_BTN_Y - 2, 15, this.nextBubble);
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '800 10px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NEXT • SWAP', SWAP_BTN_X, SWAP_BTN_Y + 21);
    ctx.restore();

    // Pearl Bomb charge gauge on right of cannon
    ctx.save();
    const gx = 548, gy = 480, gw = 132, gh = 14;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.beginPath();
    ctx.roundRect(gx, gy, gw, gh, 7);
    ctx.fill();
    const fillW = Math.max(0, Math.min(1, this.bombCharge / 5)) * (gw - 4);
    if (fillW > 0) {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.roundRect(gx + 2, gy + 2, fillW, gh - 4, 5);
      ctx.fill();
    }
    ctx.fillStyle = '#fef08a';
    ctx.font = '700 11px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`PEARL BOMB ${this.bombCharge}/5`, gx, gy + 28);
    ctx.restore();

    // 10. Top Glass HUD
    const rem = this.countClearable();
    drawGlassHud(ctx, this.W, 'BUBBLE REEF', [
      { label: 'SCORE', value: this.score, color: '#fef08a' },
      { label: 'COMBO', value: `x${this.combo}`, color: '#fb923c' },
      { label: 'REEF', value: `${rem}`, color: '#38bdf8' },
      { label: 'DROP', value: `${this.shotsUntilDrop}`, color: this.shotsUntilDrop <= 2 ? '#ef4444' : '#4ade80' },
      { label: 'STAGE', value: `${this.lvl}/30`, color: '#c084fc' },
    ], 'DRAG/A-D: AIM • TAP/SPACE: FIRE');
  }
}

export default BubbleReefShooter;
