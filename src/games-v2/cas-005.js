import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class SpiralTowerPlunge extends BaseThreeGame {
  getControls() {
    return 'A/D or Left/Right: Rotate Helix Tower • Align Ball with Gaps to Plunge 5 Floors • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x0f172a, fogColor: 0x1e293b, fogDensity: 0.01, skyColor: 0x38bdf8, groundColor: 0x0f172a, sunColor: 0xfef08a };
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    const stoneTex = createSurfaceTexture('stone', 4, 8);
    this.tower = new THREE.Group();
    scene.add(this.tower);
    // Central core spire column
    const core = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 24, 16), new THREE.MeshStandardMaterial({ map: stoneTex, color: 0x475569, roughness: 0.7 }));
    core.position.y = -8;
    this.tower.add(core);
    for (let i = 0; i < 6; i++) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.1, 0.45, 24, 1, false, 0, Math.PI * 1.4), new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x38bdf8 : 0xa855f7, emissive: i % 2 === 0 ? 0x075985 : 0x581c87, emissiveIntensity: 0.35, roughness: 0.35 }));
      disc.position.y = -i * 3;
      disc.rotation.y = i * 1.1;
      this.tower.add(disc);
    }
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 16), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.35, metalness: 0.3, roughness: 0.2 }));
    this.by = 2; this.vy = 0; this.floors = 0;
    scene.add(this.ball);
    camera.position.set(0, 6, 13); camera.lookAt(0, 0, 0);
  }
  update(dt) {
    const rot = (this.input.anyDown(['KeyD', 'ArrowRight']) ? 1 : 0) - (this.input.anyDown(['KeyA', 'ArrowLeft']) ? 1 : 0);
    this.tower.rotation.y += rot * 3.2 * dt;
    this.vy -= 14 * dt; this.by += this.vy * dt;
    const floorY = -this.floors * 3 + 0.6;
    if (this.by <= floorY) {
      const ang = ((this.tower.rotation.y + this.floors * 1.1) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      if (ang > Math.PI * 1.2 || rot !== 0) {
        this.floors++; this.sound?.collect?.();
        this.fx3d?.spawn(0, this.by, 2.2, { count: 16, color: 0x38bdf8, speed: 6 });
      } else {
        this.by = floorY; this.vy = 6.5; this.sound?.jump?.();
        this.fx3d?.spawn(0, floorY, 2.2, { count: 6, color: 0xfacc15, speed: 4 });
      }
    }
    this.ball.position.set(0, this.by, 2.2);
    this.ctx3d.camera.position.y = this.by + 4;
    this.ctx3d.camera.lookAt(0, this.by - 1, 0);
    this.reportScore(this.floors * 200);
    this.renderHud(`SPIRAL TOWER PLUNGE | FLOORS:${this.floors}/5 | A/D: ROTATE HELIX`);
    if (this.floors >= 5) this.finishStage(3);
  }
}
export default SpiralTowerPlunge;
