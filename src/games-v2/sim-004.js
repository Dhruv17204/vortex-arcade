import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';
import { createSurfaceTexture } from '../shared/v2/three-kit.js';

export class GrandRailwayTycoon extends BaseThreeGame {
  getControls() {
    return 'Space/E: Toggle Track Signal (Green/Red) • 1: Dispatch Express Train • Avoid Junction Collisions • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x0c4a6e, fogColor: 0x7dd3fc, fogDensity: 0.005, skyColor: 0xe0f2fe, groundColor: 0x166534, sunColor: 0xfef08a };
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    const turfTex = createSurfaceTexture('turf', 10, 6);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(46, 26), new THREE.MeshStandardMaterial({ map: turfTex, color: 0x22c55e, roughness: 0.85 }));
    ground.rotation.x = -Math.PI / 2; scene.add(ground);

    // Ballast Track Bed, Iron Rails & Tunnel Portals
    const bed = new THREE.Mesh(new THREE.BoxGeometry(36, 0.25, 2.2), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 }));
    bed.position.y = 0.12;
    const railMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7 });
    for (const rz of [-0.45, 0.45]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(36, 0.12, 0.12), railMat);
      r.position.set(0, 0.28, rz);
      scene.add(r);
    }
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.4, 8), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    post.position.set(0, 1.2, -2);
    scene.add(bed, post);

    this.signalGreen = true;
    this.signalMesh = new THREE.Mesh(new THREE.SphereGeometry(0.65, 12, 12), new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.8 }));
    this.signalMesh.position.set(0, 2.4, -2);
    scene.add(this.signalMesh);

    this.trains = [];
    this.delivered = 0; this.cash = 100;
    this.spawnTrain(0);
    camera.position.set(0, 12, 16);
    camera.lookAt(0, 0, 0);
  }
  spawnTrain(offset = 0) {
    const g = new THREE.Group();
    const loco = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.35, 1.25), new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.35, roughness: 0.4 }));
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.75, 1.3), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
    cab.position.set(-0.7, 0.25, 0);
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.7, 8), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    stack.position.set(0.9, 0.85, 0);
    g.add(loco, cab, stack);
    g.position.set(-15 - offset, 0.85, 0);
    this.ctx3d.scene.add(g);
    this.trains.push({ mesh: g, x: -15 - offset, speed: 6.5, done: false });
  }
  update(dt) {
    if (this.input.consumePress('Space') || this.input.consumePress('KeyE')) {
      this.signalGreen = !this.signalGreen;
      this.signalMesh.material.color.setHex(this.signalGreen ? 0x22c55e : 0xef4444);
      this.signalMesh.material.emissive.setHex(this.signalGreen ? 0x16a34a : 0x991b1b);
      this.sound?.click?.();
    }
    if (this.input.consumePress('Digit1')) {
      this.spawnTrain(1);
      this.sound?.score?.();
    }
    for (const t of this.trains) {
      if (t.done) continue;
      if (!this.signalGreen && t.x > -2.5 && t.x < 0.2) continue;
      t.x += t.speed * dt;
      t.mesh.position.x = t.x;
      if (t.x >= 15) {
        t.done = true; t.mesh.visible = false;
        this.delivered++; this.cash += 120;
        this.fx3d?.spawn(14, 1.5, 0, { count: 14, color: 0xfacc15, speed: 8 });
        this.sound?.collect?.();
        if (this.delivered < 4) this.spawnTrain(0);
      }
    }
    this.reportScore(this.cash);
    this.renderHud(`GRAND RAILWAY TYCOON | DELIVERED: ${this.delivered}/4 | CASH: $${this.cash} | SIGNAL: ${this.signalGreen ? 'GREEN' : 'RED'} (SPACE)`);
    if (this.delivered >= 4) this.finishStage(3);
  }
}
export default GrandRailwayTycoon;
