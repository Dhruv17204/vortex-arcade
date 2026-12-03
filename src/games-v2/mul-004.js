import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class BoardquestParty extends BaseThreeGame {
  getControls() {
    return 'Local 2P / AI Bot Party • Space: Roll Dice & Advance • Reach Tile 12 First • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x312e81, fogColor: 0x312e81, fogDensity: 0.007, skyColor: 0xa5b4fc, groundColor: 0x1e1b4b, sunColor: 0xfef08a };
  }
  _buildPawn(color) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.25 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.35, 16), mat);
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.0, 14), mat);
    body.position.y = 0.65;
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), mat);
    crown.position.y = 1.25;
    g.add(base, body, crown);
    return g;
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    const boardTex = createSurfaceTexture('stone', 6, 3);
    const table = new THREE.Mesh(new THREE.BoxGeometry(32, 0.6, 12), new THREE.MeshStandardMaterial({ map: boardTex, color: 0x1e1b4b, roughness: 0.8 }));
    table.position.y = -0.45; scene.add(table);
    for (let i = 0; i <= 12; i++) {
      const col = i === 12 ? 0x22c55e : (i % 2 === 0 ? 0x38bdf8 : 0xa855f7);
      const tile = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.34, 2.5), new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.2 }));
      tile.position.set((i - 6) * 2.1, 0, 0); scene.add(tile);
    }
    this.p1Tile = 0; this.p2Tile = 0; this.turn = 1; this.t = 0;
    this.m1 = this._buildPawn(0xfacc15);
    this.m2 = this._buildPawn(0xf43f5e);
    this.dice = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 }));
    this.dice.position.set(0, 3.6, 0);
    scene.add(this.m1, this.m2, this.dice);
    camera.position.set(0, 12, 16); camera.lookAt(0, 0, 0);
  }
  update(dt = 0.016) {
    this.t += dt;
    this.dice.rotation.x += dt * 1.4; this.dice.rotation.y += dt * 2.1;
    if (this.input.consumePress('Space')) {
      const roll = 2 + Math.floor(Math.random() * 4);
      this.p1Tile = Math.min(12, this.p1Tile + roll);
      this.sound?.score?.();
      this.fx3d?.spawn((this.p1Tile - 6) * 2.1, 1.5, -0.5, { count: 16, color: 0xfacc15, speed: 6 });
      this.dice.rotation.set(roll * 1.2, roll * 0.9, 0);
      if (this.p1Tile < 12) {
        const botRoll = 1 + Math.floor(Math.random() * 3);
        this.p2Tile = Math.min(12, this.p2Tile + botRoll);
      }
    }
    this.m1.position.set((this.p1Tile - 6) * 2.1, 0.36 + Math.abs(Math.sin(this.t * 4)) * 0.1, -0.5);
    this.m2.position.set((this.p2Tile - 6) * 2.1, 0.36, 0.5);
    this.reportScore(this.p1Tile * 100);
    this.renderHud(`BOARDQUEST PARTY (LOCAL 2P/AI) | P1 TILE:${this.p1Tile}/12 | BOT TILE:${this.p2Tile}/12 | SPACE: ROLL`);
    if (this.p1Tile >= 12) this.finishStage(3);
    else if (this.p2Tile >= 12) this.failGame('AI Bot reached the finish tile first!');
  }
}
export default BoardquestParty;
