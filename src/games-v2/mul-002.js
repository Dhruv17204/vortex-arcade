import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';

export class NitroPitchStriker extends BaseThreeGame {
  getControls() {
    return 'Local 2P / AI Bot Party • P1: WASD + Space (Nitro) • P2: Arrows (or AI Bot) • First to 2 Goals • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x064e3b, fogColor: 0x064e3b, fogDensity: 0.006, skyColor: 0x34d399, groundColor: 0x065f46, sunColor: 0xfef08a };
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(26, 16), new THREE.MeshStandardMaterial({ color: 0x15803d }));
    pitch.rotation.x = -Math.PI / 2; scene.add(pitch);
    this.k1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 2.2), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
    this.k2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 2.2), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 14), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
    scene.add(this.k1, this.k2, this.ball);
    this.p1 = { x: -7, z: 0 }; this.p2 = { x: 7, z: 0 };
    this.b = { x: 0, z: 0, vx: 0, vz: 0 };
    this.g1 = 0; this.g2 = 0;
    camera.position.set(0, 15, 16); camera.lookAt(0, 0, 0);
  }
  update(dt) {
    const mx = (this.input.anyDown(['KeyD']) ? 1 : 0) - (this.input.anyDown(['KeyA']) ? 1 : 0);
    const mz = (this.input.anyDown(['KeyS']) ? 1 : 0) - (this.input.anyDown(['KeyW']) ? 1 : 0);
    const spd = this.input.anyDown(['Space']) ? 15 : 9;
    this.p1.x = Math.max(-12, Math.min(12, this.p1.x + mx * spd * dt));
    this.p1.z = Math.max(-7, Math.min(7, this.p1.z + mz * spd * dt));

    const p2x = (this.input.anyDown(['ArrowRight']) ? 1 : 0) - (this.input.anyDown(['ArrowLeft']) ? 1 : 0);
    const p2z = (this.input.anyDown(['ArrowDown']) ? 1 : 0) - (this.input.anyDown(['ArrowUp']) ? 1 : 0);
    if (p2x !== 0 || p2z !== 0) {
      this.p2.x = Math.max(-12, Math.min(12, this.p2.x + p2x * 9 * dt));
      this.p2.z = Math.max(-7, Math.min(7, this.p2.z + p2z * 9 * dt));
    } else {
      this.p2.x += Math.sign(this.b.x + 1.5 - this.p2.x) * 4.5 * dt;
      this.p2.z += Math.sign(this.b.z - this.p2.z) * 4.5 * dt;
    }

    if (Math.hypot(this.p1.x - this.b.x, this.p1.z - this.b.z) < 1.9) {
      this.b.vx = (this.b.x - this.p1.x) * 9 + 6; this.b.vz = (this.b.z - this.p1.z) * 9; this.sound?.score?.();
    }
    if (Math.hypot(this.p2.x - this.b.x, this.p2.z - this.b.z) < 1.9) {
      this.b.vx = (this.b.x - this.p2.x) * 8 - 4; this.b.vz = (this.b.z - this.p2.z) * 8;
    }
    this.b.x += this.b.vx * dt; this.b.z += this.b.vz * dt;
    this.b.vx *= Math.pow(0.4, dt); this.b.vz *= Math.pow(0.4, dt);
    if (this.b.z < -7 || this.b.z > 7) this.b.vz *= -1;
    if (this.b.x > 12.5) { this.g1++; this.b = { x: 0, z: 0, vx: 0, vz: 0 }; this.sound?.collect?.(); }
    if (this.b.x < -12.5) { this.g2++; this.b = { x: 0, z: 0, vx: 0, vz: 0 }; this.sound?.hit?.(); }

    this.k1.position.set(this.p1.x, 0.45, this.p1.z);
    this.k2.position.set(this.p2.x, 0.45, this.p2.z);
    this.ball.position.set(this.b.x, 0.9, this.b.z);
    this.reportScore(this.g1 * 500);
    this.renderHud(`NITRO PITCH STRIKER (LOCAL 2P/AI) | P1 ${this.g1} - ${this.g2} P2/BOT`);
    if (this.g1 >= 2) this.finishStage(3);
    else if (this.g2 >= 2) this.failGame('AI Bot / P2 scored 2 goals!');
  }
}
export default NitroPitchStriker;
