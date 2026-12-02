import * as THREE from 'three';
import { BaseThreeGame } from '../shared/v2/racing-base.js';

export class GrandRailwayTycoon extends BaseThreeGame {
  getControls() {
    return 'Space/E: Toggle Track Signal (Green/Red) • 1: Dispatch Express Train • Avoid Junction Collisions • P: Pause';
  }
  getSceneOptions() {
    return { bg: 0x0c4a6e, fogColor: 0x7dd3fc, fogDensity: 0.005, skyColor: 0xe0f2fe, groundColor: 0x166534, sunColor: 0xfef08a };
  }
  setupWorld() {
    const { scene, camera } = this.ctx3d;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(42, 24), new THREE.MeshStandardMaterial({ color: 0x15803d }));
    ground.rotation.x = -Math.PI / 2; scene.add(ground);
    const track = new THREE.Mesh(new THREE.BoxGeometry(34, 0.2, 1.4), new THREE.MeshStandardMaterial({ color: 0x475569 }));
    track.position.y = 0.1; scene.add(track);

    this.signalGreen = true;
    this.signalMesh = new THREE.Mesh(new THREE.SphereGeometry(0.65, 12, 12), new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a }));
    this.signalMesh.position.set(0, 2.2, -2);
    scene.add(this.signalMesh);

    this.trains = [];
    this.delivered = 0; this.cash = 100;
    this.spawnTrain(0);
    camera.position.set(0, 12, 16);
    camera.lookAt(0, 0, 0);
  }
  spawnTrain(offset = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.3, 1.2), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
    m.position.set(-15 - offset, 0.75, 0);
    this.ctx3d.scene.add(m);
    this.trains.push({ mesh: m, x: -15 - offset, speed: 6.5, done: false });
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
