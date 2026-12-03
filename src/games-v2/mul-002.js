import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class NitroPitchStriker extends BaseThreeGame {
  getControls() {
    return 'Local 2P / AI Bot Party • P1: WASD + Space (Nitro) • P2: Arrows (or AI Bot) • First to 2 Goals • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x064e3b, fogColor: 0x064e3b, fogDensity: 0.006, skyColor: 0x34d399, groundColor: 0x065f46, sunColor: 0xfef08a };
  }
  _buildStrikerKart(bodyCol) {
    const g = new THREE.Group();
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.75, 1.35), new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.3, metalness: 0.4 }));
    chassis.position.y = 0.25;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, 1.0), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.7 }));
    cabin.position.set(-0.1, 0.72, 0);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });
    for (const [wx, wz] of [[-0.7, -0.75], [0.7, -0.75], [-0.7, 0.75], [0.7, 0.75]]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.26, 12), wheelMat);
      w.rotation.x = Math.PI / 2; w.position.set(wx, 0.02, wz); g.add(w);
    }
    g.add(chassis, cabin);
    return g;
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    const turfTex = createSurfaceTexture('turf', 6, 4);
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(26, 16), new THREE.MeshStandardMaterial({ map: turfTex, color: 0x22c55e, roughness: 0.85 }));
    pitch.rotation.x = -Math.PI / 2; pitch.receiveShadow = true; scene.add(pitch);
    // Midfield line & goal frames
    const mid = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 16), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
    mid.rotation.x = -Math.PI / 2; mid.position.y = 0.02; scene.add(mid);
    const goalMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.5, roughness: 0.2 });
    for (const gx of [-12.8, 12.8]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 5.4), goalMat);
      bar.position.set(gx, 2.2, 0); scene.add(bar);
      for (const gz of [-2.6, 2.6]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.2, 8), goalMat);
        post.position.set(gx, 1.1, gz); scene.add(post);
      }
    }
    this.k1 = this._buildStrikerKart(0x0ea5e9);
    this.k2 = this._buildStrikerKart(0xef4444);
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.95, 18, 18), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.25, roughness: 0.3 }));
    scene.add(this.k1, this.k2, this.ball);
    this.p1 = { x: -7, z: 0 }; this.p2 = { x: 7, z: 0 };
    this.b = { x: 0, z: 0, vx: 0, vz: 0 };
    this.g1 = 0; this.g2 = 0;
    camera.position.set(0, 15, 16); camera.lookAt(0, 0, 0);
  }
  update(dt) {
    const mx = (this.input.anyDown(['KeyD']) ? 1 : 0) - (this.input.anyDown(['KeyA']) ? 1 : 0);
    const mz = (this.input.anyDown(['KeyS']) ? 1 : 0) - (this.input.anyDown(['KeyW']) ? 1 : 0);
    const nitro = this.input.anyDown(['Space']);
    const spd = nitro ? 15 : 9;
    this.p1.x = Math.max(-12, Math.min(12, this.p1.x + mx * spd * dt));
    this.p1.z = Math.max(-7, Math.min(7, this.p1.z + mz * spd * dt));
    if (nitro && (mx !== 0 || mz !== 0) && Math.random() < 0.35) this.fx3d?.spawn(this.p1.x, 0.4, this.p1.z, { count: 2, color: 0x38bdf8, speed: 3 });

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
      this.fx3d?.spawn(this.b.x, 1, this.b.z, { count: 10, color: 0xfacc15, speed: 6 });
    }
    if (Math.hypot(this.p2.x - this.b.x, this.p2.z - this.b.z) < 1.9) {
      this.b.vx = (this.b.x - this.p2.x) * 8 - 4; this.b.vz = (this.b.z - this.p2.z) * 8;
    }
    this.b.x += this.b.vx * dt; this.b.z += this.b.vz * dt;
    this.b.vx *= Math.pow(0.4, dt); this.b.vz *= Math.pow(0.4, dt);
    if (this.b.z < -7 || this.b.z > 7) this.b.vz *= -1;
    if (this.b.x > 12.5) { this.g1++; this.fx3d?.spawn(12, 1.5, this.b.z, { count: 24, color: 0x38bdf8, speed: 9 }); this.b = { x: 0, z: 0, vx: 0, vz: 0 }; this.sound?.collect?.(); }
    if (this.b.x < -12.5) { this.g2++; this.fx3d?.spawn(-12, 1.5, this.b.z, { count: 24, color: 0xef4444, speed: 9 }); this.b = { x: 0, z: 0, vx: 0, vz: 0 }; this.sound?.hit?.(); }

    this.k1.position.set(this.p1.x, 0.32, this.p1.z);
    this.k2.position.set(this.p2.x, 0.32, this.p2.z);
    this.ball.position.set(this.b.x, 0.95, this.b.z);
    this.ball.rotation.z -= this.b.vx * dt;
    this.reportScore(this.g1 * 500);
    this.renderHud(`NITRO PITCH STRIKER (LOCAL 2P/AI) | P1 ${this.g1} - ${this.g2} P2/BOT`);
    if (this.g1 >= 2) this.finishStage(3);
    else if (this.g2 >= 2) this.failGame('AI Bot / P2 scored 2 goals!');
  }
}
export default NitroPitchStriker;
