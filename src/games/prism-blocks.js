// 101 — Prism Blocks: AAA 3D Crystalline Polyomino Puzzle (30 Stages)
import * as THREE from 'three';
import {
  createThreeContext,
  createPBRTextureSet,
  createThreeParticlePool,
  createHudOverlay
} from '../shared/v2/three-kit.js';

const SHAPES = [
  { cells: [[0, 0]], color: 0x38bdf8, hex: '#38bdf8' },
  { cells: [[0, 0], [1, 0]], color: 0xfbbf24, hex: '#fbbf24' },
  { cells: [[0, 0], [0, 1]], color: 0x34d399, hex: '#34d399' },
  { cells: [[0, 0], [1, 0], [2, 0]], color: 0xf472b6, hex: '#f472b6' },
  { cells: [[0, 0], [0, 1], [0, 2]], color: 0xa78bfa, hex: '#a78bfa' },
  { cells: [[0, 0], [1, 0], [0, 1], [1, 1]], color: 0xfb7185, hex: '#fb7185' },
  { cells: [[0, 0], [1, 0], [1, 1]], color: 0x60a5fa, hex: '#60a5fa' },
  { cells: [[0, 0], [1, 0], [2, 0], [1, 1]], color: 0xf59e0b, hex: '#f59e0b' }
];

export class PrismBlocks {
  constructor() {
    this.canvas = null;
    this.sound = null;
    this.onScore = null;
    this.onGameOver = null;
    this.onStageComplete = null;

    this.running = false;
    this.paused = false;
    this.quality = 'ULTRA';
    this.animId = null;
    this.listenersAttached = false;

    this.currentLevel = 1;
    this.score = 0;
    this.targetScore = 400;
    this.gridSize = 8;
    this.grid = [];
    this.cellMeshes = [];
    this.previewMeshes = [];
    this.tray = [];
    this.selectedTrayIdx = 0;
    this.cursor = { r: 3, c: 3 };
    this.combo = 0;
    this.time = 0;

    this.ndc = new THREE.Vector2(0, 0);
    this.raycaster = new THREE.Raycaster();
    this.boardPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    this.three = null;
    this.hud = null;
    this.vfx = null;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleMouseDown = this.handleMouseDown.bind(this);
    this.handleResize = this.handleResize.bind(this);
  }

  getControls() {
    return 'Mouse: Hover & Click Grid | 1/2/3: Select Crystal Piece | Arrows/WASD + Space: Place | P: Pause | R: Restart';
  }

  init(canvas, sound, onScore, onGameOver, onStageComplete) {
    this.canvas = canvas;
    this.sound = sound;
    this.onScore = onScore;
    this.onGameOver = onGameOver;
    this.onStageComplete = onStageComplete;

    this.three = createThreeContext(canvas, {
      quality: this.quality,
      bg: 0x0b1022,
      skyColor: 0x312e81,
      groundColor: 0x0f172a,
      fogColor: 0x0b1022,
      fogDensity: 0.014,
      fov: 44,
      sunIntensity: 1.8,
      bloomStrength: 0.35,
      bloomThreshold: 1.05
    });
    this.hud = createHudOverlay(canvas);
    this.vfx = createThreeParticlePool(this.three.scene, 240);

    this.attachListeners();
    this.loadLevel(1);
    this.running = true;
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  start() {}

  setQuality(q) {
    this.quality = q;
    this.three?.setQuality(q);
  }

  togglePause() {
    this.paused = !this.paused;
    this.hud?.banner(this.paused ? 'PAUSED' : '');
  }

  attachListeners() {
    if (this.listenersAttached) return;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('resize', this.handleResize);
    if (this.canvas) {
      this.canvas.addEventListener('mousemove', this.handleMouseMove);
      this.canvas.addEventListener('mousedown', this.handleMouseDown);
    }
    this.listenersAttached = true;
  }

  handleResize() {
    this.three?.resize();
  }

  cellToWorld(r, c) {
    return { x: (c - 3.5) * 1.15, z: (r - 3.5) * 1.15 };
  }

  worldToCell(x, z) {
    const c = Math.round(x / 1.15 + 3.5);
    const r = Math.round(z / 1.15 + 3.5);
    if (r >= 0 && r < this.gridSize && c >= 0 && c < this.gridSize) return { r, c };
    return null;
  }

  handleMouseMove(e) {
    if (!this.canvas || !this.three) return;
    const rect = this.canvas.getBoundingClientRect();
    this.ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.ndc, this.three.camera);
    const pt = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.boardPlane, pt)) {
      const cell = this.worldToCell(pt.x, pt.z);
      if (cell) this.cursor = cell;
    }
  }

  handleMouseDown() {
    if (this.paused || !this.running) return;
    this.placeSelected();
  }

  handleKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.code === 'KeyP') this.togglePause();
    if (e.code === 'KeyR') this.loadLevel(this.currentLevel);
    if (e.code === 'Digit1') this.selectedTrayIdx = 0;
    if (e.code === 'Digit2') this.selectedTrayIdx = 1;
    if (e.code === 'Digit3') this.selectedTrayIdx = 2;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') this.cursor.r = Math.max(0, this.cursor.r - 1);
    if (e.code === 'ArrowDown' || e.code === 'KeyS') this.cursor.r = Math.min(this.gridSize - 1, this.cursor.r + 1);
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.cursor.c = Math.max(0, this.cursor.c - 1);
    if (e.code === 'ArrowRight' || e.code === 'KeyD') this.cursor.c = Math.min(this.gridSize - 1, this.cursor.c + 1);
    if (e.code === 'Space') this.placeSelected();
  }

  canPlace(piece, r0, c0) {
    if (!piece) return false;
    for (const [dc, dr] of piece.cells) {
      const r = r0 + dr;
      const c = c0 + dc;
      if (r < 0 || r >= this.gridSize || c < 0 || c >= this.gridSize) return false;
      if (this.grid[r][c]) return false;
    }
    return true;
  }

  placeSelected() {
    const piece = this.tray[this.selectedTrayIdx];
    if (!piece || !this.canPlace(piece, this.cursor.r, this.cursor.c)) return;

    for (const [dc, dr] of piece.cells) {
      const r = this.cursor.r + dr;
      const c = this.cursor.c + dc;
      this.grid[r][c] = piece;
      const { x, z } = this.cellToWorld(r, c);
      this.vfx?.spawn(x, 0.7, z, { count: 10, color: piece.hex, speed: 5 });
    }
    if (this.sound?.click) this.sound.click();

    this.score += piece.cells.length * 20;
    this.tray[this.selectedTrayIdx] = null;
    if (this.tray.every((t) => !t)) this.refillTray();
    else this.selectedTrayIdx = this.tray.findIndex(Boolean);

    this.clearCompletedLines();
    this.syncBoardMeshes();
    if (this.onScore) this.onScore(this.score);

    if (this.score >= this.targetScore) {
      if (this.onStageComplete) this.onStageComplete({ stage: this.currentLevel, score: this.score });
      else this.loadLevel(this.currentLevel + 1);
    }
  }

  clearCompletedLines() {
    const fullRows = [];
    const fullCols = [];
    for (let r = 0; r < this.gridSize; r++) {
      if (this.grid[r].every(Boolean)) fullRows.push(r);
    }
    for (let c = 0; c < this.gridSize; c++) {
      let full = true;
      for (let r = 0; r < this.gridSize; r++) if (!this.grid[r][c]) full = false;
      if (full) fullCols.push(c);
    }
    const cleared = fullRows.length + fullCols.length;
    if (cleared > 0) {
      this.combo += cleared;
      this.score += cleared * 120;
      for (const r of fullRows) {
        for (let c = 0; c < this.gridSize; c++) {
          const { x, z } = this.cellToWorld(r, c);
          this.vfx?.spawn(x, 0.8, z, { count: 14, color: '#facc15', speed: 8 });
          this.grid[r][c] = null;
        }
      }
      for (const c of fullCols) {
        for (let r = 0; r < this.gridSize; r++) {
          const { x, z } = this.cellToWorld(r, c);
          this.vfx?.spawn(x, 0.8, z, { count: 14, color: '#38bdf8', speed: 8 });
          this.grid[r][c] = null;
        }
      }
    }
  }

  refillTray() {
    this.tray = [0, 1, 2].map(() => SHAPES[Math.floor(Math.random() * SHAPES.length)]);
    this.selectedTrayIdx = 0;
  }

  loadLevel(level) {
    this.currentLevel = Math.max(1, Math.min(30, level));
    this.targetScore = this.score + 400 + this.currentLevel * 120;
    this.grid = Array.from({ length: this.gridSize }, () => Array(this.gridSize).fill(null));
    this.refillTray();

    const { scene, camera } = this.three;
    const vfxPoints = this.vfx?.points;
    for (let i = scene.children.length - 1; i >= 0; i--) {
      const ch = scene.children[i];
      if (!ch.isLight && ch !== vfxPoints && !(ch.geometry?.type === 'SphereGeometry' && ch.material?.side === THREE.BackSide)) {
        scene.remove(ch);
      }
    }

    // Obsidian PBR Board Pedestal
    const cyberPbr = createPBRTextureSet('cyber', 4, 4);
    const pedestal = new THREE.Mesh(
      new THREE.BoxGeometry(10.6, 0.7, 10.6),
      new THREE.MeshStandardMaterial({ map: cyberPbr.map, normalMap: cyberPbr.normalMap, metalness: 0.72, roughness: 0.25 })
    );
    pedestal.position.y = -0.38;
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    // 8x8 Glowing Cell Tiles
    const slotGeo = new THREE.BoxGeometry(1.02, 0.08, 1.02);
    const slotMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.35 });
    for (let r = 0; r < this.gridSize; r++) {
      for (let c = 0; c < this.gridSize; c++) {
        const { x, z } = this.cellToWorld(r, c);
        const tile = new THREE.Mesh(slotGeo, slotMat);
        tile.position.set(x, 0, z);
        tile.receiveShadow = true;
        scene.add(tile);
      }
    }

    this.cellMeshes = [];
    this.previewMeshes = [];
    this.syncBoardMeshes();

    camera.position.set(0, 12.5, 10.5);
    camera.lookAt(0, 0, 0);
    this.hud?.banner('');
  }

  syncBoardMeshes() {
    const { scene } = this.three;
    for (const m of this.cellMeshes) scene.remove(m);
    this.cellMeshes = [];

    const geo = new THREE.BoxGeometry(0.95, 0.85, 0.95);
    for (let r = 0; r < this.gridSize; r++) {
      for (let c = 0; c < this.gridSize; c++) {
        const cell = this.grid[r][c];
        if (!cell) continue;
        const { x, z } = this.cellToWorld(r, c);
        const mat = new THREE.MeshPhysicalMaterial({
          color: cell.color,
          emissive: cell.color,
          emissiveIntensity: 0.45,
          metalness: 0.2,
          roughness: 0.1,
          clearcoat: 1.0,
          clearcoatRoughness: 0.05
        });
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, 0.48, z);
        m.castShadow = true;
        scene.add(m);
        this.cellMeshes.push(m);
      }
    }
  }

  updatePreview() {
    const { scene } = this.three;
    for (const m of this.previewMeshes) scene.remove(m);
    this.previewMeshes = [];
    const piece = this.tray[this.selectedTrayIdx];
    if (!piece) return;
    const valid = this.canPlace(piece, this.cursor.r, this.cursor.c);
    const geo = new THREE.BoxGeometry(0.92, 0.72, 0.92);
    const mat = new THREE.MeshBasicMaterial({
      color: valid ? piece.color : 0xef4444,
      transparent: true,
      opacity: 0.48 + Math.sin(this.time * 6) * 0.14
    });
    for (const [dc, dr] of piece.cells) {
      const r = this.cursor.r + dr;
      const c = this.cursor.c + dc;
      if (r >= 0 && r < this.gridSize && c >= 0 && c < this.gridSize) {
        const { x, z } = this.cellToWorld(r, c);
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, 0.42, z);
        scene.add(m);
        this.previewMeshes.push(m);
      }
    }
  }

  update(dt) {
    if (this.paused || !this.running) return;
    this.time += dt;
    this.updatePreview();
    this.vfx?.update(dt);
    const trayStr = this.tray.map((t, i) => (t ? `[${i + 1}] ${t.cells.length}x` : `[${i + 1}] -`)).join('  ');
    this.hud?.update([
      { label: `STAGE ${this.currentLevel}/30`, value: 'PRISM BLOCKS 3D', color: '#ffc94a' },
      { label: 'SCORE', value: `${this.score} / ${this.targetScore}`, color: '#38bdf8' },
      { label: 'TRAY', value: trayStr, color: '#ffb36d' }
    ]);
  }

  loop(now) {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.update(dt);
    if (this.three) this.three.renderer.render(this.three.scene, this.three.camera);
    this.animId = requestAnimationFrame((t) => this.loop(t));
  }

  cleanup() {
    this.running = false;
    if (this.animId) cancelAnimationFrame(this.animId);
    if (this.listenersAttached) {
      window.removeEventListener('keydown', this.handleKeyDown);
      window.removeEventListener('resize', this.handleResize);
      if (this.canvas) {
        this.canvas.removeEventListener('mousemove', this.handleMouseMove);
        this.canvas.removeEventListener('mousedown', this.handleMouseDown);
      }
      this.listenersAttached = false;
    }
    this.hud?.cleanup();
    this.three?.cleanup();
    this.three = null;
  }

  destroy() {
    this.cleanup();
  }
}
