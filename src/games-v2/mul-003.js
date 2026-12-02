import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';

export class BumperIslandBash extends BaseThreeGame {
  getControls() {
    return 'Local 2P / AI Bot Party • P1: WASD + Space (Bash) • P2: Arrows (or AI Bot) • Knock Rivals Off Island • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x0c4a6e, fogColor: 0x38bdf8, fogDensity: 0.008, skyColor: 0xe0f2fe, groundColor: 0x0369a1, sunColor: 0xfef08a };
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    const isle = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9, 1, 24), new THREE.MeshStandardMaterial({ color: 0xfde047 }));
    isle.position.y = -0.5; scene.add(isle);
    this.p1 = { x: -3, z: 0, vx: 0, vz: 0, mesh: new THREE.Mesh(new THREE.SphereGeometry(1, 14, 14), new THREE.MeshStandardMaterial({ color: 0x38bdf8 })) };
    this.p2 = { x: 3, z: 0, vx: 0, vz: 0, mesh: new THREE.Mesh(new THREE.SphereGeometry(1, 14, 14), new THREE.MeshStandardMaterial({ color: 0xef4444 })) };
    scene.add(this.p1.mesh, this.p2.mesh);
    this.ko = 0;
    camera.position.set(0, 13, 14); camera.lookAt(0, 0, 0);
  }
  update(dt) {
    const mx = (this.input.anyDown(['KeyD']) ? 1 : 0) - (this.input.anyDown(['KeyA']) ? 1 : 0);
    const mz = (this.input.anyDown(['KeyS']) ? 1 : 0) - (this.input.anyDown(['KeyW']) ? 1 : 0);
    this.p1.vx += mx * 24 * dt; this.p1.vz += mz * 24 * dt;
    if (this.input.consumePress('Space')) { this.p1.vx += mx * 10 || 8; this.p1.vz += mz * 10; this.sound?.jump?.(); }
    this.p1.vx *= Math.pow(0.25, dt); this.p1.vz *= Math.pow(0.25, dt);
    this.p1.x += this.p1.vx * dt; this.p1.z += this.p1.vz * dt;

    this.p2.vx += Math.sign(this.p1.x - this.p2.x) * 10 * dt;
    this.p2.vz += Math.sign(this.p1.z - this.p2.z) * 10 * dt;
    this.p2.vx *= Math.pow(0.3, dt); this.p2.vz *= Math.pow(0.3, dt);
    this.p2.x += this.p2.vx * dt; this.p2.z += this.p2.vz * dt;

    const dx = this.p2.x - this.p1.x, dz = this.p2.z - this.p1.z;
    const d = Math.hypot(dx, dz);
    if (d < 2.0 && d > 0.01) {
      this.p2.vx += (dx / d) * 14; this.p2.vz += (dz / d) * 14;
      this.p1.vx -= (dx / d) * 6; this.p1.vz -= (dz / d) * 6;
      this.sound?.hit?.();
    }
    this.p1.mesh.position.set(this.p1.x, 1, this.p1.z);
    this.p2.mesh.position.set(this.p2.x, 1, this.p2.z);

    if (Math.hypot(this.p2.x, this.p2.z) > 8.8) {
      this.ko++; this.p2.x = 3; this.p2.z = 0; this.p2.vx = 0; this.p2.vz = 0; this.sound?.collect?.();
    }
    if (Math.hypot(this.p1.x, this.p1.z) > 8.8) { this.failGame('Knocked off Bumper Island!'); return; }
    this.reportScore(this.ko * 400);
    this.renderHud(`BUMPER ISLAND BASH (LOCAL 2P/AI) | RING-OUTS: ${this.ko}/2 | SPACE: BASH`);
    if (this.ko >= 2) this.finishStage(3);
  }
}
export default BumperIslandBash;
