import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';

export class StackerSkyscraper extends BaseThreeGame {
  getControls() {
    return 'Space: Drop Sliding Floor Block • Stack 6 Floors High • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x0f172a, fogColor: 0x1e293b, fogDensity: 0.008, skyColor: 0x38bdf8, groundColor: 0x1e293b, sunColor: 0xfef08a };
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    const base = new THREE.Mesh(new THREE.BoxGeometry(4, 1, 4), new THREE.MeshStandardMaterial({ color: 0x334155 }));
    scene.add(base);
    this.mover = new THREE.Mesh(new THREE.BoxGeometry(4, 1, 4), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
    this.floors = 1; this.mx = -5; this.dir = 1;
    this.mover.position.set(this.mx, 1, 0); scene.add(this.mover);
    camera.position.set(0, 7, 13); camera.lookAt(0, 2, 0);
  }
  update(dt) {
    this.mx += this.dir * 6 * dt;
    if (this.mx > 5 || this.mx < -5) this.dir *= -1;
    this.mover.position.set(this.mx, this.floors, 0);
    if (this.input.consumePress('Space')) {
      const placed = new THREE.Mesh(new THREE.BoxGeometry(4, 1, 4), new THREE.MeshStandardMaterial({ color: this.floors % 2 === 0 ? 0x38bdf8 : 0xa855f7 }));
      placed.position.set(this.mx, this.floors, 0);
      this.ctx3d.scene.add(placed);
      this.floors++; this.sound?.collect?.();
    }
    this.reportScore((this.floors - 1) * 200);
    this.renderHud(`STACKER SKYSCRAPER | FLOORS:${this.floors - 1}/6 | SPACE: DROP BLOCK`);
    if (this.floors >= 7) this.finishStage(3);
  }
}
export default StackerSkyscraper;
