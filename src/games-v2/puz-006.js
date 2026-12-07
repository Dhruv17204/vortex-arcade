import { BaseCanvas2DGame } from '../shared/v2/canvas2d-base.js';
import { drawBevelBlock, drawGlassHud } from '../shared/v2/visual-fx.js';

const ANCHOR_VAL = -1;
const GAP_VAL = 0;
const BASALT_VAL = 9;
const BRIDGE_VAL = 10;

const TOTEM_NAMES = ['Sun', 'Wave', 'Peak', 'Ember', 'Star'];
const TOTEM_COLORS = [
  { top: '#38bdf8', bot: '#0369a1', rim: '#bae6fd' },
  { top: '#2dd4bf', bot: '#0f766e', rim: '#99f6e4' },
  { top: '#a78bfa', bot: '#5b21b6', rim: '#ddd6fe' },
  { top: '#fb7185', bot: '#be123c', rim: '#fecdd3' },
  { top: '#fbbf24', bot: '#b45309', rim: '#fef08a' },
];

function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class MinHeap {
  constructor() {
    this.data = [];
  }
  get size() {
    return this.data.length;
  }
  push(item) {
    this.data.push(item);
    let i = this.data.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.data[p].f <= this.data[i].f) break;
      const tmp = this.data[p];
      this.data[p] = this.data[i];
      this.data[i] = tmp;
      i = p;
    }
  }
  pop() {
    const top = this.data[0];
    const last = this.data.pop();
    if (this.data.length > 0) {
      this.data[0] = last;
      let i = 0;
      const n = this.data.length;
      while (true) {
        let best = i;
        const l = i * 2 + 1;
        const r = i * 2 + 2;
        if (l < n && this.data[l].f < this.data[best].f) best = l;
        if (r < n && this.data[r].f < this.data[best].f) best = r;
        if (best === i) break;
        const tmp = this.data[i];
        this.data[i] = this.data[best];
        this.data[best] = tmp;
        i = best;
      }
    }
    return top;
  }
}

export class TectonicShift extends BaseCanvas2DGame {
  getControls() {
    return 'WASD / Arrows / Tap / Swipe: Slide Plate • Tab: Switch Gap • Z: Undo • H: Hint • R: Reset • P: Pause';
  }

  _getStageSpec(level) {
    const lvl = Math.max(1, Math.min(30, level | 0));
    if (lvl <= 6) {
      return {
        level: lvl,
        gridSize: 3,
        numTotems: 3,
        numAnchors: 0,
        hasChasm: false,
        numGaps: 1,
        shuffleSteps: 4 + lvl,
        minOptimal: Math.min(4 + Math.floor((lvl - 1) / 2), 6),
        buffer: 6,
      };
    }
    if (lvl <= 9) {
      return {
        level: lvl,
        gridSize: 3,
        numTotems: 3,
        numAnchors: 1,
        hasChasm: true,
        numGaps: 1,
        shuffleSteps: 8 + (lvl - 6) * 2,
        minOptimal: 6,
        buffer: 5,
      };
    }
    if (lvl <= 14) {
      return {
        level: lvl,
        gridSize: 4,
        numTotems: lvl <= 11 ? 3 : 4,
        numAnchors: lvl <= 12 ? 1 : 2,
        hasChasm: true,
        numGaps: 1,
        shuffleSteps: 10 + (lvl - 9) * 2,
        minOptimal: 7,
        buffer: 5,
      };
    }
    if (lvl <= 22) {
      return {
        level: lvl,
        gridSize: 4,
        numTotems: 4,
        numAnchors: lvl <= 18 ? 2 : 3,
        hasChasm: true,
        numGaps: 2,
        shuffleSteps: 13 + (lvl - 14),
        minOptimal: 9,
        buffer: 4,
      };
    }
    if (lvl <= 25) {
      return {
        level: lvl,
        gridSize: 4,
        numTotems: 4,
        numAnchors: 3,
        hasChasm: true,
        numGaps: 2,
        shuffleSteps: 18 + (lvl - 22),
        minOptimal: 11,
        buffer: 3,
      };
    }
    return {
      level: lvl,
      gridSize: 5,
      numTotems: 5,
      numAnchors: 4,
      hasChasm: true,
      numGaps: 2,
      shuffleSteps: 18 + (lvl - 25) * 2,
      minOptimal: 12,
      buffer: 3,
    };
  }

  _buildTotemTargets(spec, rng) {
    const n = spec.gridSize;
    if (spec.level <= 6 || n === 3) {
      return [
        { id: 1, target: 0 },
        { id: 2, target: 1 },
        { id: 3, target: 2 },
      ];
    }
    if (n === 4) {
      const patterns = [
        [0, 1, 2, 3],
        [0, 3, 12, 15],
        [1, 2, 13, 14],
        [0, 5, 10, 15],
        [1, 6, 9, 14],
        [0, 1, 4, 5],
      ];
      const pat = patterns[(spec.level + Math.floor(rng() * 2)) % patterns.length];
      return pat.slice(0, spec.numTotems).map((target, idx) => ({ id: idx + 1, target }));
    }
    const patterns5 = [
      [0, 1, 2, 3, 4],
      [0, 4, 12, 20, 24],
      [2, 6, 8, 16, 18],
      [0, 6, 12, 18, 24],
      [1, 3, 12, 21, 23],
    ];
    const pat = patterns5[spec.level % patterns5.length];
    return pat.map((target, idx) => ({ id: idx + 1, target }));
  }

  _arePassableCellsConnected(grid, n) {
    const total = n * n;
    let start = -1;
    let passableCount = 0;
    for (let i = 0; i < total; i++) {
      if (grid[i] !== ANCHOR_VAL) {
        if (start === -1) start = i;
        passableCount++;
      }
    }
    if (start === -1) return false;
    const seen = new Uint8Array(total);
    const queue = [start];
    seen[start] = 1;
    let visited = 0;
    while (queue.length > 0) {
      const cur = queue.pop();
      visited++;
      const r = Math.floor(cur / n);
      const c = cur % n;
      if (r > 0 && !seen[cur - n] && grid[cur - n] !== ANCHOR_VAL) {
        seen[cur - n] = 1;
        queue.push(cur - n);
      }
      if (r < n - 1 && !seen[cur + n] && grid[cur + n] !== ANCHOR_VAL) {
        seen[cur + n] = 1;
        queue.push(cur + n);
      }
      if (c > 0 && !seen[cur - 1] && grid[cur - 1] !== ANCHOR_VAL) {
        seen[cur - 1] = 1;
        queue.push(cur - 1);
      }
      if (c < n - 1 && !seen[cur + 1] && grid[cur + 1] !== ANCHOR_VAL) {
        seen[cur + 1] = 1;
        queue.push(cur + 1);
      }
    }
    return visited === passableCount;
  }

  _isGridSolved(grid, stage) {
    for (let i = 0; i < stage.totemGoals.length; i++) {
      const g = stage.totemGoals[i];
      if (grid[g.target] !== g.id) return false;
    }
    if (stage.chasmIdx !== -1 && grid[stage.chasmIdx] !== BRIDGE_VAL) {
      return false;
    }
    return true;
  }

  _heuristic(grid, stage) {
    const n = stage.gridSize;
    let dist = 0;
    for (let i = 0; i < grid.length; i++) {
      const v = grid[i];
      if (v >= 1 && v <= stage.numTotems) {
        const target = stage.totemGoals[v - 1].target;
        const r1 = Math.floor(i / n);
        const c1 = i % n;
        const r2 = Math.floor(target / n);
        const c2 = target % n;
        dist += Math.abs(r1 - r2) + Math.abs(c1 - c2);
      } else if (v === BRIDGE_VAL && stage.chasmIdx !== -1) {
        const r1 = Math.floor(i / n);
        const c1 = i % n;
        const r2 = Math.floor(stage.chasmIdx / n);
        const c2 = stage.chasmIdx % n;
        dist += Math.abs(r1 - r2) + Math.abs(c1 - c2);
      }
    }
    return dist;
  }

  _solveOptimal(startGrid, stage, maxExpansions = 45000) {
    if (this._isGridSolved(startGrid, stage)) return { moves: 0, firstMove: null };
    const n = stage.gridSize;
    const total = n * n;
    const pq = new MinHeap();
    const visited = new Map();
    const startKey = startGrid.join(',');
    visited.set(startKey, 0);
    pq.push({
      grid: startGrid,
      g: 0,
      f: this._heuristic(startGrid, stage),
      firstMove: null,
    });

    let expansions = 0;
    while (pq.size > 0 && expansions < maxExpansions) {
      const cur = pq.pop();
      expansions++;
      const curGrid = cur.grid;

      if (this._isGridSolved(curGrid, stage)) {
        return { moves: cur.g, firstMove: cur.firstMove };
      }

      const curKey = curGrid.join(',');
      if ((visited.get(curKey) ?? Infinity) < cur.g) continue;

      for (let gIdx = 0; gIdx < total; gIdx++) {
        if (curGrid[gIdx] !== GAP_VAL) continue;
        const gr = Math.floor(gIdx / n);
        const gc = gIdx % n;
        const dirs = [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ];
        for (let d = 0; d < 4; d++) {
          const nr = gr + dirs[d][0];
          const nc = gc + dirs[d][1];
          if (nr < 0 || nr >= n || nc < 0 || nc >= n) continue;
          const nIdx = nr * n + nc;
          if (curGrid[nIdx] <= 0) continue;

          const nextGrid = curGrid.slice();
          nextGrid[gIdx] = nextGrid[nIdx];
          nextGrid[nIdx] = GAP_VAL;
          const nextG = cur.g + 1;
          const key = nextGrid.join(',');
          const prevG = visited.get(key);
          if (prevG !== undefined && prevG <= nextG) continue;
          visited.set(key, nextG);

          const firstMove = cur.firstMove || { fromIdx: nIdx, toIdx: gIdx, dr: dirs[d][0], dc: dirs[d][1] };
          pq.push({
            grid: nextGrid,
            g: nextG,
            f: nextG + this._heuristic(nextGrid, stage),
            firstMove,
          });
        }
      }
    }
    return null;
  }

  _generateStage(level) {
    const spec = this._getStageSpec(level);
    const n = spec.gridSize;
    const total = n * n;
    const baseSeed = ((spec.level * 2654435761) ^ 0x9e3779b9) >>> 0;

    for (let attempt = 0; attempt < 40; attempt++) {
      const rng = createRng((baseSeed + attempt * 1013904223) >>> 0);
      const totemGoals = this._buildTotemTargets(spec, rng);
      const reserved = new Set(totemGoals.map((t) => t.target));

      let chasmIdx = -1;
      if (spec.hasChasm) {
        const candidates = [];
        for (let i = 0; i < total; i++) {
          if (!reserved.has(i)) candidates.push(i);
        }
        chasmIdx = candidates[Math.floor(rng() * candidates.length)];
        reserved.add(chasmIdx);
      }

      const solvedGrid = new Array(total).fill(BASALT_VAL);
      for (const t of totemGoals) solvedGrid[t.target] = t.id;
      if (chasmIdx !== -1) solvedGrid[chasmIdx] = BRIDGE_VAL;

      // Place immovable Obsidian Anchors without disconnecting the board
      let anchorsPlaced = 0;
      const anchorCandidates = [];
      for (let i = 0; i < total; i++) {
        if (!reserved.has(i)) anchorCandidates.push(i);
      }
      for (let i = anchorCandidates.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const tmp = anchorCandidates[i];
        anchorCandidates[i] = anchorCandidates[j];
        anchorCandidates[j] = tmp;
      }
      for (const idx of anchorCandidates) {
        if (anchorsPlaced >= spec.numAnchors) break;
        solvedGrid[idx] = ANCHOR_VAL;
        if (this._arePassableCellsConnected(solvedGrid, n)) {
          reserved.add(idx);
          anchorsPlaced++;
        } else {
          solvedGrid[idx] = BASALT_VAL;
        }
      }

      // Place magma gaps
      const gapCandidates = [];
      for (let i = 0; i < total; i++) {
        if (!reserved.has(i)) gapCandidates.push(i);
      }
      for (let i = gapCandidates.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const tmp = gapCandidates[i];
        gapCandidates[i] = gapCandidates[j];
        gapCandidates[j] = tmp;
      }
      for (let g = 0; g < spec.numGaps && g < gapCandidates.length; g++) {
        solvedGrid[gapCandidates[g]] = GAP_VAL;
      }

      const stage = {
        level: spec.level,
        gridSize: n,
        numTotems: spec.numTotems,
        numAnchors: anchorsPlaced,
        hasChasm: spec.hasChasm,
        chasmIdx,
        numGaps: spec.numGaps,
        totemGoals,
      };

      // Reverse-slide shuffle from solved state
      const grid = solvedGrid.slice();
      let lastMovedFrom = -1;
      let lastMovedTo = -1;
      for (let step = 0; step < spec.shuffleSteps; step++) {
        const validMoves = [];
        for (let gIdx = 0; gIdx < total; gIdx++) {
          if (grid[gIdx] !== GAP_VAL) continue;
          const gr = Math.floor(gIdx / n);
          const gc = gIdx % n;
          const dirs = [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
          ];
          for (const [dr, dc] of dirs) {
            const nr = gr + dr;
            const nc = gc + dc;
            if (nr < 0 || nr >= n || nc < 0 || nc >= n) continue;
            const nIdx = nr * n + nc;
            if (grid[nIdx] <= 0) continue;
            if (nIdx === lastMovedTo && gIdx === lastMovedFrom) continue;
            validMoves.push({ fromIdx: nIdx, toIdx: gIdx });
          }
        }
        if (validMoves.length === 0) break;
        const pick = validMoves[Math.floor(rng() * validMoves.length)];
        grid[pick.toIdx] = grid[pick.fromIdx];
        grid[pick.fromIdx] = GAP_VAL;
        lastMovedFrom = pick.fromIdx;
        lastMovedTo = pick.toIdx;
      }

      if (this._isGridSolved(grid, stage)) continue;

      const sol = this._solveOptimal(grid, stage, 35000);
      if (!sol || sol.moves < spec.minOptimal) continue;

      stage.initialGrid = grid;
      stage.optimalMoves = sol.moves;
      stage.parMoves = sol.moves;
      stage.moveLimit = sol.moves + spec.buffer;
      return stage;
    }

    // Guaranteed fallback if tight minOptimal wasn't met on rare seeds
    const fallbackGrid = [1, 3, 0, 4, 2, 9, 9, 9, 9];
    const fallbackStage = {
      level: spec.level,
      gridSize: 3,
      numTotems: 3,
      numAnchors: 0,
      hasChasm: false,
      chasmIdx: -1,
      numGaps: 1,
      totemGoals: [
        { id: 1, target: 0 },
        { id: 2, target: 1 },
        { id: 3, target: 2 },
      ],
      initialGrid: fallbackGrid,
      optimalMoves: 3,
      parMoves: 3,
      moveLimit: 9,
    };
    return fallbackStage;
  }

  setupWorld() {
    this.time = 0;
    this.stage = this._generateStage(this.level);
    this.grid = this.stage.initialGrid.slice();
    this.movesLeft = this.stage.moveLimit;
    this.movesUsed = 0;
    this.history = [];
    this.activeGapIdx = this.grid.indexOf(GAP_VAL);
    this.hintMove = null;
    this.hintTimer = 0;
    this.slideAnims = [];
    this._prevPointerDown = false;
    this._dragStart = null;
    this._dragConsumed = false;
    this.msgTimer = 0;
    this.msg = this.stage.hasChasm
      ? `Align ${this.stage.numTotems} Totems on altars & slide Rune Bridge onto the Lava Chasm!`
      : `Slide basalt plates to align Totems 1-${this.stage.numTotems} on glowing altars!`;
    this._updateBoardMetrics();
    this.reportScore(0);
  }

  _updateBoardMetrics() {
    const n = this.stage.gridSize;
    const maxBoardPx = n === 3 ? 328 : n === 4 ? 344 : 356;
    const gap = n === 5 ? 6 : 8;
    const cellSize = Math.floor((maxBoardPx - gap * (n - 1)) / n);
    const totalBoard = cellSize * n + gap * (n - 1);
    const ox = Math.round((this.W - totalBoard) / 2);
    const oy = Math.round(74 + (358 - totalBoard) / 2);
    this.boardMetrics = { n, gap, cellSize, totalBoard, ox, oy };
  }

  _getGapIndices() {
    const gaps = [];
    for (let i = 0; i < this.grid.length; i++) {
      if (this.grid[i] === GAP_VAL) gaps.push(i);
    }
    return gaps;
  }

  _countAligned() {
    let aligned = 0;
    for (const g of this.stage.totemGoals) {
      if (this.grid[g.target] === g.id) aligned++;
    }
    const bridged = this.stage.hasChasm ? (this.grid[this.stage.chasmIdx] === BRIDGE_VAL ? 1 : 0) : 0;
    const total = this.stage.numTotems + (this.stage.hasChasm ? 1 : 0);
    return { aligned, bridged, done: aligned + bridged, total };
  }

  _computeScore(progress) {
    return progress.done * 250 + (this.stage.level - 1) * 50;
  }

  _performSlide(fromIdx, toIdx) {
    if (this.ended) return false;
    const { n, cellSize, gap, ox, oy } = this.boardMetrics;
    const val = this.grid[fromIdx];
    if (val <= 0 || this.grid[toIdx] !== GAP_VAL) {
      this.msg = val === ANCHOR_VAL ? 'Obsidian Anchor is immovable!' : 'Cannot slide that plate!';
      this.msgTimer = 2.2;
      this.fx.shake(4, 0.12);
      return false;
    }

    this.history.push({
      grid: this.grid.slice(),
      movesLeft: this.movesLeft,
      movesUsed: this.movesUsed,
      score: this.score,
      activeGapIdx: this.activeGapIdx,
    });

    const fr = Math.floor(fromIdx / n);
    const fc = fromIdx % n;
    const tr = Math.floor(toIdx / n);
    const tc = toIdx % n;

    this.grid[toIdx] = val;
    this.grid[fromIdx] = GAP_VAL;
    this.activeGapIdx = fromIdx;
    this.movesLeft--;
    this.movesUsed++;
    this.hintMove = null;

    this.slideAnims.push({
      toIdx,
      dx: (fc - tc) * (cellSize + gap),
      dy: (fr - tr) * (cellSize + gap),
      t: 0,
      dur: 0.11,
    });

    const px = ox + tc * (cellSize + gap) + cellSize * 0.5;
    const py = oy + tr * (cellSize + gap) + cellSize * 0.5;
    this.fx.burst(px, py, { count: 12, colors: ['#f97316', '#facc15', '#38bdf8'], speed: 140, shape: 'spark' });
    if (this.sound?.click) this.sound.click();

    const progress = this._countAligned();
    if (val >= 1 && val <= this.stage.numTotems && this.stage.totemGoals[val - 1].target === toIdx) {
      this.fx.ring(px, py, { color: '#4ade80', maxRadius: cellSize * 0.72, life: 0.42 });
      this.fx.floatText(px, py - 14, `T${val} ALIGNED!`, '#4ade80', 15);
    } else if (val === BRIDGE_VAL && toIdx === this.stage.chasmIdx) {
      this.fx.ring(px, py, { color: '#fde047', maxRadius: cellSize * 0.78, life: 0.45 });
      this.fx.floatText(px, py - 14, 'CHASM BRIDGED!', '#fde047', 15);
    }

    const baseScore = this._computeScore(progress);
    this.reportScore(baseScore);

    if (progress.done === progress.total) {
      const par = this.stage.parMoves;
      const limit = this.stage.moveLimit;
      const twoStarMax = Math.floor((par + limit) / 2);
      const stars = this.movesUsed <= par ? 3 : this.movesUsed <= twoStarMax ? 2 : 1;
      const bonus = this.movesLeft * 60 + this.stage.level * 100;
      this.reportScore(baseScore + bonus);
      this.fx.burst(this.W * 0.5, this.H * 0.42, {
        count: 36,
        colors: ['#4ade80', '#facc15', '#38bdf8', '#ffffff'],
        speed: 250,
      });
      this.msg = `Stage ${this.stage.level} Cleared! (${stars}★)`;
      this.finishStage(stars);
    } else if (this.movesLeft <= 0) {
      this.msg = 'Out of tectonic shifts! Magma shelf collapsed.';
      this.failGame();
    } else {
      this.msg = `${progress.done}/${progress.total} objectives complete • ${this.movesLeft} moves left`;
      this.msgTimer = 0;
    }
    return true;
  }

  slideFrom(dr, dc) {
    const n = this.stage.gridSize;
    if (this.grid[this.activeGapIdx] !== GAP_VAL) {
      this.activeGapIdx = this.grid.indexOf(GAP_VAL);
    }
    const gr = Math.floor(this.activeGapIdx / n);
    const gc = this.activeGapIdx % n;
    const tr = gr + dr;
    const tc = gc + dc;
    if (tr < 0 || tr >= n || tc < 0 || tc >= n) {
      this.msg = 'Edge of tectonic shelf!';
      this.msgTimer = 1.8;
      this.fx.shake(4, 0.12);
      return false;
    }
    const tIdx = tr * n + tc;
    return this._performSlide(tIdx, this.activeGapIdx);
  }

  undoMove() {
    if (this.ended || this.history.length === 0) return false;
    const prev = this.history.pop();
    this.grid = prev.grid;
    this.movesLeft = prev.movesLeft;
    this.movesUsed = prev.movesUsed;
    this.activeGapIdx = prev.activeGapIdx;
    this.hintMove = null;
    this.slideAnims = [];
    this.reportScore(prev.score);
    this.msg = `Move undone • ${this.movesLeft} moves left`;
    this.msgTimer = 1.8;
    if (this.sound?.click) this.sound.click();
    return true;
  }

  showHint() {
    if (this.ended) return;
    const sol = this._solveOptimal(this.grid, this.stage, 40000);
    if (!sol || !sol.firstMove) {
      this.msg = 'Try undoing a move to open a clearer path!';
      this.msgTimer = 2.5;
      return;
    }
    this.hintMove = sol.firstMove;
    this.hintTimer = 3.2;
    const { fromIdx, dr, dc } = sol.firstMove;
    const val = this.grid[fromIdx];
    const dirLabel = dr === -1 ? 'Down' : dr === 1 ? 'Up' : dc === -1 ? 'Right' : 'Left';
    const pieceLabel =
      val >= 1 && val <= this.stage.numTotems
        ? `Totem T${val}`
        : val === BRIDGE_VAL
          ? 'Rune Bridge'
          : 'Basalt Plate';
    this.msg = `HINT: Slide ${pieceLabel} ${dirLabel} (${sol.moves} move${sol.moves === 1 ? '' : 's'} to clear)`;
    this.msgTimer = 3.2;
  }

  _getActionButtons() {
    const bw = 114;
    const bh = 46;
    const gap = 14;
    const totalW = bw * 4 + gap * 3;
    const startX = Math.round((this.W - totalW) / 2);
    const y = 484;
    return [
      { id: 'undo', label: 'Undo (Z)', x: startX, y, w: bw, h: bh, enabled: this.history.length > 0 },
      { id: 'hint', label: 'Hint (H)', x: startX + (bw + gap), y, w: bw, h: bh, enabled: true },
      { id: 'reset', label: 'Reset (R)', x: startX + (bw + gap) * 2, y, w: bw, h: bh, enabled: true },
      { id: 'pause', label: 'Pause (P)', x: startX + (bw + gap) * 3, y, w: bw, h: bh, enabled: true },
    ];
  }

  _cellAtPointer(px, py) {
    const { n, gap, cellSize, totalBoard, ox, oy } = this.boardMetrics;
    if (px < ox || px > ox + totalBoard || py < oy || py > oy + totalBoard) return -1;
    const col = Math.floor((px - ox) / (cellSize + gap));
    const row = Math.floor((py - oy) / (cellSize + gap));
    if (col < 0 || col >= n || row < 0 || row >= n) return -1;
    const cx = ox + col * (cellSize + gap);
    const cy = oy + row * (cellSize + gap);
    if (px > cx + cellSize || py > cy + cellSize) return -1;
    return row * n + col;
  }

  _handleTap(px, py) {
    const buttons = this._getActionButtons();
    for (const btn of buttons) {
      if (px >= btn.x && px <= btn.x + btn.w && py >= btn.y && py <= btn.y + btn.h) {
        if (btn.id === 'undo') this.undoMove();
        else if (btn.id === 'hint') this.showHint();
        else if (btn.id === 'reset') {
          this.vfx?.reset();
          this.restart();
        } else if (btn.id === 'pause') this.togglePause();
        return;
      }
    }

    const idx = this._cellAtPointer(px, py);
    if (idx === -1) return;

    if (this.grid[idx] === GAP_VAL) {
      this.activeGapIdx = idx;
      this.msg = 'Active magma gap selected.';
      this.msgTimer = 1.4;
      return;
    }

    const n = this.stage.gridSize;
    const r = Math.floor(idx / n);
    const c = idx % n;
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= n || nc < 0 || nc >= n) continue;
      const nIdx = nr * n + nc;
      if (this.grid[nIdx] === GAP_VAL) {
        this._performSlide(idx, nIdx);
        return;
      }
    }

    if (this.grid[idx] === ANCHOR_VAL) {
      this.msg = 'Obsidian Anchor is locked in bedrock!';
      this.msgTimer = 1.8;
      this.fx.shake(4, 0.12);
    } else {
      this.msg = 'Tap or swipe a plate adjacent to a magma gap!';
      this.msgTimer = 1.8;
    }
  }

  update(dt) {
    this.time += dt;
    if (this.hintTimer > 0) {
      this.hintTimer -= dt;
      if (this.hintTimer <= 0) this.hintMove = null;
    }
    if (this.msgTimer > 0) {
      this.msgTimer -= dt;
      if (this.msgTimer <= 0) {
        const prog = this._countAligned();
        this.msg = `${prog.done}/${prog.total} objectives complete • ${this.movesLeft} moves left`;
      }
    }

    for (let i = this.slideAnims.length - 1; i >= 0; i--) {
      this.slideAnims[i].t += dt;
      if (this.slideAnims[i].t >= this.slideAnims[i].dur) {
        this.slideAnims.splice(i, 1);
      }
    }

    // Keyboard controls
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.slideFrom(0, -1);
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.slideFrom(0, 1);
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) this.slideFrom(-1, 0);
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) this.slideFrom(1, 0);
    if (this.input.consumePress('Tab')) {
      const gaps = this._getGapIndices();
      if (gaps.length > 1) {
        const curPos = gaps.indexOf(this.activeGapIdx);
        this.activeGapIdx = gaps[(curPos + 1) % gaps.length];
        this.msg = 'Switched active magma gap.';
        this.msgTimer = 1.2;
      }
    }
    if (this.input.consumePress('KeyZ')) this.undoMove();
    if (this.input.consumePress('KeyH')) this.showHint();

    // Pointer / Touch controls (tap & swipe)
    const p = this.input.pointer;
    if (p.down && !this._prevPointerDown) {
      this._dragStart = { x: p.x, y: p.y, cell: this._cellAtPointer(p.x, p.y) };
      this._dragConsumed = false;
    } else if (p.down && this._dragStart && !this._dragConsumed && this._dragStart.cell !== -1) {
      const dx = p.x - this._dragStart.x;
      const dy = p.y - this._dragStart.y;
      if (Math.hypot(dx, dy) >= 20) {
        const n = this.stage.gridSize;
        const r = Math.floor(this._dragStart.cell / n);
        const c = this._dragStart.cell % n;
        const sr = Math.abs(dy) > Math.abs(dx) ? (dy > 0 ? 1 : -1) : 0;
        const sc = sr === 0 ? (dx > 0 ? 1 : -1) : 0;
        const nr = r + sr;
        const nc = c + sc;
        this._dragConsumed = true;
        if (nr >= 0 && nr < n && nc >= 0 && nc < n) {
          const targetIdx = nr * n + nc;
          if (this.grid[targetIdx] === GAP_VAL) {
            this._performSlide(this._dragStart.cell, targetIdx);
          } else {
            this.fx.shake(3, 0.1);
          }
        }
      }
    } else if (!p.down && this._prevPointerDown) {
      if (this._dragStart && !this._dragConsumed) {
        this._handleTap(p.x, p.y);
      }
      this._dragStart = null;
      this._dragConsumed = false;
    }
    this._prevPointerDown = p.down;
  }

  _drawArchipelagoBackdrop(ctx, w, h) {
    // Twilight sky
    const sky = ctx.createLinearGradient(0, 0, 0, 155);
    sky.addColorStop(0, '#070b14');
    sky.addColorStop(0.65, '#1e1b4b');
    sky.addColorStop(1, '#7c2d12');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, 155);

    // Distant volcanic silhouettes
    ctx.fillStyle = '#181024';
    ctx.beginPath();
    ctx.moveTo(0, 155);
    ctx.lineTo(0, 125);
    ctx.lineTo(85, 92);
    ctx.lineTo(135, 118);
    ctx.lineTo(220, 108);
    ctx.lineTo(290, 155);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(670, 155);
    ctx.lineTo(750, 112);
    ctx.lineTo(825, 84);
    ctx.lineTo(855, 84);
    ctx.lineTo(920, 120);
    ctx.lineTo(960, 110);
    ctx.lineTo(960, 155);
    ctx.closePath();
    ctx.fill();

    // Distant crater glow
    const crater = ctx.createRadialGradient(840, 84, 2, 840, 84, 42);
    crater.addColorStop(0, 'rgba(251, 146, 60, 0.75)');
    crater.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = crater;
    ctx.beginPath();
    ctx.arc(840, 84, 42, 0, Math.PI * 2);
    ctx.fill();

    // Deep-ocean sea
    const sea = ctx.createLinearGradient(0, 150, 0, h);
    sea.addColorStop(0, '#0f2942');
    sea.addColorStop(0.45, '#0a1f36');
    sea.addColorStop(1, '#040d1a');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 150, w, h - 150);

    // Animated ocean wave highlights
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 7; row++) {
      const y = 175 + row * 52;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 32) {
        const wy = y + Math.sin(x * 0.025 + this.time * 1.6 + row * 1.3) * 4;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
    ctx.restore();

    // Drifting volcanic embers
    ctx.save();
    for (let i = 0; i < 16; i++) {
      const ex = ((i * 173 + this.time * (14 + (i % 4) * 5)) % (w + 40)) - 20;
      const ey = h - ((i * 89 + this.time * (22 + (i % 3) * 8)) % h);
      const alpha = 0.25 + 0.35 * Math.sin(this.time * 3 + i);
      ctx.fillStyle = `rgba(251, 146, 60, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(ex, ey, 1.5 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawTotemGlyph(ctx, id, cx, cy, r, aligned) {
    ctx.save();
    ctx.strokeStyle = aligned ? '#fef08a' : '#f8fafc';
    ctx.fillStyle = aligned ? '#fef08a' : '#e2e8f0';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (id === 1) {
      // Sun emblem
      ctx.beginPath();
      ctx.arc(cx, cy - 4, r * 0.36, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r * 0.48, cy - 4 + Math.sin(a) * r * 0.48);
        ctx.lineTo(cx + Math.cos(a) * r * 0.66, cy - 4 + Math.sin(a) * r * 0.66);
        ctx.stroke();
      }
    } else if (id === 2) {
      // Wave emblem
      for (let row = -1; row <= 1; row++) {
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.55, cy - 4 + row * 8);
        ctx.bezierCurveTo(
          cx - r * 0.2,
          cy - 12 + row * 8,
          cx + r * 0.2,
          cy + 4 + row * 8,
          cx + r * 0.55,
          cy - 4 + row * 8
        );
        ctx.stroke();
      }
    } else if (id === 3) {
      // Mountain peak emblem
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.6, cy + r * 0.32);
      ctx.lineTo(cx - r * 0.12, cy - r * 0.48);
      ctx.lineTo(cx + r * 0.12, cy - r * 0.12);
      ctx.lineTo(cx + r * 0.34, cy - r * 0.36);
      ctx.lineTo(cx + r * 0.62, cy + r * 0.32);
      ctx.closePath();
      ctx.stroke();
    } else if (id === 4) {
      // Ember flame emblem
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.56);
      ctx.quadraticCurveTo(cx + r * 0.52, cy - r * 0.08, cx, cy + r * 0.42);
      ctx.quadraticCurveTo(cx - r * 0.52, cy - r * 0.08, cx, cy - r * 0.56);
      ctx.stroke();
    } else {
      // Star diamond emblem
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.56);
      ctx.lineTo(cx + r * 0.46, cy - 4);
      ctx.lineTo(cx, cy + r * 0.48);
      ctx.lineTo(cx - r * 0.46, cy - 4);
      ctx.closePath();
      ctx.stroke();
    }

    ctx.font = `800 ${Math.max(11, Math.round(r * 0.46))}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`T${id}`, cx, cy + r * 0.68);
    ctx.restore();
  }

  draw(ctx) {
    const w = this.W;
    const h = this.H;
    this._drawArchipelagoBackdrop(ctx, w, h);

    const { n, gap, cellSize, totalBoard, ox, oy } = this.boardMetrics;
    const pad = 18;
    const frameX = ox - pad;
    const frameY = oy - pad;
    const frameW = totalBoard + pad * 2;
    const frameH = totalBoard + pad * 2;

    // Shoreline foam ripple around basalt island shelf
    const foamPulse = 4 + Math.sin(this.time * 2.2) * 3;
    ctx.save();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(frameX - 10 - foamPulse, frameY - 8 - foamPulse * 0.5, frameW + 20 + foamPulse * 2, frameH + 26 + foamPulse, 22);
    ctx.stroke();

    // 2.5D extruded basalt cliff base
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.roundRect(frameX - 4, frameY + 12, frameW + 8, frameH + 10, 18);
    ctx.fill();
    ctx.restore();

    // Main volcanic stone frame
    drawBevelBlock(ctx, frameX, frameY, frameW, frameH, '#27272a', '#090d16', 16, '#ea580c');

    // Draw recessed socket indicators (Altars & Lava Chasm)
    for (let i = 0; i < n * n; i++) {
      const r = Math.floor(i / n);
      const c = i % n;
      const x = ox + c * (cellSize + gap);
      const y = oy + r * (cellSize + gap);

      ctx.fillStyle = 'rgba(9, 13, 22, 0.72)';
      ctx.beginPath();
      ctx.roundRect(x, y, cellSize, cellSize, 10);
      ctx.fill();

      const totemGoal = this.stage.totemGoals.find((g) => g.target === i);
      if (totemGoal) {
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(x + 4, y + 4, cellSize - 8, cellSize - 8);
        ctx.restore();
      }
      if (i === this.stage.chasmIdx) {
        // Glowing Lava Chasm fissure beneath
        const pulse = 0.55 + 0.35 * Math.sin(this.time * 4);
        ctx.save();
        ctx.strokeStyle = `rgba(251, 146, 60, ${pulse.toFixed(2)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + 8, y + cellSize * 0.25);
        ctx.lineTo(x + cellSize * 0.45, y + cellSize * 0.52);
        ctx.lineTo(x + cellSize * 0.35, y + cellSize * 0.75);
        ctx.lineTo(x + cellSize - 8, y + cellSize * 0.85);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Build lookup for active slide animations
    const animOffset = new Map();
    for (const a of this.slideAnims) {
      const k = Math.min(1, a.t / a.dur);
      const ease = 1 - Math.pow(1 - k, 3);
      animOffset.set(a.toIdx, { ox: a.dx * (1 - ease), oy: a.dy * (1 - ease) });
    }

    // Draw cells
    for (let i = 0; i < n * n; i++) {
      const r = Math.floor(i / n);
      const c = i % n;
      const val = this.grid[i];
      const off = animOffset.get(i);
      const x = ox + c * (cellSize + gap) + (off ? off.ox : 0);
      const y = oy + r * (cellSize + gap) + (off ? off.oy : 0);

      if (val === GAP_VAL) {
        const isActive = i === this.activeGapIdx;
        const glow = 0.7 + 0.3 * Math.sin(this.time * 5 + i);
        drawBevelBlock(
          ctx,
          x + 2,
          y + 2,
          cellSize - 4,
          cellSize - 4,
          '#f97316',
          '#7c2d12',
          10,
          isActive ? '#fef08a' : `rgba(251, 146, 60, ${glow.toFixed(2)})`
        );
        // Bubbling magma core
        ctx.fillStyle = `rgba(254, 240, 138, ${(0.35 + 0.25 * Math.sin(this.time * 6 + i)).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x + cellSize * 0.38, y + cellSize * 0.44, cellSize * 0.12, 0, Math.PI * 2);
        ctx.arc(x + cellSize * 0.66, y + cellSize * 0.62, cellSize * 0.08, 0, Math.PI * 2);
        ctx.fill();
      } else if (val === ANCHOR_VAL) {
        // Immovable Obsidian Anchor pillar
        drawBevelBlock(ctx, x, y, cellSize, cellSize, '#312e81', '#09090b', 10, '#6366f1');
        ctx.save();
        ctx.fillStyle = '#1e1b4b';
        ctx.beginPath();
        ctx.moveTo(x + cellSize * 0.5, y + cellSize * 0.16);
        ctx.lineTo(x + cellSize * 0.78, y + cellSize * 0.48);
        ctx.lineTo(x + cellSize * 0.66, y + cellSize * 0.82);
        ctx.lineTo(x + cellSize * 0.34, y + cellSize * 0.82);
        ctx.lineTo(x + cellSize * 0.22, y + cellSize * 0.48);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#a5b4fc';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      } else if (val === BRIDGE_VAL) {
        const bridged = i === this.stage.chasmIdx;
        drawBevelBlock(
          ctx,
          x,
          y,
          cellSize,
          cellSize,
          bridged ? '#16a34a' : '#0284c7',
          bridged ? '#14532d' : '#0c4a6e',
          10,
          bridged ? '#fde047' : '#7dd3fc'
        );
        // Causeway rune lines
        ctx.save();
        ctx.strokeStyle = bridged ? '#fef08a' : '#bae6fd';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + cellSize * 0.2, y + cellSize * 0.36);
        ctx.lineTo(x + cellSize * 0.8, y + cellSize * 0.36);
        ctx.moveTo(x + cellSize * 0.2, y + cellSize * 0.64);
        ctx.lineTo(x + cellSize * 0.8, y + cellSize * 0.64);
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.font = `800 ${Math.max(11, Math.round(cellSize * 0.16))}px Inter, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('BRIDGE', x + cellSize * 0.5, y + cellSize * 0.5);
        ctx.restore();
      } else if (val >= 1 && val <= this.stage.numTotems) {
        const aligned = this.stage.totemGoals[val - 1].target === i;
        const pal = TOTEM_COLORS[(val - 1) % TOTEM_COLORS.length];
        drawBevelBlock(
          ctx,
          x,
          y,
          cellSize,
          cellSize,
          aligned ? '#22c55e' : pal.top,
          aligned ? '#15803d' : pal.bot,
          10,
          aligned ? '#fde047' : pal.rim
        );
        this._drawTotemGlyph(ctx, val, x + cellSize * 0.5, y + cellSize * 0.46, cellSize * 0.34, aligned);
      } else {
        // Movable basalt plate
        drawBevelBlock(ctx, x, y, cellSize, cellSize, '#475569', '#1e293b', 10, '#94a3b8');
        ctx.save();
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x + cellSize * 0.22, y + cellSize * 0.3);
        ctx.lineTo(x + cellSize * 0.48, y + cellSize * 0.52);
        ctx.lineTo(x + cellSize * 0.72, y + cellSize * 0.42);
        ctx.stroke();
        ctx.restore();
      }

      // Altar target badge on unoccupied or non-matching target cells
      const targetGoal = this.stage.totemGoals.find((g) => g.target === i);
      if (targetGoal && val !== targetGoal.id && val !== GAP_VAL) {
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.beginPath();
        ctx.roundRect(x + 4, y + 4, 24, 18, 5);
        ctx.fill();
        ctx.fillStyle = '#7dd3fc';
        ctx.font = '800 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`T${targetGoal.id}`, x + 16, y + 13);
        ctx.restore();
      } else if (i === this.stage.chasmIdx && val !== BRIDGE_VAL && val !== GAP_VAL) {
        ctx.save();
        ctx.fillStyle = 'rgba(124, 45, 18, 0.9)';
        ctx.beginPath();
        ctx.roundRect(x + 4, y + 4, 34, 18, 5);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.font = '800 9px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('CHASM', x + 21, y + 13);
        ctx.restore();
      }
    }

    // Hint overlay arrow
    if (this.hintMove) {
      const { fromIdx, dr, dc } = this.hintMove;
      const fr = Math.floor(fromIdx / n);
      const fc = fromIdx % n;
      const hx = ox + fc * (cellSize + gap);
      const hy = oy + fr * (cellSize + gap);
      const pulse = 0.55 + 0.45 * Math.sin(this.time * 8);
      ctx.save();
      ctx.strokeStyle = `rgba(250, 204, 21, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(hx - 2, hy - 2, cellSize + 4, cellSize + 4, 12);
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.font = '900 22px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const arrow = dr === -1 ? '↓' : dr === 1 ? '↑' : dc === -1 ? '→' : '←';
      ctx.fillText(arrow, hx + cellSize * 0.5, hy + cellSize * 0.22);
      ctx.restore();
    }

    // Status banner
    ctx.save();
    ctx.fillStyle = 'rgba(10, 15, 28, 0.84)';
    ctx.beginPath();
    ctx.roundRect(w * 0.5 - 310, 444, 620, 30, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.42)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.font = '700 13px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.msg, w * 0.5, 459, 596);
    ctx.restore();

    // Touch-friendly action bar (>= 44px height)
    const buttons = this._getActionButtons();
    for (const btn of buttons) {
      drawBevelBlock(
        ctx,
        btn.x,
        btn.y,
        btn.w,
        btn.h,
        btn.enabled ? '#334155' : '#1e293b',
        btn.enabled ? '#0f172a' : '#090d16',
        10,
        btn.enabled ? '#38bdf8' : '#334155'
      );
      ctx.save();
      ctx.fillStyle = btn.enabled ? '#f8fafc' : '#64748b';
      ctx.font = '700 13px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(btn.label, btn.x + btn.w * 0.5, btn.y + btn.h * 0.5);
      ctx.restore();
    }

    const prog = this._countAligned();
    drawGlassHud(
      ctx,
      w,
      'Tectonic Shift',
      [
        { text: `Stage ${this.stage.level}/30`, color: '#38bdf8' },
        { text: `Moves ${this.movesLeft} (Par ${this.stage.parMoves})`, color: this.movesLeft <= 3 ? '#fb7185' : '#facc15' },
        { text: `Objectives ${prog.done}/${prog.total}`, color: '#4ade80' },
      ],
      `Score: ${this.score}`
    );
  }
}

export default TectonicShift;
