import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';

export class CrownboundRoyale extends BaseThreeGame {
  getControls() {
    return 'Local 2P / AI Bot Party • P1: WASD + Space (Dash) • P2: Arrows (or AI Bot) • Hold Crown 10s • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x1e1b4b, fogColor: 0x312e81, fogDensity: 0.008, skyColor: 0x818cf8, groundColor: 0x1e1b4b, sunColor: 0xfef08a };
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(12, 12, 1, 24), new THREE.MeshStandardMaterial({ color: 0x334155 }));
    floor.position.y = -0.5; scene.add(floor);
    this.p1 = { x: -5, z: 0, mesh: new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.8, 1.2), new THREE.MeshStandardMaterial({ color: 0x38bdf8 })) };
    this.p2 = { x: 5, z: 0, mesh: new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.8, 1.2), new THREE.MeshStandardMaterial({ color: 0xf43f5e })) };
    this.crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04 }));
    this.crown.position.set(0, 1.2, 0);
    scene.add(this.p1.mesh, this.p2.mesh, this.crown);
    this.holder = 0; this.p1Time = 0; this.p2Time = 0; this.dashCd = 0;
    camera.position.set(0, 14, 15); camera.lookAt(0, 0, 0);
  }
  update(dt) {
    if (this.dashCd > 0) this.dashCd -= dt;
    const p1x = (this.input.anyDown(['KeyD']) ? 1 : 0) - (this.input.anyDown(['KeyA']) ? 1 : 0);
    const p1z = (this.input.anyDown(['KeyS']) ? 1 : 0) - (this.input.anyDown(['KeyW']) ? 1 : 0);
    const spd = (this.input.consumePress('Space') && this.dashCd <= 0) ? (this.dashCd = 1, 32) : 9;
    this.p1.x = Math.max(-10, Math.min(10, this.p1.x + p1x * spd * dt));
    this.p1.z = Math.max(-10, Math.min(10, this.p1.z + p1z * spd * dt));

    const p2x = (this.input.anyDown(['ArrowRight']) ? 1 : 0) - (this.input.anyDown(['ArrowLeft']) ? 1 : 0);
    const p2z = (this.input.anyDown(['ArrowDown']) ? 1 : 0) - (this.input.anyDown(['ArrowUp']) ? 1 : 0);
    if (p2x !== 0 || p2z !== 0) {
      this.p2.x = Math.max(-10, Math.min(10, this.p2.x + p2x * 8.5 * dt));
      this.p2.z = Math.max(-10, Math.min(10, this.p2.z + p2z * 8.5 * dt));
    } else {
      const tx = this.holder === 1 ? this.p1.x : 0; const tz = this.holder === 1 ? this.p1.z : 0;
      this.p2.x += Math.sign(tx - this.p2.x) * 4.5 * dt;
      this.p2.z += Math.sign(tz - this.p2.z) * 4.5 * dt;
    }

    this.p1.mesh.position.set(this.p1.x, 0.9, this.p1.z);
    this.p2.mesh.position.set(this.p2.x, 0.9, this.p2.z);
    if (this.holder === 0) {
      if (Math.hypot(this.p1.x, this.p1.z) < 2.2) { this.holder = 1; this.sound?.collect?.(); }
      else if (Math.hypot(this.p2.x, this.p2.z) < 2.2) { this.holder = 2; this.sound?.hit?.(); }
    } else if (Math.hypot(this.p1.x - this.p2.x, this.p1.z - this.p2.z) < 1.6 && this.dashCd > 0.7) {
      this.holder = 1; this.sound?.collect?.();
    }
    if (this.holder === 1) { this.p1Time += dt; this.crown.position.set(this.p1.x, 2.5, this.p1.z); }
    else if (this.holder === 2) { this.p2Time += dt; this.crown.position.set(this.p2.x, 2.5, this.p2.z); }

    this.reportScore(Math.round(this.p1Time * 100));
    this.renderHud(`CROWNBOUND ROYALE (LOCAL 2P/AI) | P1:${this.p1Time.toFixed(1)}s/8s | P2/BOT:${this.p2Time.toFixed(1)}s`);
    if (this.p1Time >= 8) this.finishStage(3);
    else if (this.p2Time >= 8) this.failGame('P2/AI Bot won the Crown!');
  }
}
export default CrownboundRoyale;
