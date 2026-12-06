import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createPBRTextureSet, buildFloatingClouds, buildCitySkyline } from '../shared/v2/three-kit.js';

export class SkyportMetropolis extends BaseThreeGame {
  getControls() {
    return 'WASD/Arrows: Move Cursor • 1: Residential • 2: Commercial • 3: Industrial • 4: Solar Power • E: Toggle Green Policy • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x0f172a, fogColor: 0x1e293b, fogDensity: 0.007, skyColor: 0x38bdf8, groundColor: 0x1e293b, sunColor: 0xfef08a };
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    this.grid = Array.from({ length: 6 }, () => Array(6).fill(null));
    this.cx = 2; this.cz = 2;
    this.funds = 400; this.pop = 10; this.power = 4; this.greenPolicy = false;
    this.tickTimer = 0;

    const cityPbr = createPBRTextureSet('stone', 6, 6);
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(26, 1, 26),
      new THREE.MeshStandardMaterial({ map: cityPbr.map, normalMap: cityPbr.normalMap, roughnessMap: cityPbr.roughnessMap, color: 0x475569, roughness: 0.78 })
    );
    base.position.y = -0.5; base.receiveShadow = true;
    const rim = new THREE.Mesh(new THREE.BoxGeometry(26.6, 0.35, 26.6), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    rim.position.y = -0.15;
    scene.add(base, rim);
    buildFloatingClouds(scene, { count: 12, radius: 70, yMin: -6, yMax: 16 });
    buildCitySkyline(scene, { count: 18, minRadius: 38, maxRadius: 85, neon: true });

    this.cursor = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 0.3, 3.6),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.65 })
    );
    scene.add(this.cursor);
    this.buildings = new THREE.Group();
    scene.add(this.buildings);
    camera.position.set(0, 19, 20);
    camera.lookAt(0, 0, 0);
  }
  placeZone(kind) {
    if (this.grid[this.cz][this.cx]) return;
    const costs = { R: 60, C: 80, I: 90, P: 100 };
    if (this.funds < costs[kind]) return;
    this.funds -= costs[kind];
    this.grid[this.cz][this.cx] = kind;
    if (kind === 'P') this.power += 5;
    if (kind === 'R') this.pop += 25;

    const colors = { R: 0x22c55e, C: 0x38bdf8, I: 0xf59e0b, P: 0xeab308 };
    const h = kind === 'C' ? 3.8 : (kind === 'I' ? 2.6 : (kind === 'R' ? 2.2 : 1.4));
    const bx = (this.cx - 2.5) * 4;
    const bz = (this.cz - 2.5) * 4;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(2.8, h, 2.8), new THREE.MeshStandardMaterial({ color: colors[kind], metalness: kind === 'C' ? 0.55 : 0.25, roughness: 0.35 }));
    mesh.position.set(bx, h / 2, bz);
    const roof = new THREE.Mesh(
      kind === 'P' ? new THREE.BoxGeometry(2.4, 0.2, 2.4) : new THREE.BoxGeometry(2.0, 0.35, 2.0),
      new THREE.MeshStandardMaterial({ color: kind === 'P' ? 0x0284c7 : 0xf8fafc, emissive: kind === 'C' ? 0x38bdf8 : 0x000000, emissiveIntensity: 0.3 })
    );
    roof.position.set(bx, h + 0.15, bz);
    this.buildings.add(mesh, roof);
    this.fx3d?.spawn(bx, h, bz, { count: 12, color: colors[kind], speed: 7 });
    this.sound?.collect?.();
  }
  update(dt) {
    if (this.input.consumePress('KeyA') || this.input.consumePress('ArrowLeft')) this.cx = Math.max(0, this.cx - 1);
    if (this.input.consumePress('KeyD') || this.input.consumePress('ArrowRight')) this.cx = Math.min(5, this.cx + 1);
    if (this.input.consumePress('KeyW') || this.input.consumePress('ArrowUp')) this.cz = Math.max(0, this.cz - 1);
    if (this.input.consumePress('KeyS') || this.input.consumePress('ArrowDown')) this.cz = Math.min(5, this.cz + 1);
    if (this.input.consumePress('Digit1')) this.placeZone('R');
    if (this.input.consumePress('Digit2')) this.placeZone('C');
    if (this.input.consumePress('Digit3')) this.placeZone('I');
    if (this.input.consumePress('Digit4')) this.placeZone('P');
    if (this.input.consumePress('KeyE')) { this.greenPolicy = !this.greenPolicy; this.sound?.click?.(); }

    this.cursor.position.set((this.cx - 2.5) * 4, 0.15, (this.cz - 2.5) * 4);
    this.tickTimer += dt;
    if (this.tickTimer >= 1.0) {
      this.tickTimer = 0;
      let r = 0, c = 0, ind = 0;
      for (const row of this.grid) for (const cell of row) {
        if (cell === 'R') r++; else if (cell === 'C') c++; else if (cell === 'I') ind++;
      }
      const powered = this.power >= r + c + ind;
      const income = powered ? (c * 24 + ind * 30 + (this.greenPolicy ? 10 : 0)) : 8;
      this.funds += income;
      if (powered && r > 0) this.pop += r * (this.greenPolicy ? 8 : 5);
    }
    this.reportScore(this.pop * 5 + this.funds);
    this.renderHud(`SKYPORT METROPOLIS | POP: ${this.pop}/180 | $${this.funds} | PWR: ${this.power} | POLICY: ${this.greenPolicy ? 'GREEN' : 'STD'}`);
    if (this.pop >= 180) this.finishStage(3);
  }
}
export default SkyportMetropolis;
