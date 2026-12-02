import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';

export class BoardquestParty extends BaseThreeGame {
  getControls() {
    return 'Local 2P / AI Bot Party • Space: Roll Dice & Advance • Reach Tile 12 First • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x312e81, fogColor: 0x312e81, fogDensity: 0.007, skyColor: 0xa5b4fc, groundColor: 0x1e1b4b, sunColor: 0xfef08a };
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    for (let i = 0; i <= 12; i++) {
      const tile = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.3, 2.2), new THREE.MeshStandardMaterial({ color: i === 12 ? 0x22c55e : (i % 2 === 0 ? 0x38bdf8 : 0xa855f7) }));
      tile.position.set((i - 6) * 2.1, 0, 0); scene.add(tile);
    }
    this.p1Tile = 0; this.p2Tile = 0; this.turn = 1;
    this.m1 = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.4, 12), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
    this.m2 = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.4, 12), new THREE.MeshStandardMaterial({ color: 0xf43f5e }));
    scene.add(this.m1, this.m2);
    camera.position.set(0, 12, 16); camera.lookAt(0, 0, 0);
  }
  update() {
    if (this.input.consumePress('Space')) {
      const roll = 2 + Math.floor(Math.random() * 4);
      this.p1Tile = Math.min(12, this.p1Tile + roll);
      this.sound?.score?.();
      if (this.p1Tile < 12) {
        const botRoll = 1 + Math.floor(Math.random() * 3);
        this.p2Tile = Math.min(12, this.p2Tile + botRoll);
      }
    }
    this.m1.position.set((this.p1Tile - 6) * 2.1, 0.9, -0.5);
    this.m2.position.set((this.p2Tile - 6) * 2.1, 0.9, 0.5);
    this.reportScore(this.p1Tile * 100);
    this.renderHud(`BOARDQUEST PARTY (LOCAL 2P/AI) | P1 TILE:${this.p1Tile}/12 | BOT TILE:${this.p2Tile}/12 | SPACE: ROLL`);
    if (this.p1Tile >= 12) this.finishStage(3);
    else if (this.p2Tile >= 12) this.failGame('AI Bot reached the finish tile first!');
  }
}
export default BoardquestParty;
