import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class StackerSkyscraper extends BaseThreeGame {
  getControls() {
    return 'Space: Drop Sliding Floor Block • Stack 6 Floors High • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x0f172a, fogColor: 0x1e293b, fogDensity: 0.008, skyColor: 0x38bdf8, groundColor: 0x1e293b, sunColor: 0xfef08a };
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    const stoneTex = createSurfaceTexture('stone', 6, 6);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: stoneTex, color: 0x1e293b, roughness: 0.85 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.5; ground.receiveShadow = true; scene.add(ground);
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1, 4.2), new THREE.MeshStandardMaterial({ map: stoneTex, color: 0x475569, roughness: 0.6 }));
    scene.add(base);
    this.mover = new THREE.Mesh(new THREE.BoxGeometry(4, 0.96, 4), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.25, roughness: 0.25, metalness: 0.4 }));
    this.floors = 1; this.mx = -5; this.dir = 1;
    this.mover.position.set(this.mx, 1, 0); scene.add(this.mover);
    camera.position.set(0, 7, 13); camera.lookAt(0, 2, 0);
  }
  update(dt) {
    this.mx += this.dir * 6 * dt;
    if (this.mx > 5 || this.mx < -5) this.dir *= -1;
    this.mover.position.set(this.mx, this.floors, 0);
    if (this.input.consumePress('Space')) {
      const col = this.floors % 2 === 0 ? 0x38bdf8 : 0xa855f7;
      const placed = new THREE.Mesh(new THREE.BoxGeometry(4, 0.96, 4), new THREE.MeshStandardMaterial({ color: col, roughness: 0.3, metalness: 0.35 }));
      placed.position.set(this.mx, this.floors, 0);
      this.ctx3d.scene.add(placed);
      this.fx3d?.spawn(this.mx, this.floors + 0.5, 0, { count: 16, color: 0xfacc15, speed: 6 });
      this.floors++; this.sound?.collect?.();
      this.ctx3d.camera.position.y = 6 + this.floors * 0.7;
    }
    this.reportScore((this.floors - 1) * 200);
    this.renderHud(`STACKER SKYSCRAPER | FLOORS:${this.floors - 1}/6 | SPACE: DROP BLOCK`);
    if (this.floors >= 7) this.finishStage(3);
  }
}
export default StackerSkyscraper;
